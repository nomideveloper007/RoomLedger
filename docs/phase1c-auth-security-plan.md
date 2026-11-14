# Phase 1C — Authentication Security Preparation (documentation only)

Status: **planning document**. No authentication code was changed in Phase 1.
The current login keeps working exactly as before until the replacement is implemented and tested.

---

## 1. Temporary auth mechanisms that must be removed

| # | Mechanism | Where it lives | Risk | Replacement |
|---|-----------|----------------|------|-------------|
| 1 | Hardcoded owner credentials (`nomideveloper007@gmail.com` / `noman123`) | `src/lib/supabase.ts` — `DEFAULT_SUPABASE_*`, `ensureSupabaseSession()` | The email + password ship inside the public JS bundle, so anyone can become the owner server-side. All RLS policies trust that session. | Only the publishable/anon key stays in the client. Sign-in is `supabase.auth.signInWithPassword()` with the user's own credentials. |
| 2 | Silent owner login | `ensureSupabaseSession()` is called before every sync | Every device acts as the owner: full read/write on all ledger tables, and "who did it" is always the same account. | Sync runs only inside a real user session. No session → no network access, `LoginView` is shown. |
| 3 | Owner password backdoor | `src/lib/auth.ts` — `DEFAULT_AUTHORIZED_EMAIL`, `DEFAULT_AUTHORIZED_HASH` | A fixed hash is accepted for the owner row regardless of the stored password, so the owner password cannot be trusted. | Remove the constants; the password lives only in `auth.users` (bcrypt). Rotate the owner password after cutover. |
| 4 | Default `<name>123` password | `src/lib/auth.ts` — `login()` fallback when `hasStoredPassword` is false | Every member has a guessable password; anyone can log in as any roommate. | No implicit passwords. Members get access only through an invitation that sets their own password. |
| 5 | Fake localStorage authentication | `src/lib/auth.ts` (`saveSession`/`getSession`) + `RoomContext.isAuthenticated` | A plain JSON object in `localStorage` is the only proof of identity — editable from DevTools, no signature, no expiry. | Supabase session (JWT + refresh token in Supabase storage). Identity is derived from `supabase.auth.getUser()`, never from a hand-written object. Legacy keys are cleared on first load. |
| 6 | Local room-member password auth | `src/lib/auth.ts` — SHA-256 hash stored as `avatar_url = 'pwd:<hash>'`, `saveMemberCredentials()` | Unsalted SHA-256, readable by every client, and writable via `ilike('email', …)` without a room filter, so one room can overwrite another room's password. | Passwords are owned by Supabase Auth (bcrypt/scrypt, never readable by clients). `room_members` stores only membership + role. |
| 7 | Room membership not tied to an auth user | `room_members.profile_id` is `NULL` for all 6 members | The database cannot tell which authenticated user may see which room; RLS can only check "is signed in", not "belongs here". | `room_members.profile_id → profiles.id → auth.users.id` plus `rooms.owner_user_id`, used by the Phase 2 RLS helpers. |

Supporting details verified during the audit:

- `profiles` table exists, RLS is enabled and it has **zero** policies, so it is currently unusable as an identity table.
- Every RLS policy on the ledger tables is `TO authenticated USING (auth.uid() IS NOT NULL)` — no room scoping.
- Anonymous reads return rows for `rooms`, `room_members`, `deposits`, `expenses`, `expense_shares`, `settlements`, but **not** for `wallet_transactions` (0 of 13 rows visible), so the live policies are already inconsistent between tables.

---

## 2. Removal order (each step reversible)

1. **Add the new path next to the old one.** Introduce `VITE_AUTH_MODE=legacy|supabase`. In `supabase` mode: real `signInWithPassword` / `signUp`, identity from `getUser()`, sync disabled when signed out. Legacy mode stays byte-for-byte as today.
2. **Sign-up + email confirmation.** Enable public signup in the Supabase dashboard only when step 1 is deployed and verified.
3. **Link existing members.** After Noman registers with his own password, set `rooms.owner_user_id` and `room_members.profile_id` for his row (one `UPDATE`, no data rewrite). The other 5 roommates stay ledger-only members per the approved decision.
4. **Invitations** (later phase): `room_invites` → accept → link `profile_id`, then delete the invitation.
5. **Cutover:** `VITE_AUTH_MODE=supabase` as the only mode. Remove `ensureSupabaseSession()`, the hardcoded email/password constants and the `pwd:` hash flow in one release.
6. **Cleanup:** rotate the owner password (it has been public since day one), remove stale `pwd:` values from `avatar_url`, clear legacy `simple_register_*` session/cache keys.

Legacy auth is **not** removed before step 5 passes the gates in section 4.

---

## 3. Code-level checklist (Phase 2 work, listed here for approval)

- `src/lib/supabase.ts` — delete `DEFAULT_SUPABASE_EMAIL` / `DEFAULT_SUPABASE_PASSWORD`-style credentials and `ensureSupabaseSession()`; export a client with `persistSession: true` and no credentials.
- `src/lib/auth.ts` — delete `DEFAULT_AUTHORIZED_*`, the `<name>123` fallback, the `pwd:` hash helpers and `saveMemberCredentials()`; `login()` becomes a thin wrapper around `supabase.auth.signInWithPassword`, `logout()` around `signOut()`.
- `src/context/RoomContext.tsx` — replace `activeUserId` from localStorage with the authenticated profile id; add a `loading` state fed by `supabase.auth.onAuthStateChange`; gate all sync calls on a session.
- `src/components/auth/LoginView.tsx` — remove the prefilled owner email and the "registration permanently disabled" copy; add sign-up (open + email confirmation) and an "accept invitation" entry point.
- `src/lib/storage.ts` — sync functions must handle "signed out" and "not a member of this room"; cache keys become per-room (`simple_register_<roomId>_*`) instead of one global namespace.
- `src/components/settings/SettingsView.tsx` — member password UI is replaced by "invite by email"; no password is ever generated client-side.
- `scripts/*` — no script may hardcode credentials; use environment variables (the new `scripts/backup-export.ts` already follows this rule).

---

## 4. Gates before legacy auth is deleted

1. Owner can register/sign in with a real password that exists only in `auth.users`.
2. `rooms.owner_user_id` and the owner's `room_members.profile_id` are set; Room 501 loads with the same 6 members, 4 deposits, 10 expenses, 60 shares and the same Common Wallet balance.
3. New user can create an independent room and sees zero rows from Room 501.
4. Non-member signed-in user cannot read or write Room 501 (verified through the REST API, not only the UI).
5. `supabase.auth.signOut()` clears the session and the app returns to `LoginView`.
6. No credential string remains in the bundle (`grep` on `dist/` for the owner email and password must return nothing).

---

## 5. Secrets hygiene

- No password, service-role key or DB password in frontend code; only the publishable key is allowed in the bundle.
- The owner password currently in the bundle must be treated as **compromised** and rotated during Phase 2.
- Backup exports (`backups/`) contain household financial data and are now git-ignored; keep them out of GitHub and out of chat.
