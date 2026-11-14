-- =====================================================================
-- ROOMLEDGER — PHASE 2B: LINK THE EXISTING NOMAN ACCOUNT TO ROOM 501
-- Date: 2026-11-14
--
-- WHAT IT DOES (three writes, all idempotent)
--   1. profiles:           creates Noman's profile row (the Phase 1B trigger only
--                          fires for accounts created after it was installed).
--   2. room_members:       sets profile_id on Noman's EXISTING member row.
--                          The member id is preserved (and therefore so is
--                          rooms.wallet_custodian_id, which points at it).
--   3. rooms:              sets owner_user_id on the EXISTING Room 501 row.
--
-- WHAT IT DELIBERATELY DOES NOT DO
--   * No room is created, no room id changes, no member is created or deleted.
--   * No deposit / expense / expense_share / wallet_transaction / settlement.
--   * No role change: Noman keeps the role already stored on his member row.
--   * The other five ledger members keep profile_id = NULL (ledger-only).
--   * The duplicate "Ali Raza" auth account is NOT touched or linked.
--
-- SAFETY
--   * Runs inside a transaction and raises an exception (rolling everything
--     back) if the verified ids, room count or member count do not match the
--     audited baseline.
--   * The auth user is looked up by email and must equal the verified UUID.
--   * Safe to re-run.
--
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

BEGIN;

DO $$
DECLARE
    v_email      CONSTANT TEXT := 'nomideveloper007@gmail.com';
    v_user_id    CONSTANT UUID := 'b8cf97a7-da35-44bb-8c40-d034b7b06e06';
    v_room_id    CONSTANT UUID := '2d87ab1f-e0f5-420b-9799-9bb215914da9';
    v_member_id  CONSTANT UUID := '10159410-71a4-4bb5-9f62-3d35b3635461';

    v_found_user UUID;
    v_rooms      INT;
    v_members    INT;
    v_custodian  UUID;
    v_profile_id UUID;
    v_linked     INT;
    v_other_links INT;
