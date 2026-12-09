# Videaste Malgasy

Next.js App Router + TypeScript, Supabase, Stripe Checkout, Papi.mg and Brevo.

## Local setup
1. Install Node.js 20.9+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill server-side credentials.
3. Generate the admin password hash with `node -e "require('bcryptjs').hash('YOUR_PASSWORD',12).then(console.log)"` and set `ADMIN_PASSWORD_HASH`.
4. Review and manually apply `supabase/migrations/20261209000100_secure_payment_system.sql` in the intended Supabase project. This repository migration has not been executed.
5. Configure Stripe webhook at `/api/webhooks/stripe` and Papi callback at `/api/webhooks/papi`.
6. Run `npm run dev`, then `npm run typecheck` and `npm run build`.

Papi's direct Mobile Money API uses `POST https://app.papi.mg/engine/api/v1/payments` with `paymentMethod`, `phoneNumber`, and Orange Money's `temporaryCode` when applicable. The callback uses the documented `X-Papi-Signature` HMAC-SHA256 format. `PAPI_API_KEY` is the API key; `PAPI_WEBHOOK_SECRET` is the separate signing secret (the full `pwhsec_...` value) from Papi Developers > Signing secret. The site redirects to Papi's hosted payment page; the payment page remains hosted by Papi.

Admin login throttling is stored in Supabase and shared across application instances.
