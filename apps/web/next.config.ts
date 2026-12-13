import { join } from 'node:path';
import type { NextConfig } from 'next';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
// Standalone output is enabled for container builds only: Windows dev machines
// without Developer Mode cannot create the symlinks Next's tracing needs.
const standalone = process.env.NEXT_STANDALONE === '1';

const nextConfig: NextConfig = {
  devIndicators: false,
  ...(standalone
    ? { output: 'standalone' as const, outputFileTracingRoot: join(process.cwd(), '../..') }
    : {}),
  transpilePackages: ['@dukkan/ui', '@dukkan/i18n', '@dukkan/config'],
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '8333' },
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'fastly.picsum.photos' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
};

export default nextConfig;
