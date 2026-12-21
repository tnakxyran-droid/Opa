# OPA

## Documentation

- [Description of OPA and its complete backend structure](docs/OPA-STRUCTURE.md)
- [Supabase and Netlify deployment setup](DEPLOYMENT.md)

OPA is a server-backed teaching workspace for creating, editing, versioning, printing, and emailing curriculum-grounded teaching materials.

## Stack

- Next.js and React
- Supabase Auth, Postgres, Storage, and Row-Level Security
- OpenAI-compatible server-side generation
- Resend email delivery
- PDF-Lib PDF generation

## Setup

1. Copy `.env.example` to `.env.local`.
2. Create a Supabase project.
3. Apply `supabase/migrations/001_opa.sql` in the Supabase SQL editor.
4. Enable email sign-in in Supabase Authentication.
5. Set your OpenAI API key and Resend credentials.
6. Configure a verified Resend sender and `OPA_EMAIL_FROM`.
7. Run `npm install`, then `npm run dev`.

Open `http://127.0.0.1:3000`.

## Required arrangements

- Supabase project URL and publishable key
- Supabase service-role key for protected server operations
- OpenAI-compatible API key
- Resend API key and verified sender domain
- Supabase redirect URLs for the application domain
- Private PDF and document storage policy review
- Multimodal text extraction service before PDFs, images, and audio can become grounding context

The repository does not contain provider credentials. Never expose service-role, AI, or email secrets in browser code.
