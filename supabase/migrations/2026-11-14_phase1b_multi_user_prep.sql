-- =====================================================================
-- ROOMLEDGER — PHASE 1B: MULTI-USER PREPARATION (ADDITIVE ONLY)
-- Date: 2026-11-14
--
-- SAFE BY DESIGN
--   * Adds one nullable column, one new table, indexes and two helper triggers.
--   * Does NOT touch rooms / room_members / deposits / expenses / expense_shares /
--     wallet_transactions / settlements rows.
--   * Does NOT change any room id, member id, wallet_custodian_id or amount.
--   * Does NOT drop or replace any existing RLS policy.
--   * Does NOT enable public signup (that is a dashboard/Auth setting, Phase 2).
--   * Idempotent: safe to run more than once.
--
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- 1. rooms.owner_user_id  (nullable, no backfill in this phase)
--    Every room will later own its data through this column. Until Phase 2
--    it stays NULL, so the current application keeps working unchanged.
-- ---------------------------------------------------------------------
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS owner_user_id UUID;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'rooms_owner_user_id_fkey'
    ) THEN
        ALTER TABLE public.rooms
            ADD CONSTRAINT rooms_owner_user_id_fkey
            FOREIGN KEY (owner_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
    END IF;
END $$;

COMMENT ON COLUMN public.rooms.owner_user_id IS
    'Auth user that owns this room (multi-user). NULL for rooms created before the multi-user migration.';

-- ---------------------------------------------------------------------
-- 2. room_invites  (invitation of a registered user into a room)
--    RLS is enabled with NO policies yet, therefore every client request is
--    denied — the current application is unaffected and no data is exposed.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.room_invites (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id       UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    email         VARCHAR(255) NOT NULL,
    role          VARCHAR(20) NOT NULL DEFAULT 'viewer'
                  CHECK (role IN ('owner', 'editor', 'viewer')),
    token         UUID NOT NULL DEFAULT uuid_generate_v4(),
    invited_by    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
    accepted_at   TIMESTAMPTZ,
    accepted_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT room_invites_token_unique UNIQUE (token)
);

ALTER TABLE public.room_invites ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.room_invites IS
    'Pending invitations that link a registered auth user to an existing room member. Policies land in Phase 2.';

-- One pending invite per room+email; accepted/historical rows are kept.
CREATE UNIQUE INDEX IF NOT EXISTS idx_room_invites_pending_unique
    ON public.room_invites (room_id, lower(email))
    WHERE accepted_at IS NULL;

-- ---------------------------------------------------------------------
-- 3. Indexes for room-scoped queries (all idempotent)
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_rooms_owner_user_id      ON public.rooms (owner_user_id);
CREATE INDEX IF NOT EXISTS idx_room_members_profile     ON public.room_members (profile_id);
CREATE INDEX IF NOT EXISTS idx_room_invites_room        ON public.room_invites (room_id);
CREATE INDEX IF NOT EXISTS idx_room_invites_email       ON public.room_invites (lower(email));
CREATE INDEX IF NOT EXISTS idx_deposits_room_member     ON public.deposits (room_id, member_id);
CREATE INDEX IF NOT EXISTS idx_expenses_room_paid_by    ON public.expenses (room_id, paid_by_member_id);
CREATE INDEX IF NOT EXISTS idx_settlements_room_payer   ON public.settlements (room_id, payer_member_id);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_room_reference ON public.wallet_transactions (room_id, reference_id);

-- ---------------------------------------------------------------------
-- 4. profiles auto-creation for NEW auth users
--    Only fires for users created from now on; existing auth users and
--    existing room_members rows are untouched.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, ''),
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ---------------------------------------------------------------------
-- 5. Pin search_path on the existing SECURITY DEFINER ledger triggers
--    (hardening only — function bodies and behaviour are unchanged)
-- ---------------------------------------------------------------------
ALTER FUNCTION public.handle_new_expense_split() SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_new_deposit()       SET search_path = public, pg_temp;

COMMIT;

-- =====================================================================
-- VERIFICATION (read-only; run separately after the block above)
-- =====================================================================
-- 1. New column exists and is nullable:
--    SELECT column_name, is_nullable, data_type
--      FROM information_schema.columns
--     WHERE table_schema='public' AND table_name='rooms' AND column_name='owner_user_id';
--
-- 2. New table exists, RLS on, zero policies:
--    SELECT relname, relrowsecurity FROM pg_class WHERE relname = 'room_invites';
--    SELECT policyname FROM pg_policies WHERE tablename = 'room_invites';   -- expect 0 rows
--
-- 3. Nothing changed in the existing ledger:
--    SELECT
--      (SELECT count(*) FROM rooms)              AS rooms,          -- expect 1
--      (SELECT count(*) FROM room_members)       AS members,        -- expect 6
--      (SELECT count(*) FROM deposits)           AS deposits,       -- expect 4
--      (SELECT sum(amount) FROM deposits)        AS deposit_total,  -- expect 30800.00
--      (SELECT count(*) FROM expenses)           AS expenses,       -- expect 10
--      (SELECT sum(amount) FROM expenses)        AS expense_total,  -- expect 21255.00
--      (SELECT count(*) FROM expense_shares)     AS shares,         -- expect 60
--      (SELECT count(*) FROM settlements)        AS settlements,    -- expect 0
--      (SELECT count(*) FROM wallet_transactions) AS wallet_rows;   -- expect 13
--
-- 4. Custodian + room id unchanged:
--    SELECT id, wallet_custodian_id, month_start_day FROM rooms;
-- =====================================================================
