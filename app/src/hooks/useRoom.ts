import { useEffect, useRef, useState } from 'react';
import { QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { roomService } from '@/services/roomService';
import { useChatLiveStore } from '@/state/chatLiveStore';
import type { ChatMessage, ChatReaction, RoomState, Winner } from '@/types/api';
import type { PrizeType } from '@/game/engine/ticket';

export type RoomEvent =
  | { type: 'call'; gameId: string; n: number; index: number }
  | { type: 'prize'; gameId: string; prize: PrizeType; amount: number; callIndex: number; winners: Winner[] }
  | { type: 'prize_settled'; gameId: string; prize: PrizeType; each: number; winners: number; amount: number; callIndex: number; winnerList: Winner[] }
  | {
      type: 'claim_check';
      gameId: string;
      prize: PrizeType;
      callIndex: number;
      winners: Winner[];
      deadline: string;
      /** Late claim: an earlier finisher replaced the previous winner(s). */
      earlier?: boolean;
    }
  | { type: 'speed'; seconds: number }
  | { type: 'paused'; paused: boolean }
  | { type: 'phase'; phase: 'tickets' | 'ready' }
  | { type: 'final_check'; gameId: string; deadline: string }
  | { type: 'state'; gameId: string; gameNo: number; status: 'running' | 'finished' }
  | { type: 'game'; gameId: string; gameNo: number }
  | { type: 'members'; memberCount: number; joined?: string; removed?: string }
  | { type: 'room_ended'; reason: string }
  | { type: 'join_request'; userId: string; name: string }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'room_settings' }
  | { type: 'host'; hostId: string; name: string }
  | { type: 'pause_request'; gameId: string; userId: string; name: string }
  | { type: 'player_issue'; userId: string; name: string; text: string };

/** How late a number may be before this phone nudges the server clock itself. */
const NUDGE_GRACE_MS = 2500;
/**
 * Room-state refetches triggered by broadcasts are coalesced: a burst of events (50 players
 * tapping Ready, a claim + its check ack…) becomes ONE get_room_state per phone, and the
 * random spread keeps every phone in a big room from hitting the server in the same instant.
 */
const REFETCH_MIN_MS = 150;
const REFETCH_SPREAD_MS = 450;

export const roomKey = (roomId: string) => ['room', roomId] as const;
export const standingsKey = (roomId: string) => ['standings', roomId] as const;
export const chatKey = (roomId: string) => ['chat', roomId] as const;

/** Append a chat message to the cached chat (deduped by id, last 100 kept). */
export function appendChat(qc: QueryClient, roomId: string, msg: ChatMessage) {
  qc.setQueryData<ChatMessage[]>(chatKey(roomId), (old) => {
    if (!old || old.some((m) => m.id === msg.id)) return old;
    return [...old, msg].slice(-100);
  });
}

/**
 * Live room state: one get_room_state fetch + the private realtime topic "room:<id>".
 * A called number is applied to the cache immediately (no refetch wait); anything that
 * changes several fields triggers a refetch. Missed messages (background, network blip)
 * are covered by refetch-on-subscribe, refetch-on-foreground and a slow poll.
 */
