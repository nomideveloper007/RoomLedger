import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Room,
  RoomMember,
  Deposit,
  Expense,
  Settlement,
  MonthlyRegisterSummary,
  RoomSummary,
  RoomInvite,
  UserRole,
} from '../types';
import {
  RegisterStorage,
  subscribeToRegisterRealtime,
  getRegisterSyncStatus,
  RegisterSyncStatus,
  setActiveRoom,
  getActiveRoomId,
  BLANK_ROOM,
} from '../lib/storage';
import { AuthService, AuthUser } from '../lib/auth';
import { AUTH_MODE, SupabaseAuthService, isPasswordRecoveryLink } from '../lib/auth-supabase';
import { RoomService } from '../lib/rooms';

const ACTIVE_ROOM_PREFERENCE = 'roomledger_active_room';

interface RoomContextType {
  // Authentication (mode-aware)
  authMode: 'legacy' | 'supabase';
  authLoading: boolean;
  authAccount: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ success: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  /** True while the user is on the "set a new password" screen opened from a recovery link. */
  passwordRecovery: boolean;
  completePasswordRecovery: (password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;

  // Rooms
  rooms: RoomSummary[];
  activeRoomId: string | null;
  workspaceLoading: boolean;
  switchRoom: (roomId: string) => Promise<void>;
  createRoom: (input: {
    name: string;
    monthlyContributionTarget?: number;
    monthStartDay?: number;
  }) => Promise<{ success: boolean; error?: string; roomId?: string }>;
  refreshRooms: () => Promise<void>;

  // Invitations (active room, owner only)
  invites: RoomInvite[];
  inviteMember: (
    email: string,
    role: UserRole
  ) => Promise<{ success: boolean; error?: string; token?: string }>;
  revokeInvitation: (inviteId: string) => Promise<{ success: boolean; error?: string }>;
  acceptInvitation: (token: string) => Promise<{ success: boolean; error?: string; roomId?: string }>;

  // Navigation: Maximum 2 pages
  activePage: 'register' | 'settings';
  setActivePage: (page: 'register' | 'settings') => void;

  // Month management
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  goToPreviousMonth: () => void;
  goToNextMonth: () => void;
  goToCurrentMonth: () => void;
  autoMonthInfo: {
    month: string;
    isLastDay: boolean;
    isAutoStarted: boolean;
    currentCalendarMonth: string;
    nextMonth: string;
    lastDateOfMonth: number;
    todayDate: number;
    isSimulated: boolean;
  };
  setSimulatedDate: (dateStr: string | null) => void;

  // Room & Members
  room: Room;
  members: RoomMember[];
  activeUser: RoomMember;
  activeUserId: string;
  setActiveUserId: (id: string) => void;

  // Role permissions (mirrored by RLS in PostgreSQL)
  canEdit: boolean;
  isOwner: boolean;

  // Monthly Records
  monthExpenses: Expense[];
  monthDeposits: Deposit[];
  monthSettlements: Settlement[];
  monthSummary: MonthlyRegisterSummary;

  // Actions
  syncStatus: RegisterSyncStatus;
  syncNow: () => Promise<void>;

  addExpense: (data: {
    description: string;
    amount: number;
    expenseDate: string;
    paidByMemberId: string;
    paymentSource: 'common_fund' | 'personal_pocket';
    notes?: string;
    participantMemberIds?: string[];
  }) => void;
  updateExpense: (id: string, updates: Partial<Expense> & { participantMemberIds?: string[] }) => void;
  deleteExpense: (id: string) => void;

  addDeposit: (data: {
    memberId: string;
    amount: number;
    depositDate: string;
    notes?: string;
  }) => void;
  deleteDeposit: (id: string) => void;

  addSettlement: (data: {
    payerMemberId: string;
    payeeMemberId: string;
    amount: number;
    settlementDate: string;
    notes?: string;
  }) => void;
  deleteSettlement: (id: string) => void;

  updateMemberNames: (names: string[]) => void;
  updateMemberRole: (memberId: string, role: UserRole) => void;
  addMember: (
    name: string,
    role?: UserRole,
    email?: string,
    password?: string
  ) => Promise<{ success: boolean; member?: RoomMember; error?: string }>;
  removeMember: (
    memberId: string
  ) => Promise<{ success: boolean; deleted: boolean; deactivated: boolean; error?: string }>;
  updateRoom: (updates: Partial<Room>) => void;
  resetAll: () => void;
}

const RoomContext = createContext<RoomContextType | undefined>(undefined);

export const RoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authAccount, setAuthAccount] = useState<AuthUser | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState<boolean>(false);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [activeRoomId, setActiveRoomIdState] = useState<string | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);

  const [invites, setInvites] = useState<RoomInvite[]>([]);
  const [activePage, setActivePage] = useState<'register' | 'settings'>('register');
  const [selectedMonth, setSelectedMonthState] = useState<string>('');

  const [room, setRoom] = useState<Room>(BLANK_ROOM);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [activeUserId, setActiveUserIdState] = useState<string>('');

  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
  const [allDeposits, setAllDeposits] = useState<Deposit[]>([]);
  const [allSettlements, setAllSettlements] = useState<Settlement[]>([]);

  const [autoMonthInfo, setAutoMonthInfo] = useState(() => RegisterStorage.getEffectiveAutoMonth());
  const [syncStatus, setSyncStatus] = useState<RegisterSyncStatus>(() => getRegisterSyncStatus());
  const [monthSummary, setMonthSummary] = useState<MonthlyRegisterSummary>(() =>
    RegisterStorage.calculateMonthlySummary(RegisterStorage.getEffectiveAutoMonth().month)
  );

  const isAuthenticated = Boolean(authAccount);

  const refresh = useCallback(() => {
    const r = RegisterStorage.getRoom();
    const m = RegisterStorage.getMembers();
    const u = RegisterStorage.getActiveUserId();
    const autoInfo = RegisterStorage.getEffectiveAutoMonth();
    const curMonth = RegisterStorage.getSelectedMonth();

    setRoom(r);
    setMembers(m);
    setActiveUserIdState(u);
    setAutoMonthInfo(autoInfo);
    setSelectedMonthState(curMonth);
    setAllExpenses(RegisterStorage.getExpenses());
    setAllDeposits(RegisterStorage.getDeposits());
    setAllSettlements(RegisterStorage.getSettlements());
    setMonthSummary(RegisterStorage.calculateMonthlySummary(curMonth));
    setSyncStatus(getRegisterSyncStatus());
  }, []);

  const loadInvites = useCallback(async (roomId: string | null, role: UserRole | undefined) => {
    if (!roomId || role !== 'owner') {
      setInvites([]);
      return;
    }
    setInvites(await RoomService.listInvites(roomId));
  }, []);

  const activateRoom = useCallback(
    async (roomId: string | null, role?: UserRole, sync = true) => {
      setActiveRoom(roomId);
      setActiveRoomIdState(roomId);

      if (!roomId) {
        setRoom(BLANK_ROOM);
        setMembers([]);
        setAllExpenses([]);
        setAllDeposits([]);
        setAllSettlements([]);
        setInvites([]);
        return;
      }

      if (sync) {
        await RegisterStorage.syncWithSupabase();
      }
      refresh();
      // The caller always passes the role from RoomService; no implicit lookup here so this
      // callback stays referentially stable while rooms are being loaded.
      await loadInvites(roomId, role);
    },
    [refresh, loadInvites]
  );

  const loadRooms = useCallback(
    async (user: AuthUser): Promise<RoomSummary[]> => {
      const list = await RoomService.listMyRooms(user.id);
      setRooms(list);
      return list;
    },
    []
  );

  const bootstrap = useCallback(
    async (user: AuthUser) => {
      setAuthAccount(user);
      setWorkspaceLoading(true);
      try {
        let list = await loadRooms(user);

        // A roommate whose ledger row the owner saved with their email still has
        // profile_id = NULL, so the membership query returns nothing. Claim those
        // rows once on the server, then re-read before showing the "no room" screen.
        let claimed: string[] = [];
        if (list.length === 0) {
          claimed = await RoomService.claimMyMemberships();
          if (claimed.length > 0) list = await loadRooms(user);
        }

        const stored =
          typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_ROOM_PREFERENCE) : null;
        // A room joined just now wins over a stale preference (e.g. an empty room
        // the same account created by mistake before it was linked).
        const preferred =
          (claimed.length ? list.find((r) => claimed.includes(r.id)) : undefined) ||
          list.find((r) => r.id === stored) ||
          list[0] ||
          null;

        if (!preferred) {
          await activateRoom(null, undefined, false);
          return;
        }

        localStorage.setItem(ACTIVE_ROOM_PREFERENCE, preferred.id);
        await activateRoom(preferred.id, preferred.role);
        const currentMembers = RegisterStorage.getMembers();
        const own = currentMembers.find((m) => m.profileId === user.id);
        if (own) {
          RegisterStorage.setActiveUserId(own.id);
          setActiveUserIdState(own.id);
        }
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [activateRoom, loadRooms]
  );

  // ---- Authentication bootstrap -------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      if (AUTH_MODE === 'legacy') {
        const legacyUser = AuthService.getCurrentUser();
        if (!cancelled) {
          setAuthAccount(legacyUser);
          setAuthLoading(false);
          if (legacyUser) {
            setActiveRoom(null);
            await RegisterStorage.syncWithSupabase();
            refresh();
          }
        }
        return;
      }

      const user = await SupabaseAuthService.getCurrentUser();
      if (cancelled) return;
      setAuthLoading(false);

      // A recovery link carries a temporary session; show the "set new password" screen
      // instead of dropping the user into the room with an unknown password.
      if (isPasswordRecoveryLink()) {
        setPasswordRecovery(true);
        return;
      }

      if (user) await bootstrap(user);
    };

    void init();

    if (AUTH_MODE !== 'supabase') return () => { cancelled = true; };

    const unsubscribe = SupabaseAuthService.onAuthStateChange((user, event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
        return;
      }
      // The initial session was already restored above; bootstrapping twice would
      // run the room sync twice on every page load.
      if (event === 'INITIAL_SESSION') return;
      if (!user) {
        setAuthAccount(null);
        setRooms([]);
        setInvites([]);
        setActiveRoom(null);
        setActiveRoomIdState(null);
        setRoom(BLANK_ROOM);
        setMembers([]);
        setAllExpenses([]);
        setAllDeposits([]);
        setAllSettlements([]);
        return;
      }
      void bootstrap(user);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [bootstrap, refresh]);

  const login = async (email: string, password: string) => {
    if (AUTH_MODE === 'legacy') {
      const res = await AuthService.login(email, password);
      if (res.success && res.user) {
        setAuthAccount(res.user);
        setActiveRoom(null);
        await RegisterStorage.syncWithSupabase();
        refresh();
        return { success: true };
      }
      return { success: false, error: res.error };
    }

    const res = await SupabaseAuthService.signIn(email, password);
    if (!res.success || !res.user) return { success: false, error: res.error };
    await bootstrap(res.user);
    return { success: true };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (AUTH_MODE === 'legacy') {
      return { success: false, error: 'Sign-up is not available in legacy mode.' };
    }
    const res = await SupabaseAuthService.signUp(email, password, fullName);
    if (res.success && res.user) {
      await bootstrap(res.user);
    }
    return {
      success: res.success,
      error: res.error,
      needsEmailConfirmation: res.needsEmailConfirmation,
    };
  };

  const resetPassword = async (email: string) => {
    if (AUTH_MODE === 'legacy') {
      return { success: false, error: 'Password reset requires the Supabase auth mode.' };
    }
    return SupabaseAuthService.resetPassword(email);
  };

  const completePasswordRecovery = async (password: string) => {
    const res = await SupabaseAuthService.updatePassword(password);
    if (!res.success) return res;
    setPasswordRecovery(false);
    if (typeof window !== 'undefined' && (window.location.hash || window.location.search)) {
      // Drop the recovery token from the address bar so a reload does not reopen this screen.
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    const user = await SupabaseAuthService.getCurrentUser();
    if (user) await bootstrap(user);
    return { success: true };
  };

  const logout = async () => {
    if (AUTH_MODE === 'supabase') {
      await SupabaseAuthService.signOut();
    } else {
      await AuthService.logout();
    }
    setAuthAccount(null);
    setRooms([]);
    setActiveRoomIdState(null);
    setInvites([]);
    setActivePage('register');
  };

  // ---- Rooms --------------------------------------------------------------------------------
  const refreshRooms = useCallback(async () => {
    if (!authAccount || AUTH_MODE !== 'supabase') return;
    await loadRooms(authAccount);
  }, [authAccount, loadRooms]);

  const switchRoom = useCallback(
    async (roomId: string) => {
      const target = rooms.find((r) => r.id === roomId);
      if (!target) return;
      localStorage.setItem(ACTIVE_ROOM_PREFERENCE, roomId);
      setWorkspaceLoading(true);
      try {
        await activateRoom(roomId, target.role);
        const currentMembers = RegisterStorage.getMembers();
        const own = currentMembers.find((m) => m.profileId === authAccount?.id);
        if (own) {
          RegisterStorage.setActiveUserId(own.id);
          setActiveUserIdState(own.id);
        }
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [activateRoom, rooms, authAccount]
  );

  const createRoom = useCallback(
    async (input: { name: string; monthlyContributionTarget?: number; monthStartDay?: number }) => {
      if (AUTH_MODE !== 'supabase') {
        return { success: false, error: 'Creating rooms requires the Supabase auth mode.' };
      }
      const res = await RoomService.createRoom(input);
      if (!res.room) return { success: false, error: res.error };

      const list = await loadRooms(authAccount as AuthUser);
      const created = list.find((r) => r.id === res.room!.id) || res.room;
      localStorage.setItem(ACTIVE_ROOM_PREFERENCE, created.id);
      setWorkspaceLoading(true);
      try {
        await activateRoom(created.id, 'owner');
      } finally {
        setWorkspaceLoading(false);
      }
      return { success: true, roomId: created.id };
    },
    [activateRoom, authAccount, loadRooms]
  );

  // ---- Invitations --------------------------------------------------------------------------
  const inviteMember = useCallback(
    async (email: string, role: UserRole) => {
      if (!activeRoomId) return { success: false, error: 'No room selected.' };
      const res = await RoomService.createInvite(activeRoomId, email, role);
      if (!res.invite) return { success: false, error: res.error };
      setInvites(await RoomService.listInvites(activeRoomId));
      return { success: true, token: res.invite.token };
    },
    [activeRoomId]
  );

  const revokeInvitation = useCallback(
    async (inviteId: string) => {
      const res = await RoomService.revokeInvite(inviteId);
      if (activeRoomId) setInvites(await RoomService.listInvites(activeRoomId));
      return res;
    },
    [activeRoomId]
  );

  const acceptInvitation = useCallback(
    async (token: string) => {
      const res = await RoomService.acceptInvite(token);
      if (!res.roomId) return { success: false, error: res.error };
      if (authAccount) await loadRooms(authAccount);
      localStorage.setItem(ACTIVE_ROOM_PREFERENCE, res.roomId);
      const list = authAccount ? await RoomService.listMyRooms(authAccount.id) : [];
      const joined = list.find((r) => r.id === res.roomId);
      setWorkspaceLoading(true);
      try {
        await activateRoom(res.roomId, joined?.role);
      } finally {
        setWorkspaceLoading(false);
      }
      return { success: true, roomId: res.roomId };
    },
    [activateRoom, authAccount, loadRooms]
  );

  // ---- Sync + realtime ----------------------------------------------------------------------
  const syncNow = useCallback(async () => {
    await RegisterStorage.syncWithSupabase();
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (AUTH_MODE === 'supabase' && getActiveRoomId() === null) return;

    const unsub = subscribeToRegisterRealtime(() => refresh());

    void RegisterStorage.syncWithSupabase();

    const handleFocus = () => {
      void RegisterStorage.syncWithSupabase();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void RegisterStorage.syncWithSupabase();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    const syncTimer = window.setInterval(() => {
      void RegisterStorage.syncWithSupabase();
    }, 15 * 1000);

    return () => {
      unsub();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(syncTimer);
    };
  }, [refresh, activeRoomId]);

  // Check every minute whether the auto month changed (e.g. midnight on the last date)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const latest = RegisterStorage.getEffectiveAutoMonth();
      setAutoMonthInfo((prev) => {
        if (prev.month !== latest.month || prev.todayDate !== latest.todayDate) {
          const cur = RegisterStorage.getSelectedMonth();
          setSelectedMonthState(cur);
          setMonthSummary(RegisterStorage.calculateMonthlySummary(cur));
          return latest;
        }
        return prev;
      });
    }, 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const setSelectedMonth = (month: string) => {
    RegisterStorage.setSelectedMonth(month);
    setSelectedMonthState(month);
    setMonthSummary(RegisterStorage.calculateMonthlySummary(month));
  };

  const setSimulatedDate = (dateStr: string | null) => {
    if (typeof window !== 'undefined') {
      if (dateStr) {
        localStorage.setItem('simple_register_simulated_date', dateStr);
      } else {
        localStorage.removeItem('simple_register_simulated_date');
      }
      const updatedAuto = RegisterStorage.getEffectiveAutoMonth();
      setAutoMonthInfo(updatedAuto);
      setSelectedMonth(updatedAuto.month);
    }
  };

  const goToPreviousMonth = () => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    let year = parseInt(yearStr, 10);
    let month = parseInt(monthStr, 10) - 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    setSelectedMonth(`${year}-${String(month).padStart(2, '0')}`);
  };

  const goToNextMonth = () => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    let year = parseInt(yearStr, 10);
    let month = parseInt(monthStr, 10) + 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    setSelectedMonth(`${year}-${String(month).padStart(2, '0')}`);
  };

  const goToCurrentMonth = () => {
    const updatedAuto = RegisterStorage.getEffectiveAutoMonth();
    setAutoMonthInfo(updatedAuto);
    setSelectedMonth(updatedAuto.month);
  };

  // The signed-in user's own ledger row in the active room (linked through profile_id).
  const matchedMember = authAccount
    ? members.find((m) => m.profileId && m.profileId === authAccount.id) ||
      members.find((m) => (m.email || '').toLowerCase() === (authAccount.email || '').toLowerCase()) ||
      null
    : null;

  const activeUser: RoomMember =
    matchedMember ||
    (authAccount
      ? {
          id: authAccount.id,
          roomId: room.id,
          name: authAccount.name,
          email: authAccount.email,
          role: 'viewer' as UserRole,
          profileId: authAccount.id,
        }
      : members.find((m) => m.id === activeUserId) ||
        members[0] || {
          id: '',
          roomId: room.id,
          name: 'Guest',
          email: '',
          role: 'viewer' as UserRole,
        });

  const canEdit = activeUser.role !== 'viewer';
  const isOwner = activeUser.role === 'owner';

  const setActiveUserId = (id: string) => {
    RegisterStorage.setActiveUserId(id);
    setActiveUserIdState(id);
  };

  const addExpense = (data: {
    description: string;
    amount: number;
    expenseDate: string;
    paidByMemberId: string;
    paymentSource: 'common_fund' | 'personal_pocket';
    notes?: string;
    participantMemberIds?: string[];
  }) => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to add expenses.');
      return;
    }
    const expMonth = RegisterStorage.getRegisterMonthFor(data.expenseDate);
    if (expMonth && expMonth !== selectedMonth) {
      RegisterStorage.setSelectedMonth(expMonth);
      setSelectedMonthState(expMonth);
    }
    RegisterStorage.addExpense({ ...data, createdBy: activeUser.id });
    refresh();
  };

  const updateExpense = (
    id: string,
    updates: Partial<Expense> & { participantMemberIds?: string[] }
  ): void => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to edit records.');
      return;
    }
    RegisterStorage.updateExpense(id, updates);
    refresh();
  };

  const deleteExpense = (id: string) => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to delete records.');
      return;
    }
    RegisterStorage.deleteExpense(id);
    refresh();
  };

  const addDeposit = (data: {
    memberId: string;
    amount: number;
    depositDate: string;
    notes?: string;
  }) => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to add deposits.');
      return;
    }
    const depMonth = RegisterStorage.getRegisterMonthFor(data.depositDate);
    if (depMonth && depMonth !== selectedMonth) {
      RegisterStorage.setSelectedMonth(depMonth);
      setSelectedMonthState(depMonth);
    }
    RegisterStorage.addDeposit({ ...data, createdBy: activeUser.id });
    refresh();
  };

  const deleteDeposit = (id: string) => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to delete records.');
      return;
    }
    RegisterStorage.deleteDeposit(id);
    refresh();
  };

  const addSettlement = (data: {
    payerMemberId: string;
    payeeMemberId: string;
    amount: number;
    settlementDate: string;
    notes?: string;
  }) => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to record settlements.');
      return;
    }
    RegisterStorage.addSettlement({
      ...data,
      month: RegisterStorage.getRegisterMonthFor(data.settlementDate),
      createdBy: activeUser.id,
    });
    refresh();
  };

  const deleteSettlement = (id: string) => {
    if (!canEdit) {
      alert('View-only access: you do not have permission to delete settlements.');
      return;
    }
    RegisterStorage.deleteSettlement(id);
    refresh();
  };

  const updateMemberNames = (names: string[]) => {
    if (!isOwner) {
      alert('Only the Owner can rename members.');
      return;
    }
    RegisterStorage.updateAllMemberNames(names);
    refresh();
  };

  const updateMemberRole = (memberId: string, role: UserRole) => {
    if (!isOwner) {
      alert('Only the Owner can manage user roles.');
      return;
    }
    const target = members.find((m) => m.id === memberId);
    RegisterStorage.updateMember(memberId, { role });
    if (AUTH_MODE === 'legacy' && target?.email) {
      AuthService.updateMemberRole(target.email, role);
    }
    refresh();
  };

  const addMember = async (
    name: string,
    role: UserRole = 'viewer',
    email?: string,
    password?: string
  ): Promise<{ success: boolean; member?: RoomMember; error?: string }> => {
    if (!isOwner) {
      return { success: false, error: 'Only the Owner can add roommates.' };
    }
    if (!name.trim()) {
      return { success: false, error: 'Please enter a roommate name.' };
    }
    const cleanEmail = email && email.trim() ? email.trim().toLowerCase() : '';

    const result = await RegisterStorage.addMember(name.trim(), role, cleanEmail);
    if (!result.member) {
      return { success: false, error: result.error || 'Could not add the roommate.' };
    }

    // Only the legacy flow stores a client-side password hash; the Supabase flow uses invitations.
    if (AUTH_MODE === 'legacy' && password && password.trim()) {
      await AuthService.saveMemberCredentials(
        result.member.id,
        result.member.name,
        result.member.email,
        password.trim(),
        role
      );
    }
    refresh();
    return { success: true, member: result.member };
  };

  const removeMember = async (
    memberId: string
  ): Promise<{ success: boolean; deleted: boolean; deactivated: boolean; error?: string }> => {
    if (!isOwner) {
      return { success: false, deleted: false, deactivated: false, error: 'Only the Owner can remove roommates.' };
    }
    const current = RegisterStorage.getMembers();
    if (current.length <= 1) {
      return {
        success: false,
        deleted: false,
        deactivated: false,
        error: 'At least one roommate must remain in the register.',
      };
    }
    const target = current.find((m) => m.id === memberId);
    if (target?.role === 'owner') {
      return { success: false, deleted: false, deactivated: false, error: 'Cannot remove the Owner account.' };
    }

    if (AUTH_MODE === 'legacy' && target?.email) {
      AuthService.removeMemberCredentials(target.email);
    }

    const result = await RegisterStorage.removeMember(memberId);
    refresh();
    return { ...result, success: !result.error };
  };

  const updateRoom = (updates: Partial<Room>) => {
    if (!isOwner) {
      alert('Only the Owner can change room settings.');
      return;
    }
    RegisterStorage.updateRoom(updates);
    refresh();
  };

  const resetAll = () => {
    RegisterStorage.resetToDefault();
    refresh();
  };

  // Filter records for the selected month and sort chronologically ascending (oldest date first)
  const monthExpenses = allExpenses
    .filter((e) => e.month === selectedMonth)
    .sort(
      (a, b) =>
        (a.expenseDate || '').localeCompare(b.expenseDate || '') ||
        (a.createdAt || '').localeCompare(b.createdAt || '')
    );
  const monthDeposits = allDeposits
    .filter((d) => d.month === selectedMonth)
    .sort(
      (a, b) =>
        (a.depositDate || '').localeCompare(b.depositDate || '') ||
        (a.createdAt || '').localeCompare(b.createdAt || '')
    );
  const monthSettlements = allSettlements
    .filter((s) => s.month === selectedMonth)
    .sort(
      (a, b) =>
        (a.settlementDate || '').localeCompare(b.settlementDate || '') ||
        (a.createdAt || '').localeCompare(b.createdAt || '')
    );

  return (
    <RoomContext.Provider
      value={{
        authMode: AUTH_MODE,
        authLoading,
        authAccount,
        isAuthenticated,
        login,
        signUp,
        resetPassword,
        passwordRecovery,
        completePasswordRecovery,
        logout,
        rooms,
        activeRoomId,
        workspaceLoading,
        switchRoom,
        createRoom,
        refreshRooms,
        invites,
        inviteMember,
        revokeInvitation,
        acceptInvitation,
        activePage,
        setActivePage,
        selectedMonth,
        setSelectedMonth,
        goToPreviousMonth,
        goToNextMonth,
        goToCurrentMonth,
        autoMonthInfo,
        setSimulatedDate,
        room,
        members,
        activeUser,
        activeUserId,
        setActiveUserId,
        canEdit,
        isOwner,
        monthExpenses,
        monthDeposits,
        monthSettlements,
        monthSummary,
        syncStatus,
        syncNow,
        addExpense,
        updateExpense,
        deleteExpense,
        addDeposit,
        deleteDeposit,
        addSettlement,
        deleteSettlement,
        updateMemberNames,
        updateMemberRole,
        addMember,
        removeMember,
        updateRoom,
        resetAll,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
};

export const useRoom = (): RoomContextType => {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error('useRoom must be used within a RoomProvider');
  }
  return context;
};
