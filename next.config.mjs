import { gatewayBuildEnv } from "./scripts/gateway-env.mjs";

// Must run before Next collects NEXT_PUBLIC_* values. The build's worker processes inherit them.
Object.assign(process.env, gatewayBuildEnv(process.env));

/** @type {import('next').NextConfig} */
export default {
  // Server only: read by app/api/g/route.ts and never referenced in browser code.
  env: { GATEWAY_BUILD_KEY: process.env.GATEWAY_BUILD_KEY ?? "" },
  compiler: { removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false },
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
};
