-- Run this in Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  product_url text,
  goal text CHECK (goal IN ('waitlist', 'downloads')),
  source text DEFAULT 'norva-page',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Keep waitlist emails private: only server-side service_role can read/write
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
