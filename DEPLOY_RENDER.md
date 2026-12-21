# Deploy Studyflow on Render

This repository includes a Render Static Site Blueprint in `render.yaml`.

## Deploy from GitHub

1. Open [Render Blueprints](https://dashboard.render.com/blueprints) and choose **New Blueprint Instance**.
2. Connect `mhilman0711/StudyFlow` and select branch `master`.
3. Use the `render.yaml` at the repository root.
4. Enter the following values from your local `frontend/.env` when Render prompts for them.

| Variable | Value |
| --- | --- |
| VITE_SUPABASE_URL | Supabase project URL |
| VITE_SUPABASE_ANON_KEY | Supabase public anon or publishable key |
| VITE_GOOGLE_CLIENT_ID | Google OAuth web client ID |

The Blueprint sets `VITE_GOOGLE_CALENDAR_ID` to `primary`.
Vite embeds these public client settings during the build. Keep service role keys and OAuth client secrets out of these settings.

## Manual Static Site settings

If creating a Static Site without a Blueprint, use these exact settings.

| Setting | Value |
| --- | --- |
| Repository | https://github.com/mhilman0711/StudyFlow |
| Branch | master |
| Root Directory | frontend |
| Build Command | pnpm install --frozen-lockfile && pnpm run build |
| Publish Directory | dist |
| NODE_VERSION | 24 |

Set the same three environment variables before the initial build.
Add a rewrite from `/*` to `/index.html` for direct links.
The build prepares the PDF/OCR assets automatically.

## Connect the production URL

Use the actual HTTPS URL assigned by Render.

- In Google Cloud Console, open the OAuth web client and add the Render origin under **Authorized JavaScript origins**. Enter the origin without a path, for example `https://your-site.onrender.com`.
- In Supabase Authentication URL Configuration, set the production **Site URL** to the Render URL. Add that URL to the redirect allow list for email confirmation links.
- Ensure `frontend/supabase/schema.sql` has been applied to your Supabase project. Run the seed only if you want demo data.

## Verify after deployment

- Open the homepage and sign in with an existing account.
- Reload `/#app` and verify session recovery.
- Connect Google Calendar and create a test task with a reminder.
- Import a small PDF and verify the reviewed classes.
- Check the browser console and Render build logs if a step fails.

Changes to Vite environment variables require a new build and deployment.

## References

- [Render Static Sites](https://render.com/docs/static-sites)
- [Render Blueprint specification](https://render.com/docs/blueprint-spec)
- [Render environment variables](https://render.com/docs/configure-environment-variables)
