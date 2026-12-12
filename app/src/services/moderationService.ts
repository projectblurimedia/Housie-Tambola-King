import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';

export type ReportKind = 'room_chat' | 'party_chat' | 'player';
export type ReportReason = 'abuse' | 'sexual' | 'spam' | 'cheating' | 'other';
export interface BlockedPlayer {
  userId: string;
  name: string;
  avatarKey: string;
  at: string;
}
export interface MyModeration {
  warning: string | null;
  warnedAt: string | null;
  chatMutedUntil: string | null;
}

/** Report / block (migration 20270204000001_report_block). The server checks membership, limits and mutes. */
export const moderationService = {
  async report(p: { kind: ReportKind; messageId?: number | null; targetId?: string | null; reason: ReportReason; note?: string }): Promise<{ ok: boolean; duplicate?: boolean }> {
    return unwrap(
      await supabase.rpc('report_content', {
        p_kind: p.kind,
        p_message: p.messageId ?? null,
        p_target: p.targetId ?? null,
        p_reason: p.reason,
        p_note: p.note?.trim() || null,
      }),
    ) as { ok: boolean; duplicate?: boolean };
  },
  async block(userId: string): Promise<void> {
    unwrap(await supabase.rpc('block_user', { p_user: userId }));
  },
  async unblock(userId: string): Promise<void> {
    unwrap(await supabase.rpc('unblock_user', { p_user: userId }));
  },
  async myBlocks(): Promise<BlockedPlayer[]> {
    return (unwrap(await supabase.rpc('my_blocks')) as BlockedPlayer[] | null) ?? [];
  },
  async myModeration(): Promise<MyModeration> {
    return unwrap(await supabase.rpc('my_moderation')) as MyModeration;
  },
  async ackWarning(): Promise<void> {
    unwrap(await supabase.rpc('ack_warning'));
  },
};
