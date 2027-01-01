/** @type {import('next').NextConfig} */
const path = require("path");

const nextConfig = {
  reactStrictMode: false,
  compiler: {
    styledComponents: true,
  },
  experimental: {
    serverComponentsExternalPackages: ["mongoose"],
    cpus: 6
  },
  images: {
    domains: [
    'mayer.co.tz',
      'lh3.googleusercontent.com',
      'i.ibb.co',
      'imgbb.com',
      'images.pexels.com',
      'randomuser.me',
      'www.stadsmissionen.org',
      'img.freepik.com',
      'mnd-assets.mynewsdesk.com',
      'www.mynewsdesk.com',
      'res.cloudinary.com',
      'zanzipalms.com',
      'www.snijpunt.com',
      'images.unsplash.com',
      'www.svgrepo.com',
      'huba-tours.com',
      'firebasestorage.googleapis.com',
      'invest.coccolagoon.com'
    ],
  },
  webpack: (config, { dev }) => {
    if (dev) {
      config.cache = false;
    } else {
      config.resolve.alias = {
        ...config.resolve.alias,
        [path.resolve(__dirname, "src/views/AdminDashBoard.js")]: false,
        [path.resolve(__dirname, "src/views/AdminLogin.js")]: false,
      };
    }
    return config;
  },
  async redirects() {
    return [
      {
        source: '/partners/coccolagoon/:path*',
        destination: '/partners/zanzihome-partner-agency',
        permanent: true,
      },
      {
        source: '/admin-dashboard',
        destination: '/admin-dashboard_user_admin_dash',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
