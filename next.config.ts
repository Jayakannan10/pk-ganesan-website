import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy for a statically generated site (see the "Without Nonces" section of
 * node_modules/next/dist/docs/app/guides/content-security-policy.md). Nonces would force every
 * request to be rendered on the server, so inline scripts are allowed by 'unsafe-inline' instead:
 * Next's own hydration data and the small language boot script are inline. The site takes no user
 * input and loads nothing from other origins, so everything else is locked to 'self'.
 * Dev additionally needs 'unsafe-eval' (React's error overlay) and must not force https on localhost.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // only takes effect when the site is served over https (as it should be in production)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  // Cloudflare Pages (static) serves the `out` folder. Cache Components and
  // Partial Prefetching are not supported with a static export.
  output: "export",
  cacheComponents: false,
  partialPrefetching: false,
  images: { unoptimized: true },
  // don't advertise the framework in every response
  poweredByHeader: false,
  // Static export cannot serve headers() in production; Cloudflare reads public/_headers.
  // Dev still uses these so localhost keeps the same policy.
  ...(isDev
    ? {
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }
    : {}),
  // Dev only: lets an ngrok tunnel load the dev server. Hostnames only (no https:// or port).
  // Never put the dev server (`next dev`) on the public internet; host the production build instead.
  allowedDevOrigins: [
    "trapeze-everybody-nurture.ngrok-free.dev",
    // "your-subdomain.ngrok-free.app",
  ],
};

export default nextConfig;
