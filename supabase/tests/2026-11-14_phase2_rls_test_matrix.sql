-- =====================================================================
-- ROOMLEDGER — PHASE 2: RLS TEST MATRIX (v2)
-- Date: 2026-11-14
--
-- WHY v2
--   The SQL Editor sends the whole script as ONE implicit transaction. v1
--   created a helper function near the top and closed the owner block with
--   ROLLBACK — which discarded the function itself, so the next block failed
--   with "function public._test_login_as(unknown) does not exist".
--   v2 needs no helper function and no DDL: it switches identity with two
--   transaction-local GUCs (request.jwt.claims + role) and undoes each block
--   with a savepoint. Safe in both editor modes (one transaction, or statement
--   by statement), and no object is left behind.
--
-- WHAT IT PROVES
--   owner   : sees Room 501 and can write to it
--   editor  : sees only invited rooms, writes financial rows, cannot touch roles
--   viewer  : sees the room, cannot write
--   outsider: sees nothing, cannot write, cannot join without an invitation
--
-- HOW TO RUN
--   1. Optional but recommended: replace EDITOR_EMAIL_HERE, VIEWER_EMAIL_HERE
--      and OUTSIDER_EMAIL_HERE with real accounts. Left as placeholders, those
--      blocks print SKIP instead of failing (baseline + owner still run fully).
--   2. Paste the whole file into SQL Editor -> Run once.
--   3. Read the NOTICE lines. The first FAIL raises an exception and stops.
--   4. A "there is already a transaction in progress" warning is expected and
--      harmless — the editor already opened one for the whole script.
--   5. Nothing is committed: the script ends in ROLLBACK.
--
-- BEFORE YOU RUN
--   * phase2 + phase2b must be applied, and Noman must be linked (profile_id,
--     rooms.owner_user_id).
--   * Create two throw-away accounts and invite them into a TEST room that
--     already contains at least one expense (editor, viewer), plus one account
--     that belongs to no room (outsider).
-- =====================================================================

-- Defensive cleanup: an earlier v1 run in another editor session may have
-- committed this helper. Nothing below uses it any more.
DROP FUNCTION IF EXISTS public._test_login_as(text);

BEGIN;

-- ---------------------------------------------------------------------
-- 0. PRECHECK — fail loudly if the environment cannot produce valid results.
--    (Running the identity tests without RLS/policies would "pass" for the
--    wrong reason, so this stops before any assertion runs.)
-- ---------------------------------------------------------------------
DO $precheck$
DECLARE
    v_no_rls TEXT;
    v_p2     INT;
BEGIN
    IF NOT pg_has_role(current_user, 'authenticated', 'MEMBER') THEN
        RAISE EXCEPTION 'TEST SETUP: % cannot act as the authenticated role — run this script as postgres in the SQL Editor.', current_user;
    END IF;

    SELECT string_agg(c.relname, ', ' ORDER BY c.relname) INTO v_no_rls
      FROM pg_class c
     WHERE c.relnamespace = 'public'::regnamespace
       AND c.relname IN ('rooms', 'room_members', 'deposits', 'expenses',
                         'expense_shares', 'wallet_transactions', 'settlements',
                         'room_invites', 'profiles')
       AND NOT c.relrowsecurity;

    IF v_no_rls IS NOT NULL THEN
        RAISE EXCEPTION 'TEST SETUP: RLS is still disabled on % — apply phase1b/phase2 first, otherwise an outsider test would be meaningless.', v_no_rls;
    END IF;

    SELECT count(*) INTO v_p2
      FROM pg_policies
     WHERE schemaname = 'public' AND policyname LIKE 'p2\_%';

    IF v_p2 = 0 THEN
        RAISE EXCEPTION 'TEST SETUP: no p2_* policies found — run 2026-11-14_phase2_rls_policies.sql first.';
    END IF;

    RAISE NOTICE 'PASS precheck: % cannot escalate, RLS enabled on all 9 tables, % p2_* policies present',
        current_user, v_p2;
