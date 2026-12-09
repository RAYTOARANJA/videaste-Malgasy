# Edit Market Pro

Premium digital products marketplace checkout and admin interface.

## Design preview

This branch contains the first responsive design implementation for:

- Checkout method selection (PAPI / Stripe)
- PAPI mobile money form and pending verification state
- Stripe checkout presentation
- Payment failure and success/download states
- Admin dashboard visual foundation

## Run locally

```bash
npm install
npm run dev
```

The current screens are visual prototypes. Payment sessions, payment verification, download authorization, product data, and dashboard metrics must be connected to the trusted server-side Stripe/PAPI and Supabase flows before production use. No secret keys belong in client-side code.
