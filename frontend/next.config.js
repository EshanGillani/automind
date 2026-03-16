/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow images from any hostname for lesson thumbnails
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  // Proxy /api/* to backend so the browser doesn't need CORS in dev
  async rewrites() {
    return [
      {
        // Proxy all /api/* requests to the backend — keeps browser CORS-free
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL || "http://localhost:4000/api"}/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
