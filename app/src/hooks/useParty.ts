import { useEffect, useRef, useState } from 'react';
import { drawBus, type DrawBatch } from '@/state/drawBus';
import { spyBus, spyTypingBus } from '@/state/spyBus';
import { AppState } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { usePartyTyping } from '@/state/partyTypingStore';
import { toAppError } from '@/services/errors';
import { partyService, type PartyChatMessage, type PartyState } from '@/services/partyService';
import type { ChatReaction } from '@/types/api';

export const partyKey = (id: string) => ['party', id] as const;
export const partyChatKey = (id: string) => ['partyChat', id] as const;
export const partyReadsKey = (id: string) => ['partyChatReads', id] as const;

export type PartyEvent =
  | { type: 'show'; userId: string; first: boolean }
  | { type: 'reveal' }
  | { type: 'round' }
  | { type: 'turn' }
  | { type: 'move' }
  | { type: 'throw' }
  | { type: 'finished' }
  | { type: 'closed' }
  | { type: 'roundWon'; winners: string[]; roundNo: number }
  | { type: 'guess'; userId: string; text: string }
  | { type: 'guessed'; userId: string; order: number; points: number }
  | { type: 'nearly'; userId: string; text: string }
  | { type: 'joinRequest'; userId: string; name: string };

/**
 * A party game's live state: one get_party_state fetch, refetched (coalesced) on every broadcast
 * on the private topic "party:<id>", on reconnect and on foreground, with a slow backup poll.
 * When a deadline passes, a phone asks the server to move on (party_nudge) — the server clock
 * does the same, whichever comes first.
 */
