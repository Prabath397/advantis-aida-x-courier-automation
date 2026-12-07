# PROJECTCOURIER

AI-powered first-mile pickup operations for Sri Lanka.

ProjectCourier connects Gmail, a configurable AI provider (OpenRouter by default), MongoDB, pickup records, and courier routing. It can classify incoming pickup requests, create a saved pickup, assign a configured courier when location, time, route, and capacity match, and reply in the original email thread. Manual pickup entries are saved to MongoDB too.

## Local development

1. Install Node.js LTS and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill the local values. Keep `.env.local` private; Git ignores it.
4. Run `npm run dev` and open `http://localhost:3000`.

The local worker checks Gmail about once per minute while `npm run dev` is running.

## Free Vercel setup

Follow [VERCEL_DEPLOYMENT_GUIDE.md](./VERCEL_DEPLOYMENT_GUIDE.md). Vercel Hobby runs its own cron once per day. The included GitHub Actions workflow checks every 30 minutes in the background. While the Gmail page is open and visible, the browser checks every 5 seconds. GitHub scheduled runs may be delayed.

## Live routing records

Add actual branches, pickup facilities, and courier names/routes/vehicles/capacities under **Administration**. Demo couriers are excluded from real assignments. A pickup remains pending if its location, future time window, facility, courier route, or capacity does not match. ProjectCourier does not invent courier assignments.

## Important access note

There is no application login, as requested. Anyone who can reach the deployed URL can access the control panel and its operational APIs. Do not put real customer or courier information in this deployment unless the URL is otherwise access restricted.

## Gmail access

Gmail OAuth requests read-only and send scopes. Gmail read access is a restricted Google scope. An OAuth app left in Testing can issue Gmail refresh tokens that expire after seven days. See Google's [OAuth token rules](https://developers.google.com/identity/protocols/oauth2) and [Gmail scope requirements](https://developers.google.com/workspace/gmail/api/auth/scopes).

## Commands

- `npm run dev` — local development server
- `npm run build` — production build
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint
