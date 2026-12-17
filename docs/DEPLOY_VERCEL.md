# Deploying the web app to Vercel

1. Push the repository to GitHub (already done for this branch).
2. In Vercel: **Add New → Project → Import** `repform`. The framework is detected as Vite. `vercel.json` already sets the build command, output directory, SPA rewrites and the service-worker cache headers.
3. **Environment variables** (Project → Settings → Environment Variables):
   - `VITE_PUBLIC_APP_URL` = your production URL, e.g. `https://repform.vercel.app` (used for the QR code).
   - `VITE_SUPPORT_EMAIL` = public support address.
   - Optional: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PLAY_STORE_URL`.
4. Deploy. Visit `/download` to check the QR code and buttons.
5. **APK hosting:** put the signed APK at `public/downloads/repform.apk` and redeploy, or point `VITE_APK_URL` at a GitHub Release asset (public repos only). The download page sends a HEAD request and only shows the APK button if the file exists. `vercel.json` serves `.apk` with the correct content type and as an attachment.
6. Custom domain: Project → Domains. Update `VITE_PUBLIC_APP_URL` and redeploy so the QR code matches.

## Supabase (optional)
1. Create a project, then run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Authentication → URL configuration: add your production URL and `<url>/account` as redirect URLs (email confirmation and password reset).
3. Copy the **Project URL** and **anon public** key into Vercel env vars. Never put the service-role key in any `VITE_` variable.