export function useParty(id: string, onEvent?: (e: PartyEvent) => void) {
  const qc = useQueryClient();
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const [channelTry, setChannelTry] = useState(0);
  const [connected, setConnected] = useState(true);
  /** Phone clock − server clock, so countdowns match the server. */
  const skew = useRef(0);

  const query = useQuery({
    queryKey: partyKey(id),
    queryFn: async () => {
      const s = await partyService.state(id);
      skew.current = Date.now() - new Date(s.serverNow).getTime();
      return s;
    },
    // In the lobby check every 2.5 s, so nobody is left waiting if the start broadcast is missed.
    refetchInterval: (q) => (q.state.data?.game.status === 'lobby' ? 2500 : connected ? 15000 : 4000),
    // Not a member yet (waiting for the host): show that at once, no retries.
    retry: (n, err) => toAppError(err).code !== 'NOT_A_MEMBER' && n < 3,
  });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const refetch = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        if (!cancelled) qc.invalidateQueries({ queryKey: partyKey(id) });
      }, 20 + Math.random() * 60); // small spread so every phone shows a move at nearly the same moment
    };
    const channel = supabase.channel(`party:${id}`, { config: { private: true } });
    const on = (event: string, map?: (p: Record<string, unknown>) => PartyEvent | null) =>
      channel.on('broadcast', { event }, ({ payload }) => {
        refetch();
        const e = map?.(payload as Record<string, unknown>);
        if (e) onEventRef.current?.(e);
      });
    on('players');
    // Find the Spy: the word said comes with the broadcast — shown at once (spyBus).
    channel.on('broadcast', { event: 'picked' }, ({ payload }) => {
      const p = payload as Record<string, unknown>;
      if (typeof p.text === 'string' && p.userId) spyBus.emit(id, { userId: String(p.userId), text: p.text });
    });
    on('picked');
    channel.on('broadcast', { event: 'spy_typing' }, ({ payload }) => spyTypingBus.emit(id, String((payload as { userId: string }).userId)));
    on('move', () => ({ type: 'move' }));
    on('throw', () => ({ type: 'throw' }));
    on('lobby');
    on('round', () => ({ type: 'round' }));
    on('roundWon', (p) => ({ type: 'roundWon', winners: (p.winners as string[]) ?? [], roundNo: Number(p.roundNo) || 0 }));
    on('turn', () => ({ type: 'turn' }));
    on('reveal', () => ({ type: 'reveal' }));
    on('finished', () => ({ type: 'finished' }));
    on('closed', () => ({ type: 'closed' }));
    // Draw & Guess: drawing starts, a hint letter, someone guessed it. Business: a trade offer.
    on('draw');
    on('hint');
    on('guessed', (p) => ({ type: 'guessed', userId: String(p.userId), order: Number(p.order) || 0, points: Number(p.points) || 0 }));
    on('trade');
    on('join_request', (p) => ({ type: 'joinRequest', userId: String(p.userId), name: String(p.name ?? '') }));
    on('join_decided');
    on('close', (p) => ({ type: 'nearly', userId: String(p.userId), text: String(p.text ?? '') }));
    // Draw & Guess: drawing batches go straight to the canvas (no reload).
    channel.on('broadcast', { event: 'strokes' }, ({ payload }) => drawBus.emit(id, payload as DrawBatch));
    // A wrong guess changes nothing on the server: straight into the guess feed, no reload.
    channel.on('broadcast', { event: 'guess' }, ({ payload }) => {
      const p = payload as { userId: string; text: string };
      onEventRef.current?.({ type: 'guess', userId: String(p.userId), text: String(p.text ?? '') });
    });
    on('show', (p) => ({ type: 'show', userId: String(p.userId), first: Boolean(p.first) }));
    // Chat goes straight into the chat list (no reload of the game); a message ends their "typing".
    channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
      const p = payload as { userId: string; name: string; avatarKey: string };
      usePartyTyping.getState().set(id, p);
    });
    // Seen ticks and delete for everyone, live (same as the Housie room chat).
    channel.on('broadcast', { event: 'chat_read' }, ({ payload }) => {
      const p = payload as { userId: string; lastReadId: number };
      qc.setQueryData<Record<string, number>>(partyReadsKey(id), (old) => ({ ...(old ?? {}), [p.userId]: Math.max(old?.[p.userId] ?? 0, Number(p.lastReadId) || 0) }));
    });
    channel.on('broadcast', { event: 'chat_deleted' }, ({ payload }) => {
      const mid = Number((payload as { id: number }).id);
      qc.setQueryData<PartyChatMessage[]>(partyChatKey(id), (old) => old?.map((m) => (m.id === mid ? { ...m, deleted: true, body: '' } : m)));
    });
    channel.on('broadcast', { event: 'chat_react' }, ({ payload }) => {
      const p = payload as { id: number; reactions: ChatReaction[] };
      qc.setQueryData<PartyChatMessage[]>(partyChatKey(id), (old) => old?.map((m) => (m.id === Number(p.id) ? { ...m, reactions: p.reactions } : m)));
    });
    channel.on('broadcast', { event: 'chat' }, ({ payload }) => {
      const msg = payload as PartyChatMessage;
      usePartyTyping.getState().clear(id, msg.userId);
      qc.setQueryData<PartyChatMessage[]>(partyChatKey(id), (old) => (old?.some((m) => m.id === msg.id) ? old : [...(old ?? []), msg]));
    });

    (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel.subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') {
          setConnected(true);
          refetch();
          return;
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConnected(false);
          if (!retry) retry = setTimeout(() => !cancelled && setChannelTry((n) => n + 1), 3000);
        }
      });
    })();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refetch());
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (retry) clearTimeout(retry);
      sub.remove();
      supabase.removeChannel(channel);
    };
  }, [id, qc, channelTry]);

  // Backup clock: a passed deadline → ask the server to act (random pick / guess, next round).
  const deadline = query.data?.game.deadline;
  const status = query.data?.game.status;
  useEffect(() => {
    if (status !== 'playing' || !deadline) return;
    const due = new Date(deadline).getTime() + skew.current - Date.now() + 700 + Math.random() * 600;
    const t = setTimeout(() => {
      partyService
        .nudge(id)
        .catch(() => undefined)
        .finally(() => qc.invalidateQueries({ queryKey: partyKey(id) }));
    }, Math.max(0, due));
    return () => clearTimeout(t);
  }, [id, deadline, status, qc]);

  /** Seconds left until the deadline (server clock). */
  const secondsLeft = (now: number) =>
    deadline ? Math.max(0, Math.ceil((new Date(deadline).getTime() + skew.current - now) / 1000)) : 0;

  /** Seconds left until a server time given in seconds (Hide & Hunt phase ends). */
  const secondsTo = (epochSec: number | undefined, now: number) =>
    epochSec ? Math.max(0, Math.ceil((epochSec * 1000 + skew.current - now) / 1000)) : 0;
  /** This phone's clock → the server's, in seconds (for walks drawn in step with the server). */
  const serverSec = (now: number) => (now - skew.current) / 1000;

  return { ...query, connected, secondsLeft, secondsTo, serverSec };
}