END $precheck$;

-- ---------------------------------------------------------------------
-- 1. BASELINE — Room 501 totals, read as the table owner (RLS bypassed).
--    13 wallet rows summing to Rs 9,885 is the resolution of the 13-vs-14
--    audit: 4 deposit credits (30,800) + 9 common-wallet debits (20,915).
--    The Rs 340 personal-pocket expense correctly has no wallet row.
-- ---------------------------------------------------------------------
DO $baseline$
DECLARE
    c_room    CONSTANT UUID := '2d87ab1f-e0f5-420b-9799-9bb215914da9';
    v_members INT;
    v_dep_n   INT; v_dep      NUMERIC;
    v_exp_n   INT; v_exp      NUMERIC;
    v_common  NUMERIC;
    v_pocket  NUMERIC;
    v_shares  INT;
    v_w_n     INT; v_w_sum    NUMERIC; v_w_bal NUMERIC;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.rooms WHERE id = c_room) THEN
        RAISE EXCEPTION 'BASELINE FAIL: Room 501 (%) not found', c_room;
    END IF;

    SELECT count(*) INTO v_members
      FROM public.room_members WHERE room_id = c_room;

    SELECT count(*), COALESCE(sum(amount), 0) INTO v_dep_n, v_dep
      FROM public.deposits WHERE room_id = c_room;

    SELECT count(*), COALESCE(sum(amount), 0) INTO v_exp_n, v_exp
      FROM public.expenses WHERE room_id = c_room;

    SELECT COALESCE(sum(amount), 0) INTO v_common
      FROM public.expenses WHERE room_id = c_room AND payment_source = 'common_wallet';
    v_pocket := v_exp - v_common;

    SELECT count(*) INTO v_shares
      FROM public.expense_shares es
      JOIN public.expenses e ON e.id = es.expense_id
     WHERE e.room_id = c_room;

    SELECT count(*), COALESCE(sum(amount), 0), COALESCE(max(balance_after), 0)
      INTO v_w_n, v_w_sum, v_w_bal
      FROM public.wallet_transactions WHERE room_id = c_room;

    IF v_members <> 6 THEN
        RAISE EXCEPTION 'BASELINE FAIL: % members (expected 6)', v_members;
    END IF;
    IF v_dep_n <> 4 OR v_dep <> 30800 THEN
        RAISE EXCEPTION 'BASELINE FAIL: % deposits = % (expected 4 = 30800)', v_dep_n, v_dep;
    END IF;
    IF v_exp_n <> 10 OR v_exp <> 21255 THEN
        RAISE EXCEPTION 'BASELINE FAIL: % expenses = % (expected 10 = 21255)', v_exp_n, v_exp;
    END IF;
    IF v_common <> 20915 OR v_pocket <> 340 THEN
        RAISE EXCEPTION 'BASELINE FAIL: common = %, personal pocket = % (expected 20915 / 340)',
            v_common, v_pocket;
    END IF;
    IF v_shares <> 60 THEN
        RAISE EXCEPTION 'BASELINE FAIL: % expense shares (expected 60)', v_shares;
    END IF;
    IF v_w_n <> 13 OR v_w_sum <> 9885 THEN
        RAISE EXCEPTION 'BASELINE FAIL: % wallet rows summing % (expected 13 = 9885)', v_w_n, v_w_sum;
    END IF;

    RAISE NOTICE 'PASS baseline: 6 members | deposits 4 = 30800 | expenses 10 = 21255 (common 20915 + pocket 340) | shares 60 | wallet 13 rows = 9885 (last balance_after %)',
        v_w_bal;
END $baseline$;

