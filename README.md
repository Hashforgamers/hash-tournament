# hash-tournament

The dashboard where esports organizers run their tournaments with Hash: sign-in by email code, verification, entries, brackets, groups with
points tables, private rooms, results, prizes and a team with roles.

It keeps no data. Everything is stored by **hfg-dashboard** (`/api/organizer`). Hash staff verify and manage hosts in the super admin
(vendor-Onboard), and players enter on the website (hfg-new-landing-page).

## Run it

```
cp .env.example .env.local   # set DASHBOARD_API_URL
npm install
npm run dev
```

`npm test` checks the tournament rules, `npm run build` makes the production build.

## Settings

| Name | Needed | What it is |
| --- | --- | --- |
| `DASHBOARD_API_URL` | Yes | Address of hfg-dashboard |
| `DEMO_PROXY_SECRET` | In production | Same value as on hfg-dashboard, so its sign-in limits count each visitor |
| `NEXT_PUBLIC_WEBSITE_URL` | No | Public website for links, QR codes and posters. Default: https://www.hashforgamers.com |
| `NEXT_PUBLIC_GA_ID` | No | Google Analytics property. Default: the one of the website. Only sends from hashforgamers.com addresses |

On hfg-dashboard, set `ORGANIZER_URL` to the address of this site, because emails to hosts link to it.

## Where things are

- `app/(desk)`: the pages after sign-in. `app/login`: the sign-in.
- `components`: one file for each part of a tournament (teams, knockout, groups, room, prizes, updates).
- `lib/api.ts`: calls and types. `lib/setup.ts` and `lib/tournament-setup.ts`: form rules and points.
- `app/api/g`, `lib/api-gateway.ts`: on the live site every call goes scrambled to `/api/g`, so DevTools shows no addresses or data.
  This only discourages looking; hfg-dashboard still checks every call. `NEXT_PUBLIC_API_GATEWAY=false` turns it off.
- `proxy.ts`: forwards `/api/host` to hfg-dashboard and nothing else. Local development and uploads above 4 MB use it.
- `lib/analytics.ts`: what Google Analytics gets. Pages behind a private link load no analytics.
