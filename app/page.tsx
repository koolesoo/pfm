'use client';

import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, BarChart3, Home, Landmark, Plus, Search, Wallet, X, Repeat2, ListFilter } from 'lucide-react';

type Transaction = {
  id: number;
  title: string;
  category: string;
  date: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  account: string;
};

const initialTransactions: Transaction[] = [
  { id: 1, title: 'Зарплата', category: 'Работа', date: 'Сегодня', amount: 185000, type: 'income', account: 'Альфа-Банк' },
  { id: 2, title: 'Продукты', category: 'Покупки', date: 'Сегодня', amount: 2840, type: 'expense', account: 'Т-Банк' },
  { id: 3, title: 'Такси', category: 'Транспорт', date: 'Вчера', amount: 640, type: 'expense', account: 'Т-Банк' },
  { id: 4, title: 'На накопительный', category: 'Перевод', date: 'Вчера', amount: 15000, type: 'transfer', account: 'Сбербанк' },
  { id: 5, title: 'Кэшбэк', category: 'Бонусы', date: '1 дек', amount: 1240, type: 'income', account: 'Т-Банк' },
];

const accounts = [
  { bank: 'Альфа-Банк', ending: '4821', balance: 124500, mark: 'А' },
  { bank: 'Т-Банк', ending: '1093', balance: 86240, mark: 'Т' },
  { bank: 'Сбербанк', ending: '7750', balance: 215800, mark: 'С' },
  { bank: 'Яндекс Банк', ending: '3402', balance: 56110, mark: 'Я' },
];

const money = (value: number) =>
  new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value);

const tabs = [
  { id: 'Обзор', icon: Home },
  { id: 'Операции', icon: Repeat2 },
  { id: 'Счета', icon: Wallet },
  { id: 'Бюджет', icon: BarChart3 },
];

