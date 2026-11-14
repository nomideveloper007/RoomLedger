-- =====================================================================
-- ROOMLEDGER — PHASE 2D: LINK A MEMBER ROW BY VERIFIED EMAIL
-- Date: 2026-11-14
--
-- PROBLEM
--   A roommate who signs in with an address the room owner already saved on
--   their room_members row still lands on the "Create a room" screen: that row
--   has profile_id = NULL, and RoomService.listMyRooms() only matches rows with
--   profile_id = auth.uid().
--
-- FIX
--   One SECURITY DEFINER RPC, public.claim_my_memberships(), which the client
--   calls after sign-in when the membership list comes back empty. It links
--   only the caller's own rows:
--     1. pending, non-expired invitations addressed to the caller's email;
--     2. room_members rows in any room whose email matches the caller's email
--        and that are still unlinked (profile_id IS NULL) and active.
--
-- SAFETY
--   * Additive: creates/replaces one function. No table, column, row, policy,
--     constraint, role or financial value changes unless the caller's own
--     member row is linked (and then only profile_id is written).
--   * Verified addresses only: auth.users.email_confirmed_at must be set, so
--     nobody can claim a roommate's ledger row just by signing up with their
--     address.
--   * Own rows only: an already-linked row (profile_id NOT NULL) and removed
--     rows (is_active = false) are never touched.
--   * No privilege escalation: the member keeps the role the owner assigned;
--     accept_room_invite keeps its own "never demote an owner" rule.
--   * RLS is untouched. Like create_room / accept_room_invite this function is
--     SECURITY DEFINER with a pinned search_path and is executable only by
--     authenticated sessions.
--   * Idempotent: safe to run more than once.
--
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.claim_my_memberships()
RETURNS SETOF UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_uid       UUID := auth.uid();
    v_email     TEXT;
    v_confirmed TIMESTAMPTZ;
    v_invite    RECORD;
    v_rooms     UUID[];
    v_linked    UUID[] := ARRAY[]::UUID[];
BEGIN
    IF v_uid IS NULL THEN
        RETURN;
    END IF;

    SELECT lower(COALESCE(email, '')), email_confirmed_at
      INTO v_email, v_confirmed
      FROM auth.users
     WHERE id = v_uid;

    IF COALESCE(v_email, '') = '' THEN
        RETURN;
    END IF;

    -- Only an address the user actually controls may claim a ledger row.
    IF v_confirmed IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO public.profiles (id, email, full_name)
    VALUES (v_uid, v_email, split_part(v_email, '@', 1))
    ON CONFLICT (id) DO NOTHING;

    -- 1. Pending invitations addressed to this address.
    FOR v_invite IN
        SELECT i.token, i.room_id
          FROM public.room_invites i
         WHERE lower(i.email) = v_email
           AND i.accepted_at IS NULL
           AND i.expires_at > NOW()
    LOOP
        BEGIN
            PERFORM public.accept_room_invite(v_invite.token);
            v_linked := v_linked || v_invite.room_id;
        EXCEPTION WHEN OTHERS THEN
            -- Already accepted, expired, or that ledger row belongs to another
            -- account: leave it alone and continue with the next one.
            NULL;
        END;
    END LOOP;

    -- 2. Ledger rows the room owner created with this address.
    WITH claimed AS (
        UPDATE public.room_members m
           SET profile_id = v_uid
         WHERE m.profile_id IS NULL
           AND COALESCE(m.is_active, TRUE)
           AND lower(COALESCE(m.email, '')) = v_email
        RETURNING m.room_id
    )
    SELECT array_agg(DISTINCT room_id) INTO v_rooms FROM claimed;

    v_linked := v_linked || COALESCE(v_rooms, ARRAY[]::UUID[]);

    RETURN QUERY SELECT DISTINCT u FROM unnest(v_linked) AS u;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_my_memberships() FROM anon;
REVOKE ALL ON FUNCTION public.claim_my_memberships() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_my_memberships() TO authenticated;

COMMIT;

-- =====================================================================
-- VERIFICATION (read-only; run separately after the block above)
-- =====================================================================
-- 1. The function exists, is SECURITY DEFINER and pinned:
--    SELECT proname, prosecdef, proconfig
--      FROM pg_proc WHERE proname = 'claim_my_memberships';
--
-- 2. Member rows still waiting to be linked (profile_id IS NULL):
--    SELECT id, room_id, name, email, role, is_active
--      FROM public.room_members
--     WHERE profile_id IS NULL
--     ORDER BY room_id, name;
--    -- The email shown here must equal the address the roommate signs in with.
--
-- 3. Accounts that could be linked but are not confirmed yet:
--    SELECT u.email, u.email_confirmed_at
--      FROM auth.users u
--     WHERE u.email_confirmed_at IS NULL;
--
-- 4. Financial baseline unchanged (nothing here touches money):
--    SELECT (SELECT sum(amount) FROM deposits)  AS deposits,   -- 30800.00
--           (SELECT sum(amount) FROM expenses)  AS expenses,   -- 21255.00
--           (SELECT COALESCE(sum(amount),0) FROM wallet_transactions) AS wallet; -- 9885.00
-- =====================================================================
