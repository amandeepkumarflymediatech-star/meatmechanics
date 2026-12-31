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
      const csp = [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://challenges.cloudflare.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.google.com https://challenges.cloudflare.com",
        "frame-src 'self' https://www.googletagmanager.com https://challenges.cloudflare.com https://www.google.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'"
      ].join('; ');

      return [
        {
          source: '/:path*',
          headers: [
            {
              key: 'Strict-Transport-Security',
              value: 'max-age=31536000; includeSubDomains; preload'
            },
            {
              key: 'X-Content-Type-Options',
              value: 'nosniff'
            },
            {
              key: 'X-Frame-Options',
              value: 'SAMEORIGIN'
            },
            {
              key: 'Referrer-Policy',
              value: 'strict-origin-when-cross-origin'
            },
            {
              key: 'Content-Security-Policy',
              value: csp
            }
          ]
        },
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
          source: '/uploads/:path*',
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
    async rewrites() {
      return {
        afterFiles: [
          {
            source: '/assets/uploads/:path*',
            destination: '/uploads/:path*'
          }
        ]
      };
    },
    async redirects() {
      return [
        {
          source: '/:path*',
          has: [{ type: 'host', value: 'www.meatmechanics.com.au' }],
          destination: 'https://meatmechanics.com.au/:path*',
          permanent: true
        },
        {
          source: '/blog/reasons-to-hire-a-food-truck-for-your-event',
          destination: '/reasons-to-hire-a-food-truck-for-your-event/',
          permanent: true
        },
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
        },
        {
          source: '/best-food-truck-in-victoria',
          destination: '/',
          permanent: true
        },
        {
          source: '/best-food-truck-in-victoria/',
          destination: '/',
          permanent: true
        }
      ];
    }
  };
}
