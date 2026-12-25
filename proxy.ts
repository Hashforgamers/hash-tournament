import { NextRequest, NextResponse } from "next/server";

// The browser only talks to this site. /api/host/... is forwarded to /api/organizer/... on hfg-dashboard and
// nothing else on that server can be reached from here.
const BACKEND = (process.env.DASHBOARD_API_URL || "http://localhost:5000").replace(/\/+$/, "");
const PREFIX = "/api/organizer/";

export function proxy(req: NextRequest) {
  const target = new URL(BACKEND + PREFIX + req.nextUrl.pathname.slice("/api/host/".length) + req.nextUrl.search);
  if (!target.pathname.startsWith(PREFIX) || /%2e|%2f|%5c/i.test(target.pathname)) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const headers = new Headers(req.headers);
  headers.delete("cookie");
  headers.delete("x-hash-proxy-secret");
  headers.delete("x-hash-client-ip");
  // The backend trusts the client address only with this secret (its own DEMO_PROXY_SECRET).
  const secret = process.env.DEMO_PROXY_SECRET;
  if (secret) {
    headers.set("x-hash-proxy-secret", secret);
    headers.set("x-hash-client-ip", req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "");
  }
  headers.set("host", target.host);
  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = { matcher: "/api/host/:path*" };