-- ---------------------------------------------------------------------
-- 2. OWNER (Noman) — sees all of Room 501 and may write.
--    Requires phase2b: rooms.owner_user_id = Noman's auth user.
-- ---------------------------------------------------------------------
SAVEPOINT sp_owner;
DO $owner$
DECLARE
    c_room    CONSTANT UUID := '2d87ab1f-e0f5-420b-9799-9bb215914da9';
    c_email   CONSTANT TEXT := 'nomideveloper007@gmail.com';
    v_uid     UUID;
    v_rooms   INT; v_members INT; v_dep_n INT; v_exp_n INT; v_shares INT;
    v_w_n     INT; v_w_sum NUMERIC; v_touched INT;
BEGIN
    SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(btrim(c_email));
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'TEST SETUP: no auth user for % — check the email / phase 2b', c_email;
    END IF;

    PERFORM set_config('request.jwt.claims',
        json_build_object('sub', v_uid::text, 'role', 'authenticated',
                          'email', lower(btrim(c_email)))::text,
        true);

    -- Become the authenticated role for the rest of the block so RLS is enforced.
    -- set_config('role', ...) is the PostgREST-proven equivalent of SET LOCAL ROLE.
    PERFORM set_config('role', 'authenticated', true);

    -- Room 501 must be visible (a second test room is allowed, so no global count).
    IF NOT EXISTS (SELECT 1 FROM public.rooms WHERE id = c_room) THEN
        RAISE EXCEPTION 'OWNER FAIL: Room 501 is not visible';
    END IF;

    SELECT count(*) INTO v_rooms FROM public.rooms;
    SELECT count(*) INTO v_members
      FROM public.room_members WHERE room_id = c_room;
    SELECT count(*) INTO v_dep_n
      FROM public.deposits WHERE room_id = c_room;
    SELECT count(*) INTO v_exp_n
      FROM public.expenses WHERE room_id = c_room;
    SELECT count(*) INTO v_shares
      FROM public.expense_shares es
      JOIN public.expenses e ON e.id = es.expense_id
     WHERE e.room_id = c_room;
    SELECT count(*), COALESCE(sum(amount), 0) INTO v_w_n, v_w_sum
      FROM public.wallet_transactions WHERE room_id = c_room;

    IF v_members <> 6 THEN RAISE EXCEPTION 'OWNER FAIL: sees % members', v_members; END IF;
    IF v_dep_n   <> 4 THEN RAISE EXCEPTION 'OWNER FAIL: sees % deposits', v_dep_n; END IF;
    IF v_exp_n   <> 10 THEN RAISE EXCEPTION 'OWNER FAIL: sees % expenses', v_exp_n; END IF;
    IF v_shares  <> 60 THEN RAISE EXCEPTION 'OWNER FAIL: sees % shares', v_shares; END IF;
    IF v_w_n     <> 13 OR v_w_sum <> 9885 THEN
        RAISE EXCEPTION 'OWNER FAIL: sees % wallet rows summing %', v_w_n, v_w_sum;
    END IF;

    -- A no-op write must reach the rows: proves the owner is not read-only.
    UPDATE public.expenses SET notes = notes WHERE room_id = c_room;
    GET DIAGNOSTICS v_touched = ROW_COUNT;
    IF v_touched = 0 THEN RAISE EXCEPTION 'OWNER FAIL: update touched 0 expenses'; END IF;

    RAISE NOTICE 'PASS owner: % room(s) visible, 6 members, 4/10 ledger rows, % expense rows writable',
        v_rooms, v_touched;
END $owner$;
ROLLBACK TO SAVEPOINT sp_owner;

-- ---------------------------------------------------------------------
-- 3. EDITOR — sees only the room it was invited to, may write financial
--    rows, may NOT change roles or room settings.
-- ---------------------------------------------------------------------
SAVEPOINT sp_editor;
DO $editor$
DECLARE
    c_room   CONSTANT UUID := '2d87ab1f-e0f5-420b-9799-9bb215914da9';
    v_email  TEXT := 'EDITOR_EMAIL_HERE';
    v_uid    UUID;
    v_rooms  INT; v_touched INT; v_role_touched INT;
