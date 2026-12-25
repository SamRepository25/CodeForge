ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS coming_soon boolean NOT NULL DEFAULT false;
