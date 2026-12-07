# ProjectCourier on the Vercel Hobby plan

This setup keeps Vercel on the free Hobby plan. Vercel's own cron runs once daily so deployment passes its schedule limit. GitHub Actions calls the same protected worker every 30 minutes, and the visible Gmail page checks every 5 seconds while open.

## 1. Add Vercel environment variables

In **Vercel → projectcourier → Settings → Environment Variables**, add these for **Production**:

| Name | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection URI |
| `MONGODB_DB` | `projectcourier` |
| `AI_PROVIDER` | `openrouter` |
| `AI_BASE_URL` | `https://openrouter.ai/api/v1` |
| `AI_API_KEY` | OpenRouter API key |
| `AI_MODEL` | `openai/gpt-oss-120b` |
| `GMAIL_CLIENT_ID` | Google OAuth web client ID |
| `GMAIL_CLIENT_SECRET` | Google OAuth web client secret |
| `GMAIL_REDIRECT_URI` | `https://YOUR-STABLE-PRODUCTION-DOMAIN/api/gmail/callback` |
| `GMAIL_ALLOWED_EMAIL` | Gmail mailbox ProjectCourier should connect |
| `GMAIL_TOKEN_ENCRYPTION_KEY` | Base64-encoded 32-byte key |
| `GMAIL_SYNC_QUERY` | `in:inbox newer_than:2d` |
| `GMAIL_AUTO_CREATE_PICKUPS` | `true` |
| `GMAIL_AUTO_SEND_CONFIRMATION` | `true` |
| `CRON_SECRET` | A long, random secret; you will add the same value to GitHub in step 3 |

Use your stable production domain here, not a URL copied from an individual deployment. To find it, open Vercel → `projectcourier` → **Settings → Domains** and copy the domain marked for Production. For example, if Vercel shows `projectcourier.vercel.app`, set this value to `https://projectcourier.vercel.app/api/gmail/callback`. Use your actual domain in place of the example.

Before production, rotate any MongoDB password, AI API key, and Google OAuth client secret previously pasted into chat. The OpenRouter key pasted into chat is exposed: revoke it and create a fresh key before adding `AI_API_KEY` to Vercel. Keep `.env.local` out of GitHub and never put secrets in source files.

## 2. Add the Google callback URL

Follow these clicks in Google Cloud Console:

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. At the top of the page, select the same Google Cloud project you used to create the Gmail OAuth client.
3. In the left menu, open **Google Auth Platform → Clients**.
4. Click the existing **Web application** OAuth client. Do not create a new client.
5. Find **Authorized redirect URIs** and click **Add URI**.
6. Paste this complete address into the new URI box:

   `https://YOUR-STABLE-PRODUCTION-DOMAIN/api/gmail/callback`

7. Click **Save** at the bottom of the page.
8. Replace `YOUR-STABLE-PRODUCTION-DOMAIN` with the production domain you copied from Vercel → `projectcourier` → **Settings → Domains**. The full URI must exactly match Vercel's `GMAIL_REDIRECT_URI`; don't add a trailing slash.

If the Google consent screen says **Testing**, go to **Google Auth Platform → Audience → Test users**, add the Gmail address stored in Vercel's `GMAIL_ALLOWED_EMAIL`, and save. After the Vercel deployment succeeds, open ProjectCourier → **Administration → Gmail & AI Inbox** → **Connect Gmail**, choose that mailbox, and approve the requested access.

## 3. Configure the free GitHub background check

This step is optional. It makes GitHub check for email about every 30 minutes even when the ProjectCourier website is closed. Without it, Vercel Hobby checks once a day; the **Check inbox now** button and the once-a-minute check while the Gmail page is open still work.

### A. Set the shared secret in Vercel

1. In Vercel, open the `projectcourier` project.
2. Open **Settings → Domains**. Copy the domain marked **Production** (not a URL from a deployment details page). If there is no production domain, first make sure a deployment is marked **Ready**, then assign a production domain to the project.
3. Open **Settings → Environment Variables**.
4. Add a variable named `CRON_SECRET`.
5. For its value, create a long random string that you have not used for any other password. Keep it private. For example, in PowerShell run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and copy the output directly into Vercel. Do not paste that value into chat or commit it to a file.
6. Select **Production**, then click **Save**.
7. Open **Settings → Environment Variables** again and set `GMAIL_REDIRECT_URI` to `https://YOUR-STABLE-PRODUCTION-DOMAIN/api/gmail/callback`, using the domain copied in step 2. Save it.
8. Open **Deployments**, select the latest deployment, click its **⋯** menu, and choose **Redeploy**. Wait until it is marked **Ready** before running the GitHub workflow.

