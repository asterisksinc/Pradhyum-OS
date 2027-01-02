# Putting it on your own address

About 15 minutes. You type the secrets yourself; nobody else needs them.

1. On GitHub, create an empty **private** repository called `pradhyumn-os` and upload this folder.
2. On vercel.com choose Add New, Project, and import it. Do not deploy yet.
3. In the project open Storage, create a Postgres (Neon) database and connect it. This fills in `DATABASE_URL`.
4. In Settings, Environment Variables, add `CRON_SECRET`, a long random text.
5. Deploy. The build creates the tables.
6. Open the address, and choose a password of at least 10 characters within three hours of deploying. After that, setup closes until the next deploy.
7. In the earlier version open Settings and export everything. In the new one, import that file.

## The address

The Vercel project is called `pradhyum-os`. `pradhyum.vercel.app` belongs to another person.

## Check it

`/api/health` answers, a private window shows only the login, and one test expense survives a refresh.

## Going back

Vercel keeps earlier deployments; choose one and promote it. Export before importing anything large.

## DataCircles, every morning

1. In DataCircles: Settings, Integrations, API keys. Make one called Pradhyumn OS, **Read only**, valid for a year.
2. In Vercel, Settings, Environment Variables, Production: add `DATACIRCLES_API_KEY` (that key) and `CRON_SECRET` (any long random text).
3. Redeploy, open DataCircles in the portal and press Update now.

Vercel then calls `/api/cron/datacircles` every morning, between about 06:30 and 07:30 India time. Opening the portal also refreshes the copy when it is more than 12 hours old. A failed or missed update shows on the Command Centre.

## Email from Gmail

1. In the Google account turn on 2-Step Verification, then create an app password at https://myaccount.google.com/apppasswords.
2. In Vercel, Settings, Environment Variables, add `GMAIL_USER` (the address) and `GMAIL_APP_PASSWORD` (the 16 letters). Production only.
3. Redeploy. Messages then shows the address it sends from.
