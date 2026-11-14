-- =====================================================================
-- ROOMLEDGER — PHASE 2A: ROOM-SCOPED RLS POLICIES + ROOM RPCs
-- Date: 2026-11-14
--
-- WHY THIS FILE IS ADDITIVE
--   PostgreSQL combines permissive policies with OR. Adding the new p2_*
--   policies while the legacy "Authorized user can ..." policies still exist
--   keeps the current behaviour intact, so the new rules can be verified with
--   real accounts BEFORE the permissive ones are removed by
--   2026-11-14_phase2c_rls_lockdown.sql.
--
-- WHAT IT DOES
--   1. Creates SECURITY DEFINER helpers with a pinned search_path:
--        is_room_member(room_id), is_room_editor(room_id), is_room_owner(room_id),
--        expense_room_id(expense_id), shares_room_with(user_id)
--      They are owned by the migration role (it bypasses RLS), which is what
--      prevents recursive policy evaluation.
--   2. Creates the room lifecycle RPCs the app calls:
--        create_room(...), create_room_invite(...), accept_room_invite(token)
--   3. Adds room-scoped policies named p2_* on:
--        rooms, profiles, room_members, deposits, expenses, expense_shares,
--        wallet_transactions, settlements, room_invites, audit_logs
--
-- SAFE BY DESIGN
--   * No table, column, row, id or amount is modified.
--   * No legacy policy is dropped here (see phase2c for the lockdown).
--   * Idempotent: safe to run more than once.
--
-- ROLE MODEL
--   owner   : full access, member/role/invite/settings management
--             (also satisfied by rooms.owner_user_id = auth.uid() and by the
--              legacy 'admin' role so Room 501 keeps working)
--   editor  : read + insert/update/delete financial records, no role changes
--   viewer  : read only (legacy 'member' maps to viewer)
--   outsider: no rows at all
--
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- 1. Membership helpers (SECURITY DEFINER + pinned search_path)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_room_member(p_room UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
          FROM public.room_members m
         WHERE m.room_id = p_room
           AND m.profile_id = auth.uid()
           AND m.is_active = TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.is_room_editor(p_room UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
          FROM public.room_members m
         WHERE m.room_id = p_room
           AND m.profile_id = auth.uid()
           AND m.is_active = TRUE
           AND m.role IN ('owner', 'admin', 'editor')
    );
$$;

CREATE OR REPLACE FUNCTION public.is_room_owner(p_room UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
          FROM public.rooms r
          LEFT JOIN public.room_members m
                 ON m.room_id = r.id
                AND m.profile_id = auth.uid()
                AND m.is_active = TRUE
         WHERE r.id = p_room
           AND (
                r.owner_user_id = auth.uid()
             OR m.role IN ('owner', 'admin')
           )
    );
$$;

-- Room of an expense share is derived from its parent expense.
CREATE OR REPLACE FUNCTION public.expense_room_id(p_expense UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT room_id FROM public.expenses WHERE id = p_expense;
$$;

-- Used by the profiles policy so roommates can read each other's display name.
CREATE OR REPLACE FUNCTION public.shares_room_with(p_user UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
          FROM public.room_members me
          JOIN public.room_members other ON other.room_id = me.room_id
         WHERE me.profile_id = auth.uid()
           AND me.is_active = TRUE
           AND other.profile_id = p_user
    );
$$;

REVOKE ALL ON FUNCTION public.is_room_member(UUID)   FROM anon;
REVOKE ALL ON FUNCTION public.is_room_editor(UUID)   FROM anon;
REVOKE ALL ON FUNCTION public.is_room_owner(UUID)    FROM anon;
REVOKE ALL ON FUNCTION public.expense_room_id(UUID)  FROM anon;
REVOKE ALL ON FUNCTION public.shares_room_with(UUID) FROM anon;

-- ---------------------------------------------------------------------
-- 2. Room lifecycle RPCs
-- ---------------------------------------------------------------------

-- Creates an independent room, its owner member row and points the wallet
-- custodian at that member. Atomic: a failure leaves no partial room.
CREATE OR REPLACE FUNCTION public.create_room(
    p_name             TEXT,
    p_currency         TEXT    DEFAULT 'PKR',
    p_monthly_target   NUMERIC DEFAULT 15000,
    p_month_start_day  INTEGER DEFAULT 1
)
RETURNS public.rooms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_uid       UUID := auth.uid();
    v_email     TEXT;
    v_full_name TEXT;
    v_member_id UUID;
    v_room      public.rooms;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Please sign in before creating a room.';
    END IF;

    IF COALESCE(btrim(p_name), '') = '' THEN
        RAISE EXCEPTION 'A room name is required.';
    END IF;

    SELECT u.email,
           COALESCE(p.full_name, u.raw_user_meta_data->>'full_name', split_part(COALESCE(u.email, ''), '@', 1))
      INTO v_email, v_full_name
      FROM auth.users u
      LEFT JOIN public.profiles p ON p.id = u.id
     WHERE u.id = v_uid;

    INSERT INTO public.rooms (name, currency, monthly_contribution_target, month_start_day, owner_user_id)
    VALUES (
        btrim(p_name),
        COALESCE(NULLIF(btrim(p_currency), ''), 'PKR'),
        COALESCE(p_monthly_target, 15000),
        LEAST(GREATEST(COALESCE(p_month_start_day, 1), 1), 31),
        v_uid
    )
    RETURNING * INTO v_room;

    INSERT INTO public.room_members (room_id, profile_id, name, email, role, is_active)
    VALUES (
        v_room.id,
        v_uid,
        COALESCE(NULLIF(v_full_name, ''), 'Owner'),
        COALESCE(v_email, ''),
        'owner',
        TRUE
    )
    RETURNING id INTO v_member_id;

    UPDATE public.rooms
       SET wallet_custodian_id = v_member_id
     WHERE id = v_room.id
    RETURNING * INTO v_room;

    RETURN v_room;
END;
$$;

-- Owner-only invitation. Re-uses the pending invitation for the same email.
CREATE OR REPLACE FUNCTION public.create_room_invite(
    p_room_id UUID,
    p_email   TEXT,
    p_role    TEXT DEFAULT 'viewer'
)
RETURNS public.room_invites
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_email  TEXT := lower(btrim(COALESCE(p_email, '')));
    v_role   TEXT := lower(btrim(COALESCE(p_role, 'viewer')));
    v_invite public.room_invites;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Please sign in first.';
    END IF;

    IF NOT public.is_room_owner(p_room_id) THEN
        RAISE EXCEPTION 'Only the room owner can invite members.';
    END IF;

    IF v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
        RAISE EXCEPTION 'Please provide a valid email address.';
    END IF;

    IF v_role NOT IN ('editor', 'viewer') THEN
        RAISE EXCEPTION 'An invitation can only grant the editor or viewer role.';
    END IF;

    SELECT * INTO v_invite
      FROM public.room_invites
     WHERE room_id = p_room_id
       AND lower(email) = v_email
       AND accepted_at IS NULL
       AND expires_at > NOW()
     LIMIT 1;

    IF v_invite.id IS NOT NULL THEN
        RETURN v_invite;
    END IF;

    -- Supersede expired invitations so the partial unique index still holds.
    DELETE FROM public.room_invites
     WHERE room_id = p_room_id
       AND lower(email) = v_email
       AND accepted_at IS NULL;

    INSERT INTO public.room_invites (room_id, email, role, invited_by, expires_at)
    VALUES (p_room_id, v_email, v_role, auth.uid(), NOW() + INTERVAL '14 days')
    RETURNING * INTO v_invite;

    RETURN v_invite;
END;
$$;

-- Links the signed-in user to the invited room. The email must match, and an
-- existing ledger member row (same room + email, profile_id still NULL) is
-- linked instead of duplicated.
CREATE OR REPLACE FUNCTION public.accept_room_invite(p_token UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_uid     UUID := auth.uid();
    v_email   TEXT;
    v_invite  public.room_invites;
    v_member  public.room_members;
    v_role    TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Please sign in to accept the invitation.';
    END IF;

    SELECT lower(COALESCE(email, '')) INTO v_email FROM auth.users WHERE id = v_uid;

    SELECT * INTO v_invite
      FROM public.room_invites
     WHERE token = p_token
     FOR UPDATE;

    IF v_invite.id IS NULL THEN
        RAISE EXCEPTION 'This invitation token is not valid.';
    END IF;
    IF v_invite.accepted_at IS NOT NULL THEN
        RAISE EXCEPTION 'This invitation has already been accepted.';
    END IF;
    IF v_invite.expires_at < NOW() THEN
        RAISE EXCEPTION 'This invitation has expired. Ask the room owner for a new one.';
    END IF;
    IF lower(v_invite.email) <> v_email THEN
        RAISE EXCEPTION 'This invitation was sent to a different email address.';
    END IF;

    v_role := CASE WHEN v_invite.role IN ('owner', 'editor', 'viewer') THEN v_invite.role ELSE 'viewer' END;

    -- Every auth user needs a profile row (the trigger covers new signups only).
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (v_uid, COALESCE(v_email, ''), split_part(COALESCE(v_email, ''), '@', 1))
    ON CONFLICT (id) DO NOTHING;

    SELECT * INTO v_member
      FROM public.room_members
     WHERE room_id = v_invite.room_id
       AND lower(email) = lower(v_invite.email)
     LIMIT 1;

    IF v_member.id IS NOT NULL THEN
        IF v_member.profile_id IS NOT NULL AND v_member.profile_id <> v_uid THEN
            RAISE EXCEPTION 'That ledger member is already linked to another account.';
        END IF;

        -- Never demote the existing owner of the room.
        IF v_member.role IN ('owner', 'admin') THEN
            v_role := v_member.role;
        END IF;

        UPDATE public.room_members
           SET profile_id = v_uid,
               role       = v_role,
               is_active  = TRUE
         WHERE id = v_member.id;
    ELSE
        INSERT INTO public.room_members (room_id, profile_id, name, email, role, is_active)
        VALUES (
            v_invite.room_id,
            v_uid,
            split_part(v_invite.email, '@', 1),
            v_invite.email,
            v_role,
            TRUE
        );
    END IF;

    UPDATE public.room_invites
       SET accepted_at = NOW(),
           accepted_by = v_uid
     WHERE id = v_invite.id;

    RETURN v_invite.room_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_room(TEXT, TEXT, NUMERIC, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.create_room_invite(UUID, TEXT, TEXT)     FROM anon;
REVOKE ALL ON FUNCTION public.accept_room_invite(UUID)                 FROM anon;

GRANT EXECUTE ON FUNCTION public.create_room(TEXT, TEXT, NUMERIC, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_room_invite(UUID, TEXT, TEXT)      TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_room_invite(UUID)                  TO authenticated;

COMMIT;

-- =====================================================================
-- NEW POLICIES (p2_*) — legacy permissive policies stay until phase2c
-- =====================================================================
BEGIN;

-- ---------------------------- rooms ---------------------------------
DROP POLICY IF EXISTS p2_rooms_select_member ON public.rooms;
CREATE POLICY p2_rooms_select_member ON public.rooms
    FOR SELECT TO authenticated
    USING (owner_user_id = auth.uid() OR public.is_room_member(id));

DROP POLICY IF EXISTS p2_rooms_insert_owner ON public.rooms;
CREATE POLICY p2_rooms_insert_owner ON public.rooms
    FOR INSERT TO authenticated
    WITH CHECK (owner_user_id = auth.uid());

DROP POLICY IF EXISTS p2_rooms_update_owner ON public.rooms;
CREATE POLICY p2_rooms_update_owner ON public.rooms
    FOR UPDATE TO authenticated
    USING (public.is_room_owner(id))
    WITH CHECK (public.is_room_owner(id));

DROP POLICY IF EXISTS p2_rooms_delete_owner ON public.rooms;
CREATE POLICY p2_rooms_delete_owner ON public.rooms
    FOR DELETE TO authenticated
    USING (public.is_room_owner(id));

-- --------------------------- profiles -------------------------------
DROP POLICY IF EXISTS p2_profiles_select_self_or_roommate ON public.profiles;
CREATE POLICY p2_profiles_select_self_or_roommate ON public.profiles
    FOR SELECT TO authenticated
    USING (id = auth.uid() OR public.shares_room_with(id));

DROP POLICY IF EXISTS p2_profiles_insert_self ON public.profiles;
CREATE POLICY p2_profiles_insert_self ON public.profiles
    FOR INSERT TO authenticated
    WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS p2_profiles_update_self ON public.profiles;
CREATE POLICY p2_profiles_update_self ON public.profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS p2_profiles_delete_self ON public.profiles;
CREATE POLICY p2_profiles_delete_self ON public.profiles
    FOR DELETE TO authenticated
    USING (id = auth.uid());

-- ------------------------- room_members -----------------------------
DROP POLICY IF EXISTS p2_room_members_select ON public.room_members;
CREATE POLICY p2_room_members_select ON public.room_members
    FOR SELECT TO authenticated
    USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS p2_room_members_insert_owner ON public.room_members;
CREATE POLICY p2_room_members_insert_owner ON public.room_members
    FOR INSERT TO authenticated
    WITH CHECK (public.is_room_owner(room_id));

DROP POLICY IF EXISTS p2_room_members_update_owner ON public.room_members;
CREATE POLICY p2_room_members_update_owner ON public.room_members
    FOR UPDATE TO authenticated
    USING (public.is_room_owner(room_id))
    WITH CHECK (public.is_room_owner(room_id));

DROP POLICY IF EXISTS p2_room_members_delete_owner ON public.room_members;
CREATE POLICY p2_room_members_delete_owner ON public.room_members
    FOR DELETE TO authenticated
    USING (public.is_room_owner(room_id));

-- Financial records: members read, editors write. ----------------------
DROP POLICY IF EXISTS p2_deposits_select ON public.deposits;
CREATE POLICY p2_deposits_select ON public.deposits
    FOR SELECT TO authenticated USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS p2_deposits_insert ON public.deposits;
CREATE POLICY p2_deposits_insert ON public.deposits
    FOR INSERT TO authenticated WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_deposits_update ON public.deposits;
CREATE POLICY p2_deposits_update ON public.deposits
    FOR UPDATE TO authenticated
    USING (public.is_room_editor(room_id))
    WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_deposits_delete ON public.deposits;
CREATE POLICY p2_deposits_delete ON public.deposits
    FOR DELETE TO authenticated USING (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_expenses_select ON public.expenses;
CREATE POLICY p2_expenses_select ON public.expenses
    FOR SELECT TO authenticated USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS p2_expenses_insert ON public.expenses;
CREATE POLICY p2_expenses_insert ON public.expenses
    FOR INSERT TO authenticated WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_expenses_update ON public.expenses;
CREATE POLICY p2_expenses_update ON public.expenses
    FOR UPDATE TO authenticated
    USING (public.is_room_editor(room_id))
    WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_expenses_delete ON public.expenses;
CREATE POLICY p2_expenses_delete ON public.expenses
    FOR DELETE TO authenticated USING (public.is_room_editor(room_id));

-- expense_shares has no room_id: permissions come from the parent expense.
DROP POLICY IF EXISTS p2_expense_shares_select ON public.expense_shares;
CREATE POLICY p2_expense_shares_select ON public.expense_shares
    FOR SELECT TO authenticated
    USING (public.is_room_member(public.expense_room_id(expense_id)));

DROP POLICY IF EXISTS p2_expense_shares_insert ON public.expense_shares;
CREATE POLICY p2_expense_shares_insert ON public.expense_shares
    FOR INSERT TO authenticated
    WITH CHECK (public.is_room_editor(public.expense_room_id(expense_id)));

DROP POLICY IF EXISTS p2_expense_shares_update ON public.expense_shares;
CREATE POLICY p2_expense_shares_update ON public.expense_shares
    FOR UPDATE TO authenticated
    USING (public.is_room_editor(public.expense_room_id(expense_id)))
    WITH CHECK (public.is_room_editor(public.expense_room_id(expense_id)));

DROP POLICY IF EXISTS p2_expense_shares_delete ON public.expense_shares;
CREATE POLICY p2_expense_shares_delete ON public.expense_shares
    FOR DELETE TO authenticated
    USING (public.is_room_editor(public.expense_room_id(expense_id)));

DROP POLICY IF EXISTS p2_wallet_tx_select ON public.wallet_transactions;
CREATE POLICY p2_wallet_tx_select ON public.wallet_transactions
    FOR SELECT TO authenticated USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS p2_wallet_tx_insert ON public.wallet_transactions;
CREATE POLICY p2_wallet_tx_insert ON public.wallet_transactions
    FOR INSERT TO authenticated WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_wallet_tx_update ON public.wallet_transactions;
CREATE POLICY p2_wallet_tx_update ON public.wallet_transactions
    FOR UPDATE TO authenticated
    USING (public.is_room_editor(room_id))
    WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_wallet_tx_delete ON public.wallet_transactions;
CREATE POLICY p2_wallet_tx_delete ON public.wallet_transactions
    FOR DELETE TO authenticated USING (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_settlements_select ON public.settlements;
CREATE POLICY p2_settlements_select ON public.settlements
    FOR SELECT TO authenticated USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS p2_settlements_insert ON public.settlements;
CREATE POLICY p2_settlements_insert ON public.settlements
    FOR INSERT TO authenticated WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_settlements_update ON public.settlements;
CREATE POLICY p2_settlements_update ON public.settlements
    FOR UPDATE TO authenticated
    USING (public.is_room_editor(room_id))
    WITH CHECK (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_settlements_delete ON public.settlements;
CREATE POLICY p2_settlements_delete ON public.settlements
    FOR DELETE TO authenticated USING (public.is_room_editor(room_id));

DROP POLICY IF EXISTS p2_audit_logs_select ON public.audit_logs;
CREATE POLICY p2_audit_logs_select ON public.audit_logs
    FOR SELECT TO authenticated USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS p2_audit_logs_insert ON public.audit_logs;
CREATE POLICY p2_audit_logs_insert ON public.audit_logs
    FOR INSERT TO authenticated WITH CHECK (public.is_room_editor(room_id));

-- Invitations: the owner manages them, an invitee may read their own row.
DROP POLICY IF EXISTS p2_room_invites_select ON public.room_invites;
CREATE POLICY p2_room_invites_select ON public.room_invites
    FOR SELECT TO authenticated
    USING (
        public.is_room_owner(room_id)
        OR lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    );

DROP POLICY IF EXISTS p2_room_invites_insert_owner ON public.room_invites;
CREATE POLICY p2_room_invites_insert_owner ON public.room_invites
    FOR INSERT TO authenticated WITH CHECK (public.is_room_owner(room_id));

DROP POLICY IF EXISTS p2_room_invites_update_owner ON public.room_invites;
CREATE POLICY p2_room_invites_update_owner ON public.room_invites
    FOR UPDATE TO authenticated
    USING (public.is_room_owner(room_id))
    WITH CHECK (public.is_room_owner(room_id));

DROP POLICY IF EXISTS p2_room_invites_delete_owner ON public.room_invites;
CREATE POLICY p2_room_invites_delete_owner ON public.room_invites
    FOR DELETE TO authenticated USING (public.is_room_owner(room_id));

COMMIT;

-- =====================================================================
-- VERIFICATION (read-only; run after the blocks above)
-- =====================================================================
-- Helpers exist with a pinned search_path:
--   SELECT proname, prosecdef, proconfig FROM pg_proc
--    WHERE proname IN ('is_room_member','is_room_editor','is_room_owner',
--                      'expense_room_id','shares_room_with');
--
-- p2_* policies created:
--   SELECT tablename, policyname, cmd FROM pg_policies
--    WHERE schemaname = 'public' AND policyname LIKE 'p2_%'
--    ORDER BY tablename, policyname;
--
-- Legacy policies still present (expected before phase2c):
--   SELECT tablename, policyname FROM pg_policies
--    WHERE schemaname = 'public' AND policyname NOT LIKE 'p2_%'
--    ORDER BY tablename, policyname;
--
-- Ledger untouched:
--   SELECT (SELECT count(*) FROM rooms) AS rooms,
--          (SELECT count(*) FROM room_members) AS members,
--          (SELECT count(*) FROM deposits) AS deposits,
--          (SELECT sum(amount) FROM deposits) AS deposit_total,
--          (SELECT count(*) FROM expenses) AS expenses,
--          (SELECT sum(amount) FROM expenses) AS expense_total,
--          (SELECT count(*) FROM expense_shares) AS shares,
--          (SELECT count(*) FROM wallet_transactions) AS wallet_rows,
--          (SELECT COALESCE(SUM(amount),0) FROM wallet_transactions) AS wallet_balance;
-- =====================================================================
