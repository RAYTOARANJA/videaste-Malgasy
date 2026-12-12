create table if not exists public.emp_checkout_design_settings (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.emp_checkout_design_settings enable row level security;
revoke all on public.emp_checkout_design_settings from anon, authenticated;
grant all on public.emp_checkout_design_settings to service_role;
insert into public.emp_checkout_design_settings (id, settings)
values (1, jsonb_build_object(
  'payment', jsonb_build_object(
    'title', 'Choisis ton service Mobile Money',
    'description', 'Paiement sécurisé · Choisis ton opérateur',
    'buttonText', 'Continuer avec',
    'backgroundColor', '#080d1b',
    'cardColor', '#11182b',
    'textColor', '#ffffff',
    'accentColor', '#8b9cff',
    'logos', jsonb_build_object('MVOLA','','ORANGE_MONEY','','AIRTEL_MONEY','')
  ),
  'success', jsonb_build_object(
    'title', 'Paiement confirmé',
    'description', 'Merci pour votre achat. Votre téléchargement est prêt.',
    'imageUrl', '',
    'buttonText', 'Accéder au téléchargement',
    'accentColor', '#65d6a6'
  ),
  'download', jsonb_build_object(
    'title', 'Votre achat est prêt.',
    'description', 'Retrouvez ci-dessous vos liens de téléchargement.',
    'instructions', 'Cliquez sur le bouton pour récupérer votre fichier.',
    'imageUrl', '',
    'buttonText', 'Télécharger',
    'accentColor', '#8b9cff'
  )
))
on conflict (id) do nothing;
