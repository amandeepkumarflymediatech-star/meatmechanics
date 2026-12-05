import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  async redirects() {
    return [
      {
        source: '/menu',
        destination: '/our-menu/',
        permanent: true
      },
      {
        source: '/category/catering',
        destination: '/catering/',
        permanent: true
      },
      {
        source: '/category/food-truck',
        destination: '/food-truck/',
        permanent: true
      },
      {
        source: '/category/food-truck-catering',
        destination: '/food-truck/',
        permanent: true
      },
      {
        source: '/best-food-truck-wyndham',
        destination: '/food-truck/',
        permanent: true
      }
    ];
  }
};

export default nextConfig;
