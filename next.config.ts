import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['puppeteer-core', '@sparticuz/chromium'],
  outputFileTracingIncludes: {
    '/api/export-pdf': [
      './public/fonts/**/*',
      './node_modules/@sparticuz/chromium/bin/**/*',
    ],
  },
  reactStrictMode: true,
};

export default nextConfig;
