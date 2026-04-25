/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "export",      // generates static files in /out
  trailingSlash: true,   // required for Surge routing (/admin/ not /admin)
};

module.exports = nextConfig;