BEGIN
    -- ---- preconditions -------------------------------------------------
    SELECT count(*) INTO v_rooms FROM public.rooms;
    IF v_rooms <> 1 THEN
        RAISE EXCEPTION 'ABORT: expected exactly 1 room before linking, found %.', v_rooms;
    END IF;

    SELECT count(*) INTO v_members FROM public.room_members WHERE room_id = v_room_id;
    IF v_members <> 6 THEN
        RAISE EXCEPTION 'ABORT: expected exactly 6 members in Room 501, found %.', v_members;
    END IF;

    SELECT wallet_custodian_id INTO v_custodian FROM public.rooms WHERE id = v_room_id;
    IF v_custodian IS DISTINCT FROM v_member_id THEN
        RAISE EXCEPTION 'ABORT: Room 501 wallet custodian is %, expected %.', v_custodian, v_member_id;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.room_members WHERE id = v_member_id AND room_id = v_room_id
    ) THEN
        RAISE EXCEPTION 'ABORT: member % is not part of Room 501.', v_member_id;
    END IF;

    -- ---- identify the auth user by email (never guess the UUID) ---------
    SELECT id INTO v_found_user FROM auth.users WHERE lower(email) = v_email;
    IF v_found_user IS NULL THEN
        RAISE EXCEPTION 'ABORT: no auth user with email % exists.', v_email;
    END IF;
    IF v_found_user <> v_user_id THEN
        RAISE EXCEPTION 'ABORT: % resolves to %, expected the verified UUID %.',
            v_email, v_found_user, v_user_id;
    END IF;

    -- The email must not already belong to a different profile row.
    IF EXISTS (
        SELECT 1 FROM public.profiles WHERE lower(email) = v_email AND id <> v_user_id
    ) THEN
        RAISE EXCEPTION 'ABORT: another profile already owns the email %.', v_email;
    END IF;

    -- ---- 1. profile ----------------------------------------------------
    INSERT INTO public.profiles (id, email, full_name)
    SELECT u.id,
           lower(u.email),
           COALESCE(NULLIF(u.raw_user_meta_data->>'full_name', ''), 'Noman')
      FROM auth.users u
     WHERE u.id = v_user_id
    ON CONFLICT (id) DO UPDATE
        SET email = EXCLUDED.email
      WHERE public.profiles.email IS DISTINCT FROM EXCLUDED.email;

    SELECT profile_id INTO v_profile_id FROM public.room_members WHERE id = v_member_id;

    -- ---- 2. link the existing member row (id preserved) -----------------
    IF v_profile_id IS NOT NULL AND v_profile_id <> v_user_id THEN
        RAISE EXCEPTION 'ABORT: member % is already linked to profile %.', v_member_id, v_profile_id;
    END IF;

    UPDATE public.room_members
       SET profile_id = v_user_id
     WHERE id = v_member_id
       AND (profile_id IS NULL OR profile_id = v_user_id);

    -- ---- 3. room ownership ---------------------------------------------
    UPDATE public.rooms
       SET owner_user_id = v_user_id
     WHERE id = v_room_id
       AND (owner_user_id IS NULL OR owner_user_id = v_user_id);

    -- ---- post-conditions ------------------------------------------------
    SELECT count(*) INTO v_other_links
      FROM public.room_members
     WHERE room_id = v_room_id
       AND profile_id IS NOT NULL
       AND id <> v_member_id;
    IF v_other_links <> 0 THEN
        RAISE EXCEPTION 'ABORT: % other member(s) unexpectedly have a profile_id.', v_other_links;
    END IF;

    SELECT count(*) INTO v_linked
      FROM public.room_members
     WHERE id = v_member_id AND profile_id = v_user_id;
    IF v_linked <> 1 THEN
        RAISE EXCEPTION 'ABORT: Noman member row was not linked.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.rooms WHERE id = v_room_id AND owner_user_id = v_user_id
    ) THEN
        RAISE EXCEPTION 'ABORT: Room 501 owner_user_id was not set.';
    END IF;

    SELECT count(*) INTO v_rooms FROM public.rooms;
    SELECT count(*) INTO v_members FROM public.room_members WHERE room_id = v_room_id;
    IF v_rooms <> 1 OR v_members <> 6 THEN
        RAISE EXCEPTION 'ABORT: baseline changed (% rooms, % members).', v_rooms, v_members;
    END IF;

    RAISE NOTICE 'Linked % (%) to room % / member %. Room and member counts unchanged.',
        v_email, v_user_id, v_room_id, v_member_id;
END $$;

COMMIT;

-- =====================================================================
-- VERIFICATION (read-only; run after the block above)
-- =====================================================================
-- Expected: one row, profile_id = b8cf97a7-da35-44bb-8c40-d034b7b06e06
--   SELECT id, name, email, role, profile_id
--     FROM public.room_members
--    WHERE room_id = '2d87ab1f-e0f5-420b-9799-9bb215914da9'
--    ORDER BY name;
--
-- Expected: the five remaining members have profile_id IS NULL, and exactly
-- ONE non-null value in the whole table:
--   SELECT count(*) FILTER (WHERE profile_id IS NOT NULL) AS linked,
--          count(*) FILTER (WHERE profile_id IS NULL)     AS ledger_only
--     FROM public.room_members;
--
-- Expected: owner_user_id = b8cf97a7-da35-44bb-8c40-d034b7b06e06 and the
-- custodian still 10159410-71a4-4bb5-9f62-3d35b3635461
--   SELECT id, name, owner_user_id, wallet_custodian_id, month_start_day FROM public.rooms;
--
-- Financial baseline must be unchanged (30,800 / 21,255 / 9,885):
--   SELECT (SELECT sum(amount) FROM public.deposits) AS deposits,
--          (SELECT sum(amount) FROM public.expenses) AS expenses,
--          (SELECT COALESCE(sum(amount),0) FROM public.wallet_transactions) AS wallet;
-- =====================================================================
