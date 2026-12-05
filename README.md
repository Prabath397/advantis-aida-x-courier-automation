# PROJECTCOURIER

AI-Powered First Mile Automation

A Falcon / CITYPAK-inspired pickup entry and first-mile control-panel prototype. The main interface follows the supplied Guide.pdf. Demo pickup records are fictional; browser-created pickups are temporary and disappear on reload.

## Current status

- Falcon-style pickup form and Pending/Scheduled control panel: demonstration mode.
- Gmail OAuth, encrypted refresh-token storage, automatic inbox polling, Gemini classification, pickup creation/scheduling, and reply handling: implemented for local development, pending Gmail send permission, MongoDB access, and real account/facility/courier routing data.
- Admin login was removed as requested. Gmail API routes are therefore restricted to local development and are unavailable in production.
- Automation only confirms a scheduled pickup when the email has complete pickup details and configured account, facility, route, and courier capacity records match. Otherwise it creates a pending request when possible and replies that it is not yet confirmed.
- The manual pickup form, authenticated staff roles, production deployment, and Pub/Sub push delivery are not implemented. Email-created pickups are stored through MongoDB.

## Run locally

1. Install Node.js LTS and npm.
2. Run `npm install`.
3. Set server secrets in `.env.local`; do not commit that file.
4. Run `npm run dev` and open http://localhost:3000.

The Schedule action assigns a fictional demo courier. It does not schedule a real collection.

## MongoDB Atlas

Set `MONGODB_URI` and `MONGODB_DB`. Add the development machine's current public IP to Atlas Network Access. Gmail connection and inbox import require MongoDB to store the encrypted refresh token and imported messages. Avoid broad network rules for production.

## Gmail and AI setup

1. In Google Cloud, enable Gmail API, configure OAuth consent, and add the intended mailbox as a test user if required.
2. Create a Web application OAuth client. Add this exact authorized redirect URI: `http://localhost:3000/api/gmail/callback`.
3. Set `GMAIL_CLIENT_ID` and `GMAIL_CLIENT_SECRET` in `.env.local`. The authorized mailbox must match `GMAIL_ALLOWED_EMAIL`.
4. Set `GMAIL_TOKEN_ENCRYPTION_KEY` to a base64-encoded 32-byte key. Refresh tokens are encrypted at rest and never sent to the browser.
5. Open **Administration → Gmail & AI Inbox**, disconnect the old authorization, then connect the mailbox again. Automatic replies require Gmail read and send permissions.
6. While `npm run dev` is running, the local worker checks the inbox about once per minute. The default query is `in:inbox newer_than:2d`; imported messages are processed once and not marked read.
7. For pickup requests with complete details and configured routing data, ProjectCourier creates a pickup, assigns an eligible courier by route and daily capacity, and replies in the original email thread. Missing details or routing records prevent a scheduled confirmation; eligible requests are left pending or marked for review.

OAuth requests `openid`, `email`, Gmail read-only, and Gmail send scopes. OAuth testing status can limit refresh-token lifetime; review Google's verification requirements before production. This local polling worker stops when the development server stops. Production deployments need the Pub/Sub webhook and watch renewal flow, which are not implemented.

## Future Gmail push notifications

For push delivery in a hosted production service, enable Cloud Pub/Sub, create a topic and subscription, grant Gmail's publisher identity permission to publish, verify authenticated push requests, and fetch message content through Gmail history. The webhook and watch-renewal handler are not implemented; local development currently polls once per minute.

## Deployment

Vercel deployment is not configured. Before production, restore a suitable authenticated application access model, protect Gmail routes with it, and implement durable pickup workflows, permissions, branch isolation, courier capacity allocation, and audit logging. Set production secrets in protected deployment settings.

## Geographic data

The bundled locations are illustrative Sri Lankan city/town names and Colombo facility examples. They are not a comprehensive or authoritative gazetteer, and transliterations are not verified.
