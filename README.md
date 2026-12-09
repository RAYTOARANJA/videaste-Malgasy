# Videaste Malgasy

Next.js App Router + TypeScript, Supabase, Stripe Checkout, Papi.mg and Brevo.

## Local setup
1. Install Node.js 20.9+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill server-side credentials.
3. Generate the admin password hash with `node -e "require('bcryptjs').hash('YOUR_PASSWORD',12).then(console.log)"` and set `ADMIN_PASSWORD_HASH`.
4. For a new Supabase project, apply every SQL migration in `supabase/migrations/` in filename order. The connected project `jmmzzpdobjfzqhnyktfj` already has both current migrations applied.
5. Set the server environment variables listed in `.env.example`. Configure the Stripe webhook at `/api/webhooks/stripe` and the Papi callback at `/api/webhooks/papi`.
6. Run `npm run dev`, then `npm run typecheck` and `npm run build`. GitHub Actions runs these checks on pushes to `feature/all-changes`.

Papi's direct Mobile Money API uses `POST https://app.papi.mg/engine/api/v1/payments` with `paymentMethod`, `phoneNumber`, and Orange Money's `temporaryCode` when applicable. The callback uses the documented `X-Papi-Signature` HMAC-SHA256 format. `PAPI_API_KEY` is the API key; `PAPI_WEBHOOK_SECRET` is the separate signing secret (the full `pwhsec_...` value) from Papi Developers > Signing secret. The site redirects to Papi's hosted payment page; the payment page remains hosted by Papi.

Admin login throttling is stored in Supabase and shared across application instances.


## Required environment variables

- `NEXT_PUBLIC_SITE_URL`: the public HTTPS base URL of the deployed site.
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: the connected Supabase project URL and server-only service-role key.
- `ADMIN_PASSWORD_HASH`: bcrypt hash of the single admin password.
- `ADMIN_SESSION_SECRET` and `DOWNLOAD_TOKEN_SECRET`: independent random secrets; never reuse one for the other.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`: Stripe API secret and webhook signing secret.
- `PAPI_API_KEY` and `PAPI_WEBHOOK_SECRET`: Papi API key and application signing secret.
- `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and `BREVO_SENDER_NAME`: Brevo transactional email credentials and verified sender.

Never commit real credentials or send them in chat. Configure them in the hosting provider's encrypted environment-variable settings.
