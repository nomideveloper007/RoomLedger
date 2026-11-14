-- =====================================================================
-- ROOMLEDGER — ONE-OFF REPAIR: ALIGN MEMBER EMAILS WITH EXISTING ACCOUNTS
-- Date: 2026-11-14
-- Room: 501 Household Register
--
-- WHY
--   These ledger rows were created with addresses that do not match the auth
--   accounts that exist for those roommates, so their logins land on the
--   "ask the owner to add you" screen:
--
--     member email          auth account            action
--     ali@gmail.com     ->  alihassan@room.com      set member email
--     faiz@gmail.com    ->  faiz@room.com           set member email
--     nabeel@gmail.com  ->  nabeel@room.com         set member email
--     aliraza@room.com  ==  aliraza@room.com        already aligned
--     arbab@gmail.com   ==  arbab@gmail.com         already aligned + linked
--
-- WHAT IT CHANGES
--   * room_members.email  (three text values)
--   * profiles rows for CONFIRMED auth accounts that have none yet. The
--     on_auth_user_created trigger only covers users created after
--     phase1b was installed, so the 2026-11-12 accounts have no profile and
--     room_members.profile_id (FK -> profiles.id) cannot point at them.
--   * room_members.profile_id  (NULL -> auth uuid, only where the email now
--     matches a CONFIRMED auth account)
--
-- WHAT IT DOES NOT CHANGE
--   * No row is deleted or inserted. No member id changes.
--   * deposits / expenses / expense_shares / settlements / wallet_transactions
--     are not touched at all: they reference room_members.id, never the email,
--     so every amount, split and balance stays exactly as it is.
--   * rooms.wallet_custodian_id, roles and is_active stay untouched.
--   * Already-linked rows are never rewritten (guarded by profile_id IS NULL).
--   * RLS policies are not touched.
--
-- BEFORE YOU RUN
--   Run section "STEP 0" on its own, save the output, and compare it with the
--   same query after running the block. The numbers must be identical.
--
--   The script is idempotent: a previous partial run (emails already renamed,
--   profile_id still NULL) is finished off correctly, not rejected.
--
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

-- =====================================================================
-- STEP 0 — SNAPSHOT (read-only). Copy this output somewhere first.
-- =====================================================================
SELECT m.id,
       m.name,
       m.email,
       m.role,
       m.is_active,
       m.profile_id,
       (SELECT COALESCE(SUM(d.amount), 0) FROM public.deposits d
         WHERE d.member_id = m.id)                            AS deposit_total,
       (SELECT COUNT(*) FROM public.expenses e
         WHERE e.paid_by_member_id = m.id)                    AS expenses_paid,
       (SELECT COUNT(*) FROM public.expense_shares s
         WHERE s.member_id = m.id)                            AS share_rows
  FROM public.room_members m
 ORDER BY m.name;

-- Totals that must never move:
SELECT (SELECT COUNT(*) FROM public.room_members)            AS members,       -- 6
       (SELECT SUM(amount) FROM public.deposits)             AS deposits,      -- 30800
       (SELECT SUM(amount) FROM public.expenses)             AS expenses,      -- 21255
       (SELECT COUNT(*) FROM public.expense_shares)          AS shares,        -- 60
       (SELECT COUNT(*) FROM public.wallet_transactions)     AS wallet_rows;   -- 13

-- =====================================================================
-- STEP 1 — ALIGN THE THREE EMAIL VALUES (data repair)
-- =====================================================================
BEGIN;

-- Guard: linked rows are never touched, and the mapping must stay limited to the
-- three ali/faiz/nabeel rows. Idempotent — rows that already carry the new
-- address are simply skipped, so re-running is safe.
DO $$
DECLARE
    v_count INT;
BEGIN
    SELECT COUNT(*) INTO v_count
      FROM public.room_members m
     WHERE m.profile_id IS NULL
       AND lower(m.email) IN (
            'ali@gmail.com',    'alihassan@room.com',
            'faiz@gmail.com',   'faiz@room.com',
            'nabeel@gmail.com', 'nabeel@room.com'
       );

    IF v_count > 3 THEN
        RAISE EXCEPTION
            'ABORT: expected at most 3 unlinked rows for ali/faiz/nabeel, found %. Nothing was changed.',
            v_count;
    END IF;

    RAISE NOTICE 'STEP 1: % unlinked row(s) still needing email alignment.', v_count;
END $$;

WITH mapping (old_email, new_email) AS (
    VALUES
        ('ali@gmail.com',    'alihassan@room.com'),
        ('faiz@gmail.com',   'faiz@room.com'),
        ('nabeel@gmail.com', 'nabeel@room.com')
)
UPDATE public.room_members m
   SET email = mp.new_email
  FROM mapping mp
 WHERE m.profile_id IS NULL
   AND (lower(m.email) = mp.old_email OR lower(m.email) = mp.new_email)
   AND lower(m.email) <> mp.new_email
RETURNING m.id, m.name, m.email;

-- =====================================================================
-- STEP 2 — LINK EVERY STILL-UNLINKED ROW TO ITS CONFIRMED AUTH ACCOUNT
--          (same rule the app uses: email match + verified address)
-- =====================================================================
-- 2a) room_members.profile_id references public.profiles, not auth.users, so a
--     profile row must exist first. Mirrors handle_new_auth_user().
INSERT INTO public.profiles (id, email, full_name)
SELECT u.id,
       lower(u.email),
       COALESCE(NULLIF(u.raw_user_meta_data->>'full_name', ''), split_part(lower(u.email), '@', 1))
  FROM auth.users u
 WHERE u.email IS NOT NULL
   AND u.email_confirmed_at IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT DO NOTHING;

-- 2b) Now the FK accepts the link.
UPDATE public.room_members m
   SET profile_id = u.id
  FROM auth.users u
 WHERE m.profile_id IS NULL
   AND lower(m.email) = lower(u.email)
   AND u.email_confirmed_at IS NOT NULL
RETURNING m.name, m.email, m.profile_id;

COMMIT;

-- =====================================================================
-- STEP 3 — VERIFY (read-only, after COMMIT)
-- =====================================================================
-- a) Every member is now linked except deliberately unlinked ones:
SELECT m.name, m.email, m.role, m.is_active,
       (m.profile_id IS NOT NULL) AS linked,
       u.email                    AS linked_account
  FROM public.room_members m
  LEFT JOIN auth.users u ON u.id = m.profile_id
 ORDER BY m.name;
-- Expect: Ali Hassan, Ali Raza, Arbab, Faiz, Nabeel, Noman -> linked = true.

-- b) Same totals as STEP 0 (nothing financial moved):
SELECT (SELECT COUNT(*) FROM public.room_members)            AS members,       -- 6
       (SELECT SUM(amount) FROM public.deposits)             AS deposits,      -- 30800
       (SELECT SUM(amount) FROM public.expenses)             AS expenses,      -- 21255
       (SELECT COUNT(*) FROM public.expense_shares)          AS shares,        -- 60
       (SELECT COUNT(*) FROM public.wallet_transactions)     AS wallet_rows;   -- 13

-- =====================================================================
-- OPTIONAL — the duplicate, never-confirmed account aliraza@gmail.com
--   Leave it as is, or remove it from Dashboard -> Authentication -> Users.
--   It owns no member row, so deleting it deletes no ledger data. Do NOT
--   delete aliraza@room.com — that one is linked to the Ali Raza member row.
-- =====================================================================
