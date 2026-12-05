import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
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
}
