ALTER TABLE public.emp_products
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS original_price_ariary bigint,
  ADD COLUMN IF NOT EXISTS original_price_eur_cents bigint;

ALTER TABLE public.emp_products
  DROP CONSTRAINT IF EXISTS emp_products_original_price_ariary_positive,
  ADD CONSTRAINT emp_products_original_price_ariary_positive
    CHECK (original_price_ariary IS NULL OR original_price_ariary > 0),
  DROP CONSTRAINT IF EXISTS emp_products_original_price_eur_cents_positive,
  ADD CONSTRAINT emp_products_original_price_eur_cents_positive
    CHECK (original_price_eur_cents IS NULL OR original_price_eur_cents > 0);