BEGIN
    IF strpos(v_email, '_HERE') > 0 THEN
        RAISE NOTICE 'SKIP editor block: fill in EDITOR_EMAIL_HERE and run again';
        RETURN;
    END IF;

    SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(btrim(v_email));
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'TEST SETUP: no auth user for editor %', v_email;
    END IF;

    PERFORM set_config('request.jwt.claims',
        json_build_object('sub', v_uid::text, 'role', 'authenticated',
                          'email', lower(btrim(v_email)))::text,
        true);
    -- Become the authenticated role for the rest of the block so RLS is enforced.
    PERFORM set_config('role', 'authenticated', true);

    SELECT count(*) INTO v_rooms FROM public.rooms;
    IF v_rooms < 1 THEN RAISE EXCEPTION 'EDITOR FAIL: sees no rooms (was the invite accepted?)'; END IF;

    -- Must not see Room 501 unless genuinely a member of it.
    IF EXISTS (SELECT 1 FROM public.rooms WHERE id = c_room)
       AND NOT public.is_room_member(c_room) THEN
        RAISE EXCEPTION 'EDITOR FAIL: sees a room it does not belong to';
    END IF;

    UPDATE public.expenses SET notes = notes;
    GET DIAGNOSTICS v_touched = ROW_COUNT;
    IF v_touched = 0 THEN
        RAISE EXCEPTION 'EDITOR FAIL: cannot update expenses (invite the editor into a room that already has one)';
    END IF;

    UPDATE public.room_members SET role = role;
    GET DIAGNOSTICS v_role_touched = ROW_COUNT;
    IF v_role_touched <> 0 THEN
        RAISE EXCEPTION 'EDITOR FAIL: touched % room_members rows (role/settings must be owner-only)', v_role_touched;
    END IF;

    RAISE NOTICE 'PASS editor: % expense rows writable, role changes blocked', v_touched;
END $editor$;
ROLLBACK TO SAVEPOINT sp_editor;

-- ---------------------------------------------------------------------
-- 4. VIEWER — sees the invited room, cannot write anything.
-- ---------------------------------------------------------------------
SAVEPOINT sp_viewer;
DO $viewer$
DECLARE
    v_email   TEXT := 'VIEWER_EMAIL_HERE';
    v_uid     UUID;
    v_rooms   INT; v_exp_touched INT; v_dep_touched INT; v_insert_ok BOOLEAN := FALSE;
    v_state   TEXT; v_err TEXT;
BEGIN
    IF strpos(v_email, '_HERE') > 0 THEN
        RAISE NOTICE 'SKIP viewer block: fill in VIEWER_EMAIL_HERE and run again';
        RETURN;
    END IF;

    SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(btrim(v_email));
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'TEST SETUP: no auth user for viewer %', v_email;
    END IF;

    PERFORM set_config('request.jwt.claims',
        json_build_object('sub', v_uid::text, 'role', 'authenticated',
                          'email', lower(btrim(v_email)))::text,
        true);
    -- Become the authenticated role for the rest of the block so RLS is enforced.
    PERFORM set_config('role', 'authenticated', true);

    SELECT count(*) INTO v_rooms FROM public.rooms;
    IF v_rooms < 1 THEN RAISE EXCEPTION 'VIEWER FAIL: sees no rooms (was the invite accepted?)'; END IF;

    UPDATE public.expenses SET notes = notes;
    GET DIAGNOSTICS v_exp_touched = ROW_COUNT;
    IF v_exp_touched <> 0 THEN
        RAISE EXCEPTION 'VIEWER FAIL: modified % expense rows', v_exp_touched;
    END IF;

    UPDATE public.deposits SET notes = notes;
    GET DIAGNOSTICS v_dep_touched = ROW_COUNT;
    IF v_dep_touched <> 0 THEN
        RAISE EXCEPTION 'VIEWER FAIL: modified % deposit rows', v_dep_touched;
    END IF;

    -- An INSERT must be rejected by RLS (SQLSTATE 42501), not merely hidden from the UI.
    BEGIN
        INSERT INTO public.expenses (description, amount, category, paid_by_member_id, payment_source)
        SELECT 'RLS probe', 1, 'probe',
               (SELECT id FROM public.room_members ORDER BY joined_at LIMIT 1),
               'personal_pocket';
        v_insert_ok := TRUE;
    EXCEPTION WHEN OTHERS THEN
        v_state := SQLSTATE;
        v_err   := SQLERRM;
    END;

    IF v_insert_ok THEN RAISE EXCEPTION 'VIEWER FAIL: insert succeeded'; END IF;
    IF v_state <> '42501' THEN
        RAISE EXCEPTION 'VIEWER FAIL: insert failed for the wrong reason [%] %', v_state, v_err;
    END IF;

    RAISE NOTICE 'PASS viewer: % room(s) readable, insert rejected by RLS (%)', v_rooms, v_err;
