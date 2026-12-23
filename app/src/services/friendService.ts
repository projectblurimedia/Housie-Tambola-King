import { supabase } from '@/lib/supabase';
import type { PartyKind } from './partyService';
import { callFunction } from './functions';
import { unwrap } from './errors';

/** Friends (migration 20270208000001_friends): requests, the list, profiles and game invites. */
export type FriendStatus = 'self' | 'none' | 'sent' | 'received' | 'friends' | 'blocked';

export interface Friend {
  id: string;
  name: string;
  avatarKey: string;
  since: string;
  playing: boolean;
}
export interface FriendRequest {
  id: string;
  name: string;
  avatarKey: string;
  at: string;
}
export interface FriendInvite {
  id: string;
  kind: 'room' | 'party';
  at: string;
  fromId: string;
  fromName: string;
  fromAvatar: string;
  roomId: string | null;
  partyId: string | null;
  code: string;
  title: string | null;
  partyKind: PartyKind | null;
  series: boolean | null;
}
export interface FriendsData {
  friends: Friend[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
  invites: FriendInvite[];
}
export interface FriendProfile {
  id: string;
  name: string;
  avatarKey: string;
  joinedAt: string;
  since: string;
  playing: boolean;
  gamesPlayed: number;
  prizesWon: number;
  housieGames: number;
  partyGames: number;
  partyWins: number;
  /** Play coins won: Housie coin prizes + coin party games. */
  coinsWon?: number;
  mutual: number;
}
export interface InviteJoin {
  kind: 'room' | 'party';
  id: string;
  code: string;
  partyKind?: PartyKind;
  status: 'member' | 'pending';
}

export const friendsKey = ['friends'] as const;

/** The push is a bonus: an old phone without a token, a rate limit or no network never blocks the action. */
function notify(friendId: string, kind: 'request' | 'accept' | 'invite') {
  callFunction('notify-player', { friendId, kind }).catch(() => undefined);
}

export const friendService = {
  async list(): Promise<FriendsData> {
    return unwrap(await supabase.rpc('get_friends')) as FriendsData;
  },
  async status(userId: string): Promise<FriendStatus> {
    return unwrap(await supabase.rpc('friend_status', { p_user: userId })) as FriendStatus;
  },
  async request(userId: string): Promise<FriendStatus> {
    const s = unwrap(await supabase.rpc('friend_request', { p_user: userId })) as FriendStatus;
    notify(userId, s === 'friends' ? 'accept' : 'request');
    return s;
  },
  async respond(userId: string, accept: boolean): Promise<FriendStatus> {
    const s = unwrap(await supabase.rpc('friend_respond', { p_user: userId, p_accept: accept })) as FriendStatus;
    if (s === 'friends') notify(userId, 'accept');
    return s;
  },
  async remove(userId: string): Promise<void> {
    unwrap(await supabase.rpc('friend_remove', { p_user: userId }));
  },
  async profile(userId: string): Promise<FriendProfile> {
    return unwrap(await supabase.rpc('get_friend_profile', { p_user: userId })) as FriendProfile;
  },
  async invite(userId: string, kind: 'room' | 'party', targetId: string): Promise<void> {
    unwrap(await supabase.rpc('invite_friend', { p_user: userId, p_kind: kind, p_target: targetId }));
    notify(userId, 'invite');
  },
  async sentInvites(targetId: string): Promise<string[]> {
    return (unwrap(await supabase.rpc('my_sent_invites', { p_target: targetId })) as string[]) ?? [];
  },
  async acceptInvite(inviteId: string): Promise<InviteJoin> {
    return unwrap(await supabase.rpc('accept_friend_invite', { p_invite: inviteId })) as InviteJoin;
  },
  async dismissInvite(inviteId: string): Promise<void> {
    unwrap(await supabase.rpc('dismiss_friend_invite', { p_invite: inviteId }));
  },
};
