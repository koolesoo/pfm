import type { NextConfig } from 'next';

// GitHub Pages serves project sites under /<repository-name>.
// For local development and Vercel, no basePath is needed.
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const isGitHubPages = process.env.GITHUB_PAGES === 'true' && Boolean(repoName);
const basePath = isGitHubPages ? `/${repoName}` : '';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath, assetPrefix: `${basePath}/` } : {}),
};

export default nextConfig;