export default function HomePage() {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [activeTab, setActiveTab] = useState('Обзор');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<'income' | 'expense'>('expense');

  const visibleTransactions = useMemo(
    () => transactions.filter((item) => `${item.title} ${item.category} ${item.account}`.toLowerCase().includes(search.toLowerCase())),
    [transactions, search],
  );
  const income = transactions.filter((item) => item.type === 'income').reduce((total, item) => total + item.amount, 0);
  const expenses = transactions.filter((item) => item.type === 'expense').reduce((total, item) => total + item.amount, 0);

  function addTransaction() {
    if (!title.trim() || !Number(amount)) return;
    setTransactions([{ id: Date.now(), title: title.trim(), category: kind === 'income' ? 'Доход' : 'Расход', date: 'Сегодня', amount: Number(amount), type: kind, account: 'Наличные' }, ...transactions]);
    setTitle('');
    setAmount('');
    setModalOpen(false);
  }

  function transactionList(items: Transaction[]) {
    if (items.length === 0) return <p className="empty">Операций пока нет</p>;
    return items.map((item) => (
      <div className="transaction" key={item.id}>
        <div className={`transactionIcon ${item.type}`}>
          {item.type === 'income' ? <ArrowDownLeft size={18} /> : item.type === 'transfer' ? <Repeat2 size={17} /> : <ArrowUpRight size={18} />}
        </div>
        <div className="transactionInfo">
          <strong>{item.title}</strong>
          <span>{item.category} <i>·</i> {item.date}</span>
        </div>
        <strong className={`amount ${item.type}`}>{item.type === 'income' ? '+' : item.type === 'expense' ? '−' : ''}{money(item.amount)}</strong>
        <button className="remove" aria-label="Удалить операцию" onClick={() => setTransactions(transactions.filter((entry) => entry.id !== item.id))}><X size={15} /></button>
      </div>
    ));
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Копилка"><span>₽</span><b>копилка</b></a>
        <button className="profile" aria-label="Профиль"><span>А</span></button>
      </header>

      <section className="content">
        {activeTab === 'Обзор' && <>
          <div className="greeting"><span>ЛИЧНЫЕ ФИНАНСЫ · ДЕКАБРЬ</span><h1>Ваши деньги</h1></div>
          <article className="balanceCard">
            <div className="balanceLabel"><span>Общий баланс</span><span className="liveDot" /></div>
            <strong>{money(482650)}</strong>
            <div className="balanceFoot"><span>На 4 счетах</span><span className="balanceChange">+8,4% за месяц</span></div>
          </article>
          <div className="monthTotals">
            <article><span className="metricIcon income"><ArrowDownLeft size={17} /></span><small>Доходы</small><strong>{money(income)}</strong></article>
            <article><span className="metricIcon expense"><ArrowUpRight size={17} /></span><small>Расходы</small><strong>{money(expenses)}</strong></article>
          </div>
          <div className="sectionHeading"><div><h2>Последние операции</h2><p>Движение денег по счетам</p></div><button onClick={() => setActiveTab('Операции')}>Все</button></div>
          <section className="card transactionCard">{transactionList(transactions.slice(0, 4))}</section>
          <div className="sectionHeading accountHeading"><div><h2>Счета</h2><p>Все деньги в одном месте</p></div><button onClick={() => setActiveTab('Счета')}>Все</button></div>
          <section className="card accountSummary"><div className="bankMarks">{accounts.map((account) => <span key={account.bank}>{account.mark}</span>)}</div><b>4 банка</b><span>{money(482650)}</span></section>
        </>}

        {activeTab === 'Операции' && <>
          <div className="greeting"><span>ИСТОРИЯ ДВИЖЕНИЙ</span><h1>Операции</h1></div>
          <label className="search"><Search size={17} /><input placeholder="Найти операцию" value={search} onChange={(event) => setSearch(event.target.value)} /><ListFilter size={17} /></label>
          <section className="card fullList">{transactionList(visibleTransactions)}</section>
        </>}

        {activeTab === 'Счета' && <>
          <div className="greeting"><span>4 СЧЁТА</span><h1>Мои счета</h1></div>
          <article className="balanceCard compactBalance"><div className="balanceLabel"><span>Всего на счетах</span><Wallet size={18} /></div><strong>{money(482650)}</strong></article>
          <section className="card accountList">{accounts.map((account) => <div className="accountRow" key={account.bank}><span className="bankMark">{account.mark}</span><div><strong>{account.bank}</strong><small>Счёт ·· {account.ending}</small></div><b>{money(account.balance)}</b></div>)}</section>
          <button className="outlineAction" onClick={() => setModalOpen(true)}><Plus size={17} /> Добавить счёт</button>
        </>}

        {activeTab === 'Бюджет' && <>
          <div className="greeting"><span>ПЛАН НА ДЕКАБРЬ</span><h1>Бюджет</h1></div>
          <section className="card budgetCard"><div className="budgetIntro"><span className="metricIcon expense"><BarChart3 size={17} /></span><div><small>Расходы за месяц</small><strong>{money(expenses)}</strong></div></div><div className="progressTrack"><span style={{ width: '38%' }} /></div><div className="budgetFoot"><span>Потрачено из 120 000 ₽</span><b>38%</b></div></section>
          <div className="sectionHeading"><div><h2>По категориям</h2><p>Расходы в этом месяце</p></div></div>
          <section className="card categoryCard"><div><span>Продукты</span><b>2 840 ₽</b></div><div><span>Транспорт</span><b>640 ₽</b></div></section>
        </>}
      </section>

      <nav className="bottomNav" aria-label="Основная навигация">{tabs.map(({ id, icon: Icon }) => <button key={id} onClick={() => { setActiveTab(id); setSearch(''); }} className={activeTab === id ? 'active' : ''}><Icon size={20} /><span>{id}</span></button>)}</nav>
      <button className="addButton" onClick={() => setModalOpen(true)} aria-label="Добавить операцию"><Plus size={23} /></button>

      {modalOpen && <div className="overlay" onClick={() => setModalOpen(false)}><div className="dialog" onClick={(event) => event.stopPropagation()}>
        <button className="close" onClick={() => setModalOpen(false)} aria-label="Закрыть"><X size={20} /></button>
        <span className="dialogEyebrow">НОВАЯ ЗАПИСЬ</span><h2>Добавить операцию</h2>
        <div className="typeSwitch"><button className={kind === 'expense' ? 'selected' : ''} onClick={() => setKind('expense')}>Расход</button><button className={kind === 'income' ? 'selected' : ''} onClick={() => setKind('income')}>Доход</button></div>
        <label className="fieldLabel">Название<input autoFocus placeholder="Например, продукты" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="fieldLabel">Сумма, ₽<input type="number" inputMode="decimal" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <button className="saveButton" onClick={addTransaction}>Сохранить</button>
      </div></div>}
      <p className="demoNote"><Landmark size={13} /> Демо-данные · подключение банков появится позже</p>
    </main>
  );
}
