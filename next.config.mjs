/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // R3F + strict mode double-mounts the canvas; disable for stable WebGL context
  transpilePackages: ['three'],
};

export default nextConfig;
