# Videaste Malgasy

Next.js App Router + TypeScript, Supabase, Stripe Checkout, Papi.mg and Brevo.

## Local setup
1. Install Node.js 20.9+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill server-side credentials.
3. Generate the admin password hash with `node -e "require('bcryptjs').hash('YOUR_PASSWORD',12).then(console.log)"` and set `ADMIN_PASSWORD_HASH`.
4. Review and manually apply `supabase/migrations/20261209000100_secure_payment_system.sql` in the intended Supabase project. This repository migration has not been executed.
5. Configure Stripe webhook at `/api/webhooks/stripe` and Papi callback at `/api/webhooks/papi`.
6. Run `npm run dev`, then `npm run typecheck` and `npm run build`.

Papi adapter currently expects a JSON create-payment endpoint returning `payment_url` or `checkout_url`; adapt the request and webhook field mapping to the exact Papi merchant API contract before production. The Papi webhook expects an HMAC-SHA256 hex signature in `x-papi-signature` (or `x-signature`) over the raw request body. Confirm these with Papi merchant documentation.

The in-memory login limiter is per process; use a shared rate-limit store (e.g. Redis/Upstash) before horizontally scaled production deployment.
