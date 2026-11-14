-- =====================================================================
-- ROOMLEDGER — PHASE 2C: RLS LOCKDOWN (REMOVE LEGACY PERMISSIVE POLICIES)
-- Date: 2026-11-14
--
-- RUN THIS ONLY AFTER:
--   1. 2026-11-14_phase2_rls_policies.sql has been executed (p2_* policies exist)
--   2. 2026-11-14_phase2b_link_noman.sql has been executed (Noman is linked)
--   3. supabase/tests/2026-11-14_phase2_rls_test_matrix.sql passed for
--      owner / editor / viewer / outsider
--
-- WHY IT IS SEPARATE
--   Permissive policies combine with OR, so the legacy "Authorized user can ..."
--   policies keep the old (too wide) behaviour alive. They are removed only here,
--   after the new rules are proven — exactly as requested in Step 5.
--
-- AFTERMATH
--   * Any request without a Supabase Auth session (including anonymous reads)
--     receives zero rows from every ledger table.
--   * The legacy client-hash login no longer works: the application must run in
--     VITE_AUTH_MODE=supabase. That is why auth and RLS ship as one release.
--
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

BEGIN;

-- 1. Drop every policy that is not one of the new p2_* policies.
DO $$
DECLARE
    r RECORD;
    v_dropped INT := 0;
BEGIN
    FOR r IN
        SELECT tablename, policyname
          FROM pg_policies
         WHERE schemaname = 'public'
           AND tablename IN (
                'rooms', 'profiles', 'room_members', 'deposits', 'expenses',
                'expense_shares', 'wallet_transactions', 'settlements',
                'room_invites', 'audit_logs'
           )
           AND policyname NOT LIKE 'p2\_%'
    LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
        v_dropped := v_dropped + 1;
    END LOOP;

    RAISE NOTICE 'Dropped % legacy policy(ies).', v_dropped;
END $$;

-- 2. Every ledger table must keep at least one p2_* policy, and RLS must be on.
DO $$
DECLARE
    r RECORD;
    v_count INT;
BEGIN
    FOR r IN
        SELECT t AS tablename
          FROM unnest(ARRAY[
                'rooms', 'profiles', 'room_members', 'deposits', 'expenses',
                'expense_shares', 'wallet_transactions', 'settlements',
                'room_invites', 'audit_logs'
          ]) AS t
    LOOP
        SELECT count(*) INTO v_count
          FROM pg_policies
         WHERE schemaname = 'public'
           AND tablename = r.tablename
           AND policyname LIKE 'p2\_%';

        IF v_count = 0 THEN
            RAISE EXCEPTION 'ABORT: % has no p2_* policy left. Run phase2 (policies) first.', r.tablename;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_class c
              JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public' AND c.relname = r.tablename AND c.relrowsecurity
        ) THEN
            RAISE EXCEPTION 'ABORT: RLS is not enabled on %.', r.tablename;
        END IF;
    END LOOP;
END $$;

-- 3. Anonymous clients get no table privileges at all.
REVOKE ALL ON TABLE
    public.rooms,
    public.profiles,
    public.room_members,
    public.deposits,
    public.expenses,
    public.expense_shares,
    public.wallet_transactions,
    public.settlements,
    public.room_invites,
    public.audit_logs
FROM anon;

-- 4. Signed-in clients keep the privileges RLS then narrows.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.rooms,
    public.profiles,
    public.room_members,
    public.deposits,
    public.expenses,
    public.expense_shares,
    public.wallet_transactions,
    public.settlements,
    public.room_invites
TO authenticated;

GRANT SELECT, INSERT ON TABLE public.audit_logs TO authenticated;

-- 5. The ledger triggers are SECURITY DEFINER and must stay callable by them only.
ALTER FUNCTION public.handle_new_expense_split() SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_new_deposit()       SET search_path = public, pg_temp;

COMMIT;

-- =====================================================================
-- VERIFICATION (read-only)
-- =====================================================================
-- 1. Only p2_* policies remain; expect zero rows from the second query.
--    SELECT tablename, policyname, cmd FROM pg_policies
--     WHERE schemaname='public' AND policyname LIKE 'p2\_%'
--     ORDER BY tablename, policyname;
--    SELECT tablename, policyname FROM pg_policies
--     WHERE schemaname='public' AND policyname NOT LIKE 'p2\_%'
--     ORDER BY tablename, policyname;
--
-- 2. Anonymous access is blocked (run in a separate anon context / REST call):
--    GET /rest/v1/deposits?select=id  ->  [] (or 401)
--
-- 3. Financial baseline unchanged:
--    SELECT (SELECT sum(amount) FROM deposits)  AS deposits,   -- 30800.00
--           (SELECT sum(amount) FROM expenses)  AS expenses,   -- 21255.00
--           (SELECT COALESCE(sum(amount),0) FROM wallet_transactions) AS wallet; -- 9885.00
-- =====================================================================
