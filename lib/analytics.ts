/**
 * Google Analytics for hosts, in the same property as the website, so one report shows the way from the website to a published tournament.
 * Never send names, emails, titles or addresses of private links. Pages that open with a private link load no analytics at all.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-JNCCB2E1RH";
/** Test and preview addresses stay out of the reports. */
const SITE = /(^|\.)hashforgamers\.com$/;
const PRIVATE = /^\/(entry|pass|sponsor|approval)(\/|$)/;
const CAMPAIGN = /^(utm_[a-z]+|gclid|fbclid)$/;

type Params = Record<string, string | number | boolean | undefined | null | object[]>;
declare global { interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } }

/** The path without ids, so all tournaments count as one page. A private link keeps only its first part. */
export const cleanPath = (path: string) =>
  PRIVATE.test(path) ? `/${path.split("/")[1]}` : path.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "id");

function cleanUrl(raw: string) {
  try {
    const url = new URL(raw);
    const kept = new URLSearchParams([...url.searchParams].filter(([key]) => CAMPAIGN.test(key))).toString();
    return url.origin + cleanPath(url.pathname) + (kept ? `?${kept}` : "");
  } catch { return ""; }
}

let last = "";

export function pageView(path: string) {
  if (!SITE.test(window.location.hostname) || PRIVATE.test(path)) return;
  if (!window.gtag) {
    window.dataLayer = [];
    window.gtag = function gtag() { window.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
    window.gtag("js", new Date());
    window.gtag("set", { page_location: cleanUrl(window.location.href), page_referrer: cleanUrl(document.referrer) });
    window.gtag("config", GA_ID, { send_page_view: false, user_properties: { visitor_type: "host" } });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    document.head.append(script);
  }
  const page = { page_location: cleanUrl(window.location.href), page_referrer: last || cleanUrl(document.referrer), page_path: cleanPath(path) };
  window.gtag("set", page);
  window.gtag("event", "page_view", { ...page, site_section: "host_app" });
  last = page.page_location;
}

export function track(name: string, params: Params = {}) {
  try { window.gtag?.("event", name, { ...params, site_section: "host_app" }); } catch { /* reports must never break the desk */ }
}

type Body = Record<string, unknown> | undefined;
const cup = (body: Body): Params => ({
  game: String(body?.game || ""), format: String(body?.format || ""), places: Number(body?.capacity_team) || undefined, paid_entry: Number(body?.registration_fee) > 0,
});
const STEPS: [string, RegExp, string, ((body: Body) => Params)?][] = [
  ["POST", /^\/auth\/verify$/, "login", () => ({ method: "email_code" })],
  ["POST", /^\/apply$/, "host_application_sent"],
  ["POST", /^\/tournaments$/, "tournament_created", cup],
  ["POST", /^\/tournaments\/[^/]+\/(bracket|stages)$/, "tournament_drawn"],
  ["POST", /^\/tournaments\/[^/]+\/winners$/, "tournament_results_published"],
  ["POST", /^\/tournaments\/[^/]+\/sponsors$/, "tournament_sponsor_added"],
];

/** Called after every call that worked, so a step only counts when the server accepted it. */
export function trackStep(method: string, path: string, body: unknown) {
  if (method === "GET") return;
  const values = body as Body;
  for (const [verb, where, name, params] of STEPS) if (verb === method && where.test(path)) track(name, params?.(values));
  if (/^\/tournaments(\/[^/]+)?$/.test(path) && values?.status === "published") track("tournament_published");
}
