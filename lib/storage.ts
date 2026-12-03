const DB_NAME = 'pfm-browser-db';
const DB_VERSION = 3;
const ENTITY_STORES = ['accounts', 'debts', 'personalDebts', 'transactions', 'plans', 'budgets', 'audit', 'salary'] as const;
const LEGACY_KEY = 'pfm-mini-v4';

type PersistedShape = {
  accounts: unknown[];
  debts: unknown[];
  personalDebts: unknown[];
  tx: unknown[];
  plans: unknown[];
  budgets: unknown[];
  audit: unknown[];
  salary: unknown[];
  trackingStart: string;
  transferAliases: Record<string, string>;
};

let opening: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB недоступна в этом браузере'));
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const name of ENTITY_STORES) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Не удалось открыть локальную базу данных'));
      request.onblocked = () => reject(new Error('Закройте другие вкладки приложения и обновите страницу'));
    });
  }
  return opening;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Ошибка чтения локальной базы данных'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error('Запись в локальную базу данных отменена'));
    transaction.onerror = () => reject(transaction.error || new Error('Ошибка записи в локальную базу данных'));
  });
}

export async function saveDatabase<T extends PersistedShape>(data: T): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([...ENTITY_STORES, 'meta'], 'readwrite');
  const done = transactionDone(tx);
  const stores: Record<(typeof ENTITY_STORES)[number], keyof T> = {
    accounts: 'accounts',
    debts: 'debts',
    personalDebts: 'personalDebts',
    transactions: 'tx',
    plans: 'plans',
    budgets: 'budgets',
    audit: 'audit',
    salary: 'salary',
  };
  for (const name of ENTITY_STORES) {
    const store = tx.objectStore(name);
    store.clear();
    const rows = data[stores[name]] as unknown[];
    for (const row of rows) store.put(row);
  }
  tx.objectStore('meta').put({ key: 'initialized', savedAt: new Date().toISOString() });
  tx.objectStore('meta').put({ key: 'app-state', trackingStart: data.trackingStart, transferAliases: data.transferAliases || {} });
  await done;
}

export async function loadDatabase<T extends PersistedShape>(fallback: T): Promise<T> {
  const db = await openDatabase();
  const check = db.transaction('meta', 'readonly');
  const checkDone = transactionDone(check);
  const [initialized, appState] = await Promise.all([
    requestResult(check.objectStore('meta').get('initialized')),
    requestResult<{key:string;trackingStart?:string;transferAliases?:Record<string,string>}|undefined>(check.objectStore('meta').get('app-state')),
  ]);
  await checkDone;

  if (!initialized) {
    let firstData = fallback;
    try {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) firstData = JSON.parse(legacy) as T;
    } catch {
      // Ignore damaged legacy data and initialize a clean demo database.
    }
    await saveDatabase(firstData);
    try { localStorage.removeItem(LEGACY_KEY); } catch { /* localStorage may be disabled */ }
    return firstData;
  }

  const readTx = db.transaction([...ENTITY_STORES], 'readonly');
  const readDone = transactionDone(readTx);
  const values = await Promise.all(ENTITY_STORES.map((name) => requestResult<unknown[]>(readTx.objectStore(name).getAll())));
  await readDone;

  return {
    ...fallback,
    accounts: values[0],
    debts: values[1],
    personalDebts: values[2] || [],
    tx: values[3],
    plans: values[4],
    budgets: values[5],
    audit: values[6],
    salary: values[7] || [],
    trackingStart: appState?.trackingStart || fallback.trackingStart,
    transferAliases: appState?.transferAliases || fallback.transferAliases || {},
  } as T;
}

