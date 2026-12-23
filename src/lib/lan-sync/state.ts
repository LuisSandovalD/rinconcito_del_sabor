// Local-only metadata; never part of the business data replica.
export const stateDDL = `
CREATE TABLE IF NOT EXISTS public.rinconcito_sync_state (
  id integer PRIMARY KEY CHECK (id = 1),
  baseline jsonb,
  target text,
  status text NOT NULL DEFAULT 'pending',
  requested_at timestamptz,
  attempted_at timestamptz,
  last_success timestamptz,
  uploaded int NOT NULL DEFAULT 0,
  downloaded int NOT NULL DEFAULT 0,
  pending_count int,
  conflict_tables text[] NOT NULL DEFAULT '{}',
  message text
);
ALTER TABLE public.rinconcito_sync_state ADD COLUMN IF NOT EXISTS pending_count int;
INSERT INTO public.rinconcito_sync_state (id) VALUES (1) ON CONFLICT DO NOTHING;
`;
