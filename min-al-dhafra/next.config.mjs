/** @type {import('next').NextConfig} */
const isStaticExport = process.env.CF_PAGES_STATIC === '1';

const nextConfig = isStaticExport
  ? {
      output: 'export',
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;