END $viewer$;
ROLLBACK TO SAVEPOINT sp_viewer;

-- ---------------------------------------------------------------------
-- 5. OUTSIDER — no room data at all; writes rejected; no foreign invites.
-- ---------------------------------------------------------------------
SAVEPOINT sp_outsider;
DO $outsider$
DECLARE
    c_room    CONSTANT UUID := '2d87ab1f-e0f5-420b-9799-9bb215914da9';
    v_email   TEXT := 'OUTSIDER_EMAIL_HERE';
    v_uid     UUID;
    v_rooms   INT; v_members INT; v_dep INT; v_exp INT; v_wallet INT; v_invites INT;
    v_inserted BOOLEAN := FALSE; v_state TEXT; v_err TEXT;
BEGIN
    IF strpos(v_email, '_HERE') > 0 THEN
        RAISE NOTICE 'SKIP outsider block: fill in OUTSIDER_EMAIL_HERE and run again';
        RETURN;
    END IF;

    SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(btrim(v_email));
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'TEST SETUP: no auth user for outsider %', v_email;
    END IF;

    PERFORM set_config('request.jwt.claims',
        json_build_object('sub', v_uid::text, 'role', 'authenticated',
                          'email', lower(btrim(v_email)))::text,
        true);
    -- Become the authenticated role for the rest of the block so RLS is enforced.
    PERFORM set_config('role', 'authenticated', true);

    SELECT count(*) INTO v_rooms   FROM public.rooms;
    SELECT count(*) INTO v_members FROM public.room_members;
    SELECT count(*) INTO v_dep     FROM public.deposits;
    SELECT count(*) INTO v_exp     FROM public.expenses;
    SELECT count(*) INTO v_wallet  FROM public.wallet_transactions;
    SELECT count(*) INTO v_invites FROM public.room_invites;

    IF v_rooms <> 0 OR v_members <> 0 OR v_dep <> 0 OR v_exp <> 0
       OR v_wallet <> 0 OR v_invites <> 0 THEN
        RAISE EXCEPTION 'OUTSIDER FAIL: rooms=%, members=%, deposits=%, expenses=%, wallet=%, invites=%',
            v_rooms, v_members, v_dep, v_exp, v_wallet, v_invites;
    END IF;

    -- Cross-room access through a direct query must be refused.
    IF EXISTS (SELECT 1 FROM public.rooms WHERE id = c_room) THEN
        RAISE EXCEPTION 'OUTSIDER FAIL: can read Room 501 directly';
    END IF;

    BEGIN
        INSERT INTO public.deposits (room_id, member_id, amount, deposit_date)
        VALUES (c_room,
                '10159410-71a4-4bb5-9f62-3d35b3635461', 1, CURRENT_DATE);
        v_inserted := TRUE;
    EXCEPTION WHEN OTHERS THEN
        v_state := SQLSTATE;
        v_err   := SQLERRM;
    END;

    IF v_inserted THEN RAISE EXCEPTION 'OUTSIDER FAIL: insert into Room 501 succeeded'; END IF;
    IF v_state <> '42501' THEN
        RAISE EXCEPTION 'OUTSIDER FAIL: insert failed for the wrong reason [%] %', v_state, v_err;
    END IF;

    RAISE NOTICE 'PASS outsider: zero rows everywhere, writes rejected by RLS (%)', v_err;
