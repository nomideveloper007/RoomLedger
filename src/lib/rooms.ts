import { getSupabaseClient } from './supabase';
import { RoomInvite, RoomSummary, UserRole } from '../types';

/**
 * Room + invitation API. Every call goes through Supabase Auth and is additionally guarded by
 * Row Level Security in PostgreSQL (see supabase/migrations/2026-11-14_phase2_rls_policies.sql).
 * The client-side checks here only produce friendly error messages — they are not the security boundary.
 */
export class RoomService {
  /**
   * All rooms the signed-in user belongs to.
   *
   * Deliberately two plain reads instead of an embedded `rooms!inner(...)`:
   * `room_members` and `rooms` are connected by TWO foreign keys (room_members.room_id →
   * rooms.id, and rooms.wallet_custodian_id → room_members.id), so PostgREST rejects the
   * embed as ambiguous (PGRST201 "more than one relationship was found") and the whole room
   * list comes back empty. Two explicit queries have no ambiguity at all.
   */
  static async listMyRooms(userId: string): Promise<RoomSummary[]> {
    const supabase = getSupabaseClient();
    if (!supabase || !userId) return [];

    const { data: memberships, error } = await supabase
      .from('room_members')
      .select('role, room_id')
      .eq('profile_id', userId)
      .eq('is_active', true);

    if (error) {
      console.error('[rooms] membership lookup failed:', error.message);
      return [];
    }

    const rows = (memberships || []) as any[];
    const roomIds = Array.from(new Set(rows.map((row) => row.room_id).filter(Boolean)));
    if (roomIds.length === 0) return [];

    const { data: roomRows, error: roomError } = await supabase
      .from('rooms')
      .select('id,name,currency,month_start_day,monthly_contribution_target,wallet_custodian_id')
      .in('id', roomIds);

    if (roomError) {
      console.error('[rooms] room lookup failed:', roomError.message);
      return [];
    }

    const roomsById = new Map<string, any>((roomRows || []).map((room: any) => [room.id, room]));

    const mapped = rows
      .map((row) => {
        const room = roomsById.get(row.room_id);
        if (!room) return null;
        return {
          id: room.id,
          name: room.name,
          role: (row.role === 'admin'
            ? 'owner'
            : row.role === 'member'
            ? 'viewer'
            : row.role) as UserRole,
          currency: room.currency || 'PKR',
          monthStartDay: Number(room.month_start_day) || 1,
          monthlyContributionTarget: Number(room.monthly_contribution_target) || 15000,
          walletCustodianId: room.wallet_custodian_id || null,
        } as RoomSummary;
      })
      .filter(Boolean) as RoomSummary[];

    mapped.sort((a, b) => a.name.localeCompare(b.name));
    return mapped;
  }

  /**
   * Links the signed-in account to rooms the owner already created for its email
   * address (an unlinked member row with the same email, or a pending invitation).
   *
   * Without this a roommate who signs in with the address saved on their member row
   * still gets an empty room list, because that row's profile_id is NULL and
   * listMyRooms() matches on profile_id only. The database refuses to link when the
   * address is unconfirmed or already belongs to another account.
   */
  static async claimMyMemberships(): Promise<string[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase.rpc('claim_my_memberships');
    if (error) {
      // Older deployments may not have the function yet: not fatal.
      console.warn('[rooms] membership claim unavailable:', error.message);
      return [];
    }

    const rows = Array.isArray(data) ? data : [];
    return rows
      .map((row: any) => (typeof row === 'string' ? row : row?.claim_my_memberships))
      .filter(Boolean) as string[];
  }

  /** Creates an independent room and its owner member row (atomic, server-side). */
  static async createRoom(input: {
    name: string;
    currency?: string;
    monthlyContributionTarget?: number;
    monthStartDay?: number;
  }): Promise<{ room?: RoomSummary; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase is not configured.' };

    const name = input.name.trim();
    if (!name) return { error: 'Please enter a room name.' };

    const { data, error } = await supabase.rpc('create_room', {
      p_name: name,
      p_currency: input.currency || 'PKR',
      p_monthly_target: input.monthlyContributionTarget ?? 15000,
      p_month_start_day: Math.min(Math.max(input.monthStartDay ?? 1, 1), 31),
    });

    if (error) return { error: `Could not create the room: ${error.message}` };

    const room = Array.isArray(data) ? data[0] : data;
    if (!room?.id) return { error: 'The room was created but could not be read back.' };

    return {
      room: {
        id: room.id,
        name: room.name,
        role: 'owner',
        currency: room.currency || 'PKR',
        monthStartDay: Number(room.month_start_day) || 1,
        monthlyContributionTarget: Number(room.monthly_contribution_target) || 15000,
        walletCustodianId: room.wallet_custodian_id || null,
      },
    };
  }

  static async listInvites(roomId: string): Promise<RoomInvite[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('room_invites')
      .select('*')
      .eq('room_id', roomId)
      .is('accepted_at', null)
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      roomId: row.room_id,
      email: row.email,
      role: row.role as UserRole,
      token: row.token,
      expiresAt: row.expires_at,
      acceptedAt: row.accepted_at,
      createdAt: row.created_at,
    }));
  }

  /** Owner-only. Creates (or returns the existing pending) invitation for an email. */
  static async createInvite(
    roomId: string,
    email: string,
    role: UserRole
  ): Promise<{ invite?: RoomInvite; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase is not configured.' };

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    if (role === 'owner') {
      return { error: 'A room can only have one owner. Invite as editor or viewer.' };
    }

    const { data, error } = await supabase.rpc('create_room_invite', {
      p_room_id: roomId,
      p_email: cleanEmail,
      p_role: role,
    });

    if (error) return { error: `Could not create the invitation: ${error.message}` };
    const row: any = Array.isArray(data) ? data[0] : data;
    if (!row?.id) return { error: 'The invitation could not be created.' };

    return {
      invite: {
        id: row.id,
        roomId: row.room_id,
        email: row.email,
        role: row.role as UserRole,
        token: row.token,
        expiresAt: row.expires_at,
        acceptedAt: row.accepted_at,
        createdAt: row.created_at,
      },
    };
  }

  static async revokeInvite(inviteId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase is not configured.' };
    const { error } = await supabase.from('room_invites').delete().eq('id', inviteId);
    return error ? { success: false, error: error.message } : { success: true };
  }

  /**
   * Accepts an invitation as the signed-in user. The server checks that the invitation email
   * matches the authenticated account and links the existing ledger member when the email
   * already exists in the room.
   */
  static async acceptInvite(token: string): Promise<{ roomId?: string; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase is not configured.' };
    const clean = token.trim();
    if (!clean) return { error: 'Please paste the invitation token from your email.' };

    const { data, error } = await supabase.rpc('accept_room_invite', { p_token: clean });
    if (error) return { error: error.message };

    const roomId = typeof data === 'string' ? data : (data as any)?.room_id;
    if (!roomId) return { error: 'The invitation could not be accepted.' };
    return { roomId };
  }
}
