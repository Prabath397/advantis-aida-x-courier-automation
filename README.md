# PROJECTCOURIER

AI-powered first-mile pickup operations for Sri Lanka.

ProjectCourier connects Gmail, Gemini, MongoDB, pickup records, and courier routing. It can classify incoming pickup requests, create a saved pickup, assign a configured courier when the location/time/route/capacity match, and reply in the original email thread. Manual pickup entries are saved to MongoDB as well.

## Local development

1. Install Node.js LTS and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill the local values. Keep `.env.local` private; it is ignored by Git.
4. Run `npm run dev` and open `http://localhost:3000`.

In local development, the sign-in gate is bypassed unless `APP_LOGIN_EMAIL` and `APP_LOGIN_PASSWORD` are configured. The local Gmail worker checks for new messages about once per minute while `npm run dev` is running.

## Production deployment

Use [VERCEL_DEPLOYMENT_GUIDE.md](./VERCEL_DEPLOYMENT_GUIDE.md) for the complete Vercel, MongoDB Atlas, and Google OAuth setup. Production requires an operations login and environment variables. A protected Vercel Cron endpoint checks Gmail and schedules eligible pickups once per minute; Vercel Pro or a separate minute-capable scheduler is required for that cadence.

## Live routing records

Add actual branches, pickup facilities, and courier names/routes/vehicles/capacities under **Administration**. ProjectCourier excludes demo couriers from live assignment and will leave a pickup pending if it cannot find a valid, available route. It does not invent real courier assignments.

## Gmail access and customer data

Gmail OAuth requests Gmail read-only and send scopes. Keep access restricted to the mailbox configured by `GMAIL_ALLOWED_EMAIL`. Gmail read-only is a restricted Google scope; review Google's [scope requirements](https://developers.google.com/workspace/gmail/api/auth/scopes) before making the OAuth app public. Do not store real customer email data outside approved systems.

## Commands

- `npm run dev` — local development server
- `npm run build` — production build
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint
