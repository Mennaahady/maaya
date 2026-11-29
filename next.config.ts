import type { NextConfig } from 'next';

const staticExport = process.env.MASHYA_STATIC_EXPORT === '1';

const nextConfig: NextConfig = staticExport
  ? { output: 'export', images: { unoptimized: true } }
  : {};
export default nextConfig;