export function useRoom(roomId: string, onEvent?: (event: RoomEvent) => void) {
  const qc = useQueryClient();
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const [connected, setConnected] = useState(true);
  /** Bumped to rebuild the live channel after it errors out. */
  const [channelTry, setChannelTry] = useState(0);
  /** Last time anything arrived live — the channel is clearly working then. */
  const lastLiveAt = useRef(Date.now());
  const connectedRef = useRef(false);
  connectedRef.current = connected;
  /** serverNow ≈ Date.now() + offset */
  const offsetRef = useRef(0);

  const query = useQuery({
    queryKey: roomKey(roomId),
    queryFn: async () => {
      const t0 = Date.now();
      const state = await roomService.getState(roomId);
      const rtt = Date.now() - t0;
      offsetRef.current = new Date(state.serverTime).getTime() + rtt / 2 - Date.now();
      return state;
    },
    // Safety-net poll only — realtime carries the game. Relaxed while connected, quick while
    // the live connection is down so the game recovers fast.
    refetchInterval: (q) =>
      !connectedRef.current ? 5000 : q.state.data?.game?.status === 'running' ? 20000 : 15000,
  });

  // Let in by the host (the room loads after NOT_IN_ROOM): the live channel was refused while we
  // weren't a member, so open it again now, and load the chat — so chat and calls work at once.
  const wasLockedOut = useRef(false);
  useEffect(() => {
    if (query.error) {
      wasLockedOut.current = true;
      return;
    }
    if (query.data && wasLockedOut.current) {
      wasLockedOut.current = false;
      setChannelTry((n) => n + 1);
      qc.invalidateQueries({ queryKey: chatKey(roomId) });
    }
  }, [query.error, query.data, qc, roomId]);

  useEffect(() => {
    let cancelled = false;
    let refetchTimer: ReturnType<typeof setTimeout> | null = null;
    const refetch = () => {
      if (refetchTimer) return; // one is already scheduled — it will pick this change up too
      refetchTimer = setTimeout(
        () => {
          refetchTimer = null;
          if (!cancelled) qc.invalidateQueries({ queryKey: roomKey(roomId) });
        },
        REFETCH_MIN_MS + Math.random() * REFETCH_SPREAD_MS,
      );
    };
    const refetchStandings = () => qc.invalidateQueries({ queryKey: standingsKey(roomId) });
    const channel = supabase.channel(`room:${roomId}`, { config: { private: true } });
    const emit = (e: RoomEvent) => {
      lastLiveAt.current = Date.now();
      onEventRef.current?.(e);
    };
    // "Reconnecting…" only after 5 s without a live connection AND no live messages — a brief
    // hiccup the library recovers from by itself is never shown.
    let offlineTimer: ReturnType<typeof setTimeout> | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    channel
      .on('broadcast', { event: 'call' }, ({ payload }) => {
        lastLiveAt.current = Date.now();
        const p = payload as { gameId: string; n: number; index: number; nextCallAt: string };
        let applied = false;
        qc.setQueryData<RoomState>(roomKey(roomId), (old) => {
          if (!old?.game || old.game.id !== p.gameId || old.game.calledNumbers.length + 1 !== p.index) return old;
          applied = true;
          return {
            ...old,
            game: {
              ...old.game,
              status: 'running',
              calledNumbers: [...old.game.calledNumbers, p.n],
              lastCalledAt: new Date().toISOString(),
              nextCallAt: p.nextCallAt,
            },
          };
        });
        if (!applied) refetch();
        emit({ type: 'call', gameId: p.gameId, n: p.n, index: p.index });
      })
      .on('broadcast', { event: 'prize' }, ({ payload }) => {
        const p = payload as { gameId: string; prize: PrizeType; amount: number; callIndex: number; winners: Winner[] };
        qc.setQueryData<RoomState>(roomKey(roomId), (old) =>
          old && old.game?.id === p.gameId
            ? {
                ...old,
                prizes: old.prizes.map((x) =>
                  x.prize === p.prize ? { ...x, status: 'won', wonAtCall: p.callIndex, winners: p.winners } : x,
                ),
              }
            : old,
        );
        emit({ type: 'prize', gameId: p.gameId, prize: p.prize, amount: p.amount, callIndex: p.callIndex, winners: p.winners });
        // The clock pauses for the announcement — pick up the new nextCallAt.
        refetch();
      })
      .on('broadcast', { event: 'prize_settled' }, ({ payload }) => {
        refetch();
        refetchStandings();
        emit({ type: 'prize_settled', ...(payload as Omit<Extract<RoomEvent, { type: 'prize_settled' }>, 'type'>) });
      })
      .on('broadcast', { event: 'lobby' }, ({ payload }) => {
        const p = payload as { gameId: string; ticketCount: number; playerCount: number; pot: number };
        qc.setQueryData<RoomState>(roomKey(roomId), (old) =>
          old?.game && old.game.id === p.gameId
            ? { ...old, game: { ...old.game, ticketCount: p.ticketCount, playerCount: p.playerCount, pot: p.pot } }
            : old,
        );
        refetch();
      })
      .on('broadcast', { event: 'members' }, ({ payload }) => {
        refetch();
        emit({ type: 'members', ...(payload as { memberCount: number; joined?: string; removed?: string }) });
      })
      .on('broadcast', { event: 'state' }, ({ payload }) => {
        refetch();
        refetchStandings();
        emit({ type: 'state', ...(payload as { gameId: string; gameNo: number; status: 'running' | 'finished' }) });
      })
      .on('broadcast', { event: 'game' }, ({ payload }) => {
        refetch();
        emit({ type: 'game', ...(payload as { gameId: string; gameNo: number }) });
      })
      .on('broadcast', { event: 'join_request' }, ({ payload }) => {
        refetch();
        emit({ type: 'join_request', ...(payload as { userId: string; name: string }) });
      })
      .on('broadcast', { event: 'join_decided' }, () => refetch())
      .on('broadcast', { event: 'paused' }, ({ payload }) => {
        refetch();
        emit({ type: 'paused', paused: (payload as { paused: boolean }).paused });
      })
      .on('broadcast', { event: 'speed' }, ({ payload }) => {
        refetch();
        emit({ type: 'speed', seconds: (payload as { seconds: number }).seconds });
      })
      .on('broadcast', { event: 'phase' }, ({ payload }) => {
        refetch();
        emit({ type: 'phase', phase: (payload as { phase?: 'tickets' | 'ready' }).phase ?? 'tickets' });
      })
      .on('broadcast', { event: 'ready' }, ({ payload }) => {
        // The payload has the full list: no refetch needed.
        const p = payload as { gameId: string; userIds: string[] | null };
        qc.setQueryData<RoomState>(roomKey(roomId), (old) =>
          old && old.game?.id === p.gameId ? { ...old, readyUserIds: p.userIds ?? [] } : old,
        );
      })
      .on('broadcast', { event: 'check_ack' }, ({ payload }) => {
        const p = payload as { gameId: string; userIds: string[] };
        // The payload has the full list: no refetch needed.
        qc.setQueryData<RoomState>(roomKey(roomId), (old) => (old && old.game?.id === p.gameId ? { ...old, checkedUserIds: p.userIds } : old));
      })
      .on('broadcast', { event: 'final_check' }, ({ payload }) => {
        refetch();
        emit({ type: 'final_check', ...(payload as { gameId: string; deadline: string }) });
      })
      .on('broadcast', { event: 'claim_check' }, ({ payload }) => {
        refetch();
        emit({ type: 'claim_check', ...(payload as Omit<Extract<RoomEvent, { type: 'claim_check' }>, 'type'>) });
      })
      // Chat: "typing…", read receipts, and messages deleted for everyone.
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const p = payload as { userId: string; name: string; avatarKey: string };
        useChatLiveStore.getState().setTyping(roomId, { ...p, at: Date.now() });
      })
      .on('broadcast', { event: 'chat_read' }, ({ payload }) => {
        const p = payload as { userId: string; lastReadId: number };
        useChatLiveStore.getState().setRead(roomId, p.userId, Number(p.lastReadId));
      })
      .on('broadcast', { event: 'chat_deleted' }, ({ payload }) => {
        const id = (payload as { id: number }).id;
        qc.setQueryData<ChatMessage[]>(chatKey(roomId), (old) => old?.map((m) => (m.id === id ? { ...m, deleted: true, body: '' } : m)));
      })
      .on('broadcast', { event: 'chat_react' }, ({ payload }) => {
        const p = payload as { id: number; reactions: ChatReaction[] };
        qc.setQueryData<ChatMessage[]>(chatKey(roomId), (old) => old?.map((m) => (m.id === Number(p.id) ? { ...m, reactions: p.reactions } : m)));
      })
      .on('broadcast', { event: 'player_issue' }, ({ payload }) => {
        emit({ type: 'player_issue', ...(payload as { userId: string; name: string; text: string }) });
      })
      .on('broadcast', { event: 'pause_request' }, ({ payload }) => {
        emit({ type: 'pause_request', ...(payload as { gameId: string; userId: string; name: string }) });
      })
      .on('broadcast', { event: 'host' }, ({ payload }) => {
        refetch();
        emit({ type: 'host', ...(payload as { hostId: string; name: string }) });
      })
      .on('broadcast', { event: 'room_settings' }, () => {
        refetch();
        emit({ type: 'room_settings' });
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        const message = payload as ChatMessage;
        appendChat(qc, roomId, message);
        // Their message arrived: they are no longer typing.
        useChatLiveStore.setState((st) => ({ typing: { ...st.typing, [roomId]: (st.typing[roomId] ?? []).filter((x) => x.userId !== message.userId) } }));
        emit({ type: 'chat', message });
      })
      .on('broadcast', { event: 'room_ended' }, ({ payload }) => {
        refetch();
        refetchStandings();
        emit({ type: 'room_ended', ...(payload as { reason: string }) });
      });

    (async () => {
      // Private channels authorize with the user's JWT (RLS on realtime.messages).
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel.subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') {
          if (offlineTimer) clearTimeout(offlineTimer);
          offlineTimer = null;
          lastLiveAt.current = Date.now();
          setConnected(true);
          refetch(); // cover anything missed while connecting
          return;
        }
        if (!offlineTimer) {
          offlineTimer = setTimeout(() => {
            offlineTimer = null;
            if (!cancelled && Date.now() - lastLiveAt.current > 5000) setConnected(false);
          }, 5000);
        }
        // The channel gave up (error / timeout / closed): rebuild it shortly.
        if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') && !retryTimer) {
          retryTimer = setTimeout(() => {
            if (!cancelled) setChannelTry((n) => n + 1);
          }, 3000);
        }
      });
    })();

    return () => {
      cancelled = true;
      if (refetchTimer) clearTimeout(refetchTimer);
      if (offlineTimer) clearTimeout(offlineTimer);
      if (retryTimer) clearTimeout(retryTimer);
      supabase.removeChannel(channel);
    };
  }, [roomId, qc, channelTry]);

  // Backup clock: if a number is overdue (late cron run), ask the server to advance.
  const gameId = query.data?.game?.id;
  const status = query.data?.game?.status;
  const nextCallAt = query.data?.game?.nextCallAt;
  const paused = query.data?.game?.paused ?? false;
  useEffect(() => {
    if (status !== 'running' || !nextCallAt || !gameId || paused) return;
    let lastNudge = 0;
    const timer = setInterval(() => {
      const serverNow = Date.now() + offsetRef.current;
      if (serverNow > new Date(nextCallAt).getTime() + NUDGE_GRACE_MS && Date.now() - lastNudge > 3000) {
        lastNudge = Date.now();
        roomService
          .nudge(gameId)
          .catch(() => undefined)
          .finally(() => qc.invalidateQueries({ queryKey: roomKey(roomId) }));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [status, nextCallAt, gameId, paused, roomId, qc]);

  return {
    ...query,
    connected,
    serverNow: () => Date.now() + offsetRef.current,
  };
}
