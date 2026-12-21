# Deploy OPA

OPA is prepared for Vercel and Supabase. The provider credentials intentionally do not live in this repository.

## 1. Create the Supabase project

Create a Supabase project, then configure:

- **Project URL**: `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key**: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- **Service-role key**: `SUPABASE_SERVICE_ROLE_KEY`

Apply `supabase/migrations/001_opa.sql` through the Supabase SQL editor.

Enable email sign-in under **Authentication → Providers**.

Add the deployed URL and `http://127.0.0.1:3000` to **Authentication → URL Configuration**:

- Site URL
- Redirect URLs: `/auth/callback`

Create the `vault-files` bucket only through the migration. It is private and protected by storage policies.

## 2. Configure external services

Set these Vercel environment variables:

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

Use a verified Resend sender and never expose the service-role, OpenAI, or Resend keys to browser code.

## 3. Deploy to Vercel

1. Import `tnakxyran-droid/Opa` in Vercel.
2. Add the environment variables above.
3. Deploy `main`.
4. Update `NEXT_PUBLIC_APP_URL` to the production URL.
5. Redeploy.

## 4. Configure GitHub Actions deployment

Add these GitHub repository secrets:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

Pushing to `main` or manually running the Deploy OPA workflow deploys the project to production.
