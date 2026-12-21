# Deploy OPA

OPA is configured for Netlify hosting with Supabase for authentication, Postgres, and private storage. Provider credentials intentionally do not live in this repository.

## 1. Create the Supabase project

Create a Supabase project, then configure:

- **Project URL**: `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key**: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- **Service-role key**: `SUPABASE_SERVICE_ROLE_KEY`

Apply `supabase/migrations/001_opa.sql` through the Supabase SQL editor.

Enable email sign-in under **Authentication → Providers**.

Add your Netlify site URL and `http://127.0.0.1:3000` to **Authentication → URL Configuration**:

- Site URL
- Redirect URLs ending in `/auth/callback`

The migration creates the private `vault-files` bucket and owner-scoped storage policies.

## 2. Configure service environment variables

In Netlify, set the following for Production, Deploy Previews, and Local Development as appropriate:

| Variable | Scope |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only |
| `OPENAI_API_KEY` | Server-only |
| `OPENAI_MODEL` | Server-only |
| `RESEND_API_KEY` | Server-only |
| `OPA_EMAIL_FROM` | Server-only |
| `NEXT_PUBLIC_APP_URL` | Public |

Use a verified Resend sender. Never expose the Supabase service-role, OpenAI, or Resend keys to browser code.

## 3. Connect the Netlify site

1. Import `tnakxyran-droid/Opa` in Netlify.
2. Select the `main` branch.
3. Keep the build command `npm run build` and publish directory `.next`; `netlify.toml` configures the Next.js adapter.
4. Add the environment variables above and deploy.
5. Set `NEXT_PUBLIC_APP_URL` to the production site URL and redeploy.

## 4. Optional GitHub Actions deployment

Netlify's Git integration is the simplest deployment route. If deploying from GitHub Actions instead, add these repository secrets:

- `NETLIFY_AUTH_TOKEN`
- `NETLIFY_SITE_ID`

The `Deploy OPA to Netlify` workflow runs on pushes to `main` and can also be started manually.
