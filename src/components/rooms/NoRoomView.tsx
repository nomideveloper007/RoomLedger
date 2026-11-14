import React, { useState } from 'react';
import { useRoom } from '../../context/RoomContext';
import { useServiceWorkerUpdate } from '../../lib/pwa';
import { LogOut, PlusCircle, Ticket, AlertCircle, Wallet, ChevronDown, Info, RefreshCw } from 'lucide-react';

/**
 * Shown to a signed-in user that does not belong to any room yet.
 *
 * The invitation path comes first on purpose: a roommate normally belongs to a
 * room the owner already created, and pressing "Create room" forks the household
 * ledger into a second, empty room. Creating a room is therefore collapsed behind
 * an explicit choice.
 *
 * Note: the room list can be empty for a moment even when the user does belong to a
 * room — the app links their member row by verified email on sign-in (see
 * RoomService.claimMyMemberships).
 */
export const NoRoomView: React.FC = () => {
  const { createRoom, acceptInvitation, logout, authAccount, workspaceLoading } = useRoom();
  const { updateReady, applyUpdate } = useServiceWorkerUpdate();

  const [name, setName] = useState('');
  const [target, setTarget] = useState('15000');
  const [startDay, setStartDay] = useState('1');
  const [token, setToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await createRoom({
        name,
        monthlyContributionTarget: Number(target) || 15000,
        monthStartDay: Math.min(Math.max(Number(startDay) || 1, 1), 31),
      });
      if (!res.success) setError(res.error || 'Could not create the room.');
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await acceptInvitation(token);
      if (!res.success) setError(res.error || 'Could not accept the invitation.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col justify-center items-center px-4 py-10 text-[#172B4D]">
      {/* An installed app can keep an older cached build: let the user reload from here too. */}
      {updateReady && (
        <div className="fixed bottom-[calc(0.75rem_+_var(--safe-bottom))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md bg-[#142B4A] text-white rounded-xl shadow-lg px-3.5 py-3 flex items-center gap-3">
          <RefreshCw className="w-4 h-4 shrink-0 text-[#93C5FD]" />
          <p className="flex-1 text-[11px] leading-snug">
            A newer RoomLedger version is available. Reload before signing in.
          </p>
          <button
            type="button"
            onClick={applyUpdate}
            className="shrink-0 px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold rounded-lg cursor-pointer"
          >
            Reload
          </button>
        </div>
      )}

      <div className="w-full max-w-lg space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#2563EB] text-white shadow-md">
            <Wallet className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">Welcome, {authAccount?.name || 'Roommate'}</h1>
          <p className="text-xs text-[#64748B]">
            You are signed in but not part of a room yet. Join your roommates' register with an
            invitation, or create your own room.
          </p>
          {authAccount?.email && (
            <p className="text-[11px] text-[#94A3B8]">
              Signed in as <strong className="text-[#475569] font-mono">{authAccount.email}</strong>
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]/30 rounded-xl text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}
        {notice && (
          <div className="p-3 bg-[#F0FDF4] border border-[#16A34A]/30 rounded-xl text-xs text-[#15803D]">{notice}</div>
        )}

        {workspaceLoading && (
          <div className="text-center text-xs text-[#2563EB] font-semibold">Loading your room…</div>
        )}

        <form
          onSubmit={handleAccept}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm"
        >
          <h2 className="text-sm font-bold text-[#142B4A] flex items-center gap-2">
            <Ticket className="w-4 h-4 text-[#16A34A]" />
            Join with an invitation
          </h2>
          <p className="text-[11px] text-[#64748B]">
            Room owner Settings → Roommate Members se aap ke email par invitation banaye, phir wahan
            se mila token yahan paste karein.
          </p>
          <input
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste the invitation token shared by the room owner"
            className="w-full px-3 py-2.5 border border-[#CBD5E1] rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 bg-[#16A34A] hover:bg-[#15803D] disabled:bg-[#CBD5E1] text-white text-sm font-semibold rounded-lg"
          >
            {busy ? 'Working…' : 'Accept invitation'}
          </button>
          <p className="text-[11px] text-[#64748B] flex items-start gap-1.5 pt-1">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#2563EB]" />
            <span>
              Owner ne aap ka yehi email member list mein add kiya hua hai? To sirf sign out karke
              dobara sign in karein — account khud us room se link ho jata hai.
            </span>
          </p>
        </form>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="w-full px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F8FAFC] transition-colors"
          >
            <span className="text-xs font-bold text-[#142B4A] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#64748B]" />
              I need a separate, brand-new room
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#94A3B8] transition-transform ${showCreate ? 'rotate-180' : ''}`}
            />
          </button>

          {showCreate && (
            <form onSubmit={handleCreate} className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-4 border-t border-[#E2E8F0] pt-4">
              <p className="text-[11px] text-[#B45309] bg-[#FFFBEB] border border-[#F59E0B]/30 rounded-lg p-2.5">
                Ye sirf tab use karein jab aap ka apna alag register chahiye. Agar aap ke roommates
                pehle se ye app use kar rahe hain to invitation se join karein — warna do alag rooms
                ban jayenge.
              </p>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#142B4A] mb-1">
                  Room name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Flat 302 Register"
                  className="w-full px-3 py-2.5 border border-[#CBD5E1] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#142B4A] mb-1">
                    Monthly target
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#CBD5E1] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#142B4A] mb-1">
                    Month starts on
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={startDay}
                    onChange={(e) => setStartDay(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#CBD5E1] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-[#CBD5E1] text-white text-sm font-semibold rounded-lg"
              >
                {busy ? 'Working…' : 'Create room'}
              </button>
            </form>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          className="mx-auto flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626]"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign out
        </button>
      </div>
    </div>
  );
};
