import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    trailingSlash: true,
    compress: true,
    poweredByHeader: false,
    images: {
      unoptimized: true
    },
    async headers() {
      return [
        {
          source: '/assets/images/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=31536000, stale-while-revalidate=86400'
            }
          ]
        },
        {
          source: '/assets/uploads/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=31536000, stale-while-revalidate=86400'
            }
          ]
        },
        {
          source: '/assets/css/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=604800, stale-while-revalidate=86400'
            }
          ]
        },
        {
          source: '/assets/js/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=604800, stale-while-revalidate=86400'
            }
          ]
        }
      ];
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
}