### B. Add the production URL and same secret in GitHub

1. Open your repository: `https://github.com/Prabath397/projectcourier`.
2. Click the repository's **Settings** tab.
3. In the left sidebar, find **Secrets and variables**, then click **Actions**.
4. In the **Variables** tab, click **New repository variable**.
5. Enter name `PROJECTCOURIER_URL` and value `https://YOUR-STABLE-PRODUCTION-DOMAIN`, replacing the placeholder with the same domain copied from Vercel. Do not include a deployment-specific ID, a trailing slash, or `/api/cron/gmail`. Click **Add variable**. If this variable already exists, edit it to replace the old deployment URL.
6. Select the **Secrets** tab, then click **New repository secret**.
7. Enter name `CRON_SECRET`. For the value, paste the exact same random string you saved as Vercel's `CRON_SECRET`. Click **Add secret**.

### C. Push the workflow file to GitHub

The workflow file is `.github/workflows/gmail-poll.yml`. From the project folder in Git Bash, run:

```bash
git add .github/workflows/gmail-poll.yml
git commit -m "Add free background Gmail polling"
git push origin main
```

If Git says there is nothing to commit, the workflow is already committed; continue to part D.

### D. Run it once to confirm setup

1. Open the repository page: [github.com/Prabath397/projectcourier](https://github.com/Prabath397/projectcourier). Make sure you are signed in to GitHub.
2. Near the top of the repository, click the **Actions** tab. It is in the same row as **Code**, **Issues**, and **Pull requests**. If the row is collapsed, click **⋯** to find **Actions**.
3. On the Actions page, look at the workflow list on the left and click **ProjectCourier Gmail polling**.
4. On the right side, click **Run workflow**. If you don't see that button, first check that `.github/workflows/gmail-poll.yml` is present on the repository's `main` branch and that Actions are enabled for the repository.
5. In the small menu that opens, leave the branch set to `main`, then click the green **Run workflow** button.
6. A new run appears in the list. Click it to see its status. The screenshot's `DEPLOYMENT_NOT_FOUND` / HTTP 404 means `PROJECTCOURIER_URL` points at a Vercel deployment URL that no longer exists; replace it with the stable production domain from **Vercel → projectcourier → Settings → Domains**. A 401/403 instead usually means the GitHub and Vercel `CRON_SECRET` values do not match.

After that, GitHub will start scheduled checks about every 30 minutes. GitHub may delay scheduled runs during busy periods. On GitHub Free, standard runners for public repositories are free; private repositories use included monthly minutes. See [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) and [scheduled workflow behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

On GitHub Free, public-repository standard runners are free. Private repositories have included monthly minutes; a 30-minute schedule is about 1,440 one-minute runs per 30-day month. GitHub may delay scheduled workflows during busy periods. See [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) and [scheduled workflow behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

## 4. Redeploy and check status

After adding Vercel variables, open **Deployments**, select the latest deployment, and choose **Redeploy**. Vercel's Hobby-compatible once-daily backup is in `vercel.json`. The **Check inbox now** button works immediately, and the visible inbox page triggers a check every 5 seconds while it remains open.

## 5. Allow MongoDB Atlas connections

Ensure the Atlas database user has read/write access to `projectcourier`. Atlas must allow the Vercel function to connect. Vercel outbound IPs can vary by plan; use Atlas's Vercel integration or a suitable network access configuration rather than your home IP.

## 6. Configure live courier routing

In **Administration**, configure branches, pickup facilities, and active couriers with their areas and capacity. Active couriers are considered available for pickups in their routes. An empty vehicle list means the courier can take any vehicle type; a configured vehicle list restricts assignments to those vehicle types. A pickup remains pending if its facility branch, courier route, or capacity does not match.

## No application login

The app has no sign-in screen. Anyone who knows or discovers the deployed URL can access its operational data and APIs. Avoid real customer data unless the Vercel deployment is otherwise access restricted.