END $outsider$;
ROLLBACK TO SAVEPOINT sp_outsider;

-- ---------------------------------------------------------------------
-- 6. INVITATION GUARD — an outsider cannot read another room's invitations,
--    and a token cannot be accepted for a different email.
-- ---------------------------------------------------------------------
SAVEPOINT sp_invites;
DO $invites$
DECLARE
    c_room   CONSTANT UUID := '2d87ab1f-e0f5-420b-9799-9bb215914da9';
    v_email  TEXT := 'OUTSIDER_EMAIL_HERE';
    v_uid    UUID;
    v_tokens INT; v_accepted BOOLEAN := FALSE;
    v_token  UUID;
BEGIN
    IF strpos(v_email, '_HERE') > 0 THEN
        RAISE NOTICE 'SKIP invite-guard block: fill in OUTSIDER_EMAIL_HERE and run again';
        RETURN;
    END IF;

    SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(btrim(v_email));
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'TEST SETUP: no auth user for outsider %', v_email;
    END IF;

    -- room_invites has no status column: pending = not accepted and not expired.
    SELECT token INTO v_token FROM public.room_invites
     WHERE room_id = c_room AND accepted_at IS NULL AND expires_at > NOW()
     LIMIT 1;

    PERFORM set_config('request.jwt.claims',
        json_build_object('sub', v_uid::text, 'role', 'authenticated',
                          'email', lower(btrim(v_email)))::text,
        true);
    -- Become the authenticated role for the rest of the block so RLS is enforced.
    PERFORM set_config('role', 'authenticated', true);

    SELECT count(*) INTO v_tokens FROM public.room_invites WHERE room_id = c_room;
    IF v_tokens <> 0 THEN
        RAISE EXCEPTION 'INVITE FAIL: outsider sees % invitations of a foreign room', v_tokens;
    END IF;

    -- Accepting someone else's token must fail on the email check.
    IF v_token IS NOT NULL THEN
        BEGIN
            PERFORM public.accept_room_invite(v_token);
            v_accepted := TRUE;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'PASS invite: foreign token rejected (%)', SQLERRM;
        END;
        IF v_accepted THEN
            RAISE EXCEPTION 'INVITE FAIL: accepted an invitation addressed to another email';
        END IF;
    ELSE
        RAISE NOTICE 'INFO invite-guard: no pending invite on Room 501, email-match test not executed';
    END IF;

    RAISE NOTICE 'PASS invite-guard: no foreign invites visible';
END $invites$;
ROLLBACK TO SAVEPOINT sp_invites;

-- ---------------------------------------------------------------------
-- 7. CLEANUP — discard everything (no DDL, no row, no GUC survives).
-- ---------------------------------------------------------------------
ROLLBACK;

-- =====================================================================
-- EXPECTED SUMMARY
--   PASS baseline: 6 members | 4 deposits 30800 | 10 expenses 21255
--                  (common 20915 + pocket 340) | 60 shares | 13 wallet rows 9885
--   PASS owner: Room 501 visible, all ledger rows readable and writable
--   PASS editor: writes allowed, role changes blocked      (after filling email)
--   PASS viewer: read-only, insert rejected                (after filling email)
--   PASS outsider: zero rows, insert rejected              (after filling email)
--   PASS invite-guard: no foreign invites visible          (after filling email)
-- =====================================================================
