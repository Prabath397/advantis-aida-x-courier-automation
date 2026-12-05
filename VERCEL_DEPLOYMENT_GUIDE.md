# ProjectCourier production setup on Vercel

## 1. Prepare the private credentials

The credentials previously pasted into chat should be treated as exposed. Before using production, rotate the MongoDB database password, Gemini API key, and Google OAuth client secret. Generate new private values for `AUTH_SECRET`, `GMAIL_TOKEN_ENCRYPTION_KEY`, and `CRON_SECRET`. Do not commit `.env.local` or paste any of these values into GitHub, screenshots, or chat.

## 2. Deploy the repository

1. Push the project to the GitHub `main` branch.
2. In Vercel, open **Add New → Project** and import `Prabath397/projectcourier`.
3. Deploy once to obtain the production domain, such as `https://your-project.vercel.app`.

## 3. Add Vercel environment variables

Open **Vercel → Project → Settings → Environment Variables**. Add each item below for **Production**. Add **Preview** too only if you want preview deployments to access production services.

| Variable | Value to provide |
| --- | --- |
| `MONGODB_URI` | New MongoDB Atlas connection URI, including the rotated database-user password |
| `MONGODB_DB` | `projectcourier` |
| `AUTH_SECRET` | New random secret, at least 32 characters |
| `APP_LOGIN_EMAIL` | Your operations sign-in email |
| `APP_LOGIN_PASSWORD` | A strong, unique operations password |
| `AUTH_URL` | Your production domain, for example `https://your-project.vercel.app` |
| `AI_PROVIDER` | `gemini` |
| `AI_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta` |
| `AI_API_KEY` | Rotated Gemini API key |
| `AI_MODEL` | Your enabled Gemini model ID |
| `GMAIL_CLIENT_ID` | Google OAuth web client ID |
| `GMAIL_CLIENT_SECRET` | Rotated Google OAuth client secret |
| `GMAIL_REDIRECT_URI` | `https://your-project.vercel.app/api/gmail/callback` |
| `GMAIL_ALLOWED_EMAIL` | The Gmail mailbox ProjectCourier is allowed to connect |
| `GMAIL_TOKEN_ENCRYPTION_KEY` | A new base64 encoded 32-byte key |
| `GMAIL_SYNC_QUERY` | `in:inbox newer_than:2d` |
| `GMAIL_AUTO_CREATE_PICKUPS` | `true` |
| `GMAIL_AUTO_SEND_CONFIRMATION` | `true` |
| `CRON_SECRET` | A separate new random secret for Vercel Cron |

After adding the variables, open **Deployments**, select the newest deployment, and choose **Redeploy** so it receives them.

## 4. Connect MongoDB Atlas

Ensure the Atlas database user has read/write access to `projectcourier` and Atlas Network Access allows Vercel to connect. Vercel functions do not have one fixed outbound IP on every plan; use Atlas's Vercel integration or an appropriately restricted network setup rather than assuming your home IP will work.

## 5. Configure Google OAuth

In Google Cloud Console, open the OAuth web client and add the exact production callback URL from `GMAIL_REDIRECT_URI` under **Authorized redirect URIs**. In the OAuth consent screen, add the allowed Gmail account as a test user if the app remains in Testing. Then sign in to ProjectCourier, open **Administration → Gmail & AI Inbox**, connect the mailbox, and approve Gmail read and send access.

For continuous use, note that an External OAuth app left in Testing can issue Gmail refresh tokens that expire after seven days. Gmail read access is a restricted scope; public release requires Google's applicable verification, and server-side storage/transmission can require a security assessment. See Google's [OAuth refresh-token rules](https://developers.google.com/identity/protocols/oauth2) and [Gmail scope rules](https://developers.google.com/workspace/gmail/api/auth/scopes).

## 6. Set up live routing records

In **Administration**, add real active branches, pickup facilities, and couriers with their actual service routes, vehicles, and capacities. ProjectCourier intentionally excludes demo courier records from real assignments. An email or manual pickup remains pending if its pickup location, future time window, configured facility, available courier route, or capacity does not match. It must never invent a courier assignment.

## 7. Automatic processing

`vercel.json` calls `/api/cron/gmail` every minute. Confirm that `CRON_SECRET` is set and that the Cron Job appears in the Vercel production project's **Settings → Cron Jobs**. Vercel Hobby only supports daily cron execution; minute polling requires Pro or another scheduler that can invoke the protected route once per minute. The local `npm run dev` worker is for development and is not the production worker.

## 8. Confirm the live setup

1. Open the Vercel production URL and sign in with `APP_LOGIN_EMAIL` and `APP_LOGIN_PASSWORD`.
2. Open **Connections** and verify MongoDB and Gemini.
3. Connect the configured Gmail account once.
4. Send a pickup request email from a different customer address.
5. Check the **Gmail & AI Inbox**, **Control Panel**, the customer's reply, and Vercel function logs.

The app stores pickup requests and attempts automatic courier allocation. A courier confirmation reply is sent only after assignment succeeds; unrouteable or incomplete requests remain pending for operations review.
