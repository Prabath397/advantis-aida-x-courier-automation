# ProjectCourier on the Vercel Hobby plan

This setup keeps Vercel on the free Hobby plan. Vercel's own cron runs once daily so deployment passes its schedule limit. GitHub Actions calls the same protected worker every 30 minutes, and the Gmail page checks every minute while open.

## 1. Add Vercel environment variables

In **Vercel → projectcourier → Settings → Environment Variables**, add these for **Production**:

| Name | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection URI |
| `MONGODB_DB` | `projectcourier` |
| `AI_PROVIDER` | `gemini` |
| `AI_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta` |
| `AI_API_KEY` | Gemini API key |
| `AI_MODEL` | Enabled Gemini model ID |
| `GMAIL_CLIENT_ID` | Google OAuth web client ID |
| `GMAIL_CLIENT_SECRET` | Google OAuth web client secret |
| `GMAIL_REDIRECT_URI` | `https://projectcourier-39cgecmmm-prabathjayasuriya2003-6167s-projects.vercel.app/api/gmail/callback` |
| `GMAIL_ALLOWED_EMAIL` | Gmail mailbox ProjectCourier should connect |
| `GMAIL_TOKEN_ENCRYPTION_KEY` | Base64-encoded 32-byte key |
| `GMAIL_SYNC_QUERY` | `in:inbox newer_than:2d` |
| `GMAIL_AUTO_CREATE_PICKUPS` | `true` |
| `GMAIL_AUTO_SEND_CONFIRMATION` | `true` |
| `CRON_SECRET` | A long, random secret; you will add the same value to GitHub in step 3 |

The callback URL above is from your Vercel screenshot. If the production domain changes, update this value and the authorized redirect URI in Google Cloud to match exactly.

Before production, rotate the MongoDB password, Gemini API key, and Google OAuth client secret previously pasted into chat. Keep `.env.local` out of GitHub and never put secrets in source files.

## 2. Add the Google callback URL

In Google Cloud Console, open the OAuth web client and add this under **Authorized redirect URIs**:

`https://projectcourier-39cgecmmm-prabathjayasuriya2003-6167s-projects.vercel.app/api/gmail/callback`

If the OAuth consent screen is in Testing, add `GMAIL_ALLOWED_EMAIL` as a test user. Connect Gmail once from **Administration → Gmail & AI Inbox** after the new deployment succeeds.

## 3. Configure the free GitHub background check

The workflow file `.github/workflows/gmail-poll.yml` calls ProjectCourier every 30 minutes. In your GitHub repository:

1. Open **Settings → Secrets and variables → Actions**.
2. Under **Variables**, add `PROJECTCOURIER_URL` with the base URL only: `https://projectcourier-39cgecmmm-prabathjayasuriya2003-6167s-projects.vercel.app`.
3. Under **Secrets**, add `CRON_SECRET` with exactly the same random value as Vercel's `CRON_SECRET`.
4. Push the workflow file to the repository's default branch, then open **Actions → ProjectCourier Gmail polling → Run workflow** once to confirm the connection.

On GitHub Free, public-repository standard runners are free. Private repositories have included monthly minutes; a 30-minute schedule is about 1,440 one-minute runs per 30-day month. GitHub may delay scheduled workflows during busy periods. See [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) and [scheduled workflow behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

## 4. Redeploy and check status

After adding Vercel variables, open **Deployments**, select the latest deployment, and choose **Redeploy**. Vercel's Hobby-compatible once-daily backup is in `vercel.json`. The **Check inbox now** button works immediately, and the inbox page triggers a check every minute while it remains open.

## 5. Allow MongoDB Atlas connections

Ensure the Atlas database user has read/write access to `projectcourier`. Atlas must allow the Vercel function to connect. Vercel outbound IPs can vary by plan; use Atlas's Vercel integration or a suitable network access configuration rather than your home IP.

## 6. Configure live courier routing

In **Administration**, add your real branches, pickup facilities, and couriers with their real areas, vehicles, and capacity. Demo couriers are ignored for real assignments. An email or manual pickup remains pending if the matching live routing data is missing; the system will not make up a courier.

## No application login

The app has no sign-in screen. Anyone who knows or discovers the deployed URL can access its operational data and APIs. Avoid real customer data unless the Vercel deployment is otherwise access restricted.
