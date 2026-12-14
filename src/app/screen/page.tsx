'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Trophy, Flame, Wifi, WifiOff, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useKeepScreenAwake } from '@/hooks/useKeepScreenAwake';
import type { Participant, Stall } from '@/types/database';

interface TickerItem {
  id: string;
  playerName: string;
  phoneLast4: string;
  stallName: string;
  points: number;
  createdAt: string;
}

export default function BigScreenLeaderboard() {
  useKeepScreenAwake();

  const [leaders, setLeaders] = useState<Participant[]>([]);
  const [ticker, setTicker] = useState<TickerItem[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number>(0);
  const [connected, setConnected] = useState<boolean>(false);
  const [highlightedPlayerId, setHighlightedPlayerId] = useState<string | null>(null);

  // Cache stalls in memory so incoming score_logs resolve stall names instantly
  const stallsMapRef = useRef<Record<string, string>>({});

  const fetchBoardState = useCallback(async () => {
    // 1. Load stalls lookup map if empty
    if (Object.keys(stallsMapRef.current).length === 0) {
      const { data: stallsData } = await supabase.from('stalls').select('id, name');
      if (stallsData) {
        const map: Record<string, string> = {};
        (stallsData as Pick<Stall, 'id' | 'name'>[]).forEach((s) => {
          map[s.id] = s.name;
        });
        stallsMapRef.current = map;
      }
    }

    // 2. Fetch Top 10 participants + exact player count
    const { data: topPlayers, count } = await supabase
      .from('participants')
      .select('*', { count: 'exact' })
      .order('total_score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(10);

    if (topPlayers) {
      setLeaders(topPlayers as Participant[]);
    }
    if (typeof count === 'number') {
      setTotalPlayers(count);
    }

    // 3. Fetch latest 8 score events for the live activity feed
    const { data: recentLogs } = await supabase
      .from('score_logs')
      .select('id, points, created_at, stall_id, participants(name, phone_last4)')
      .order('created_at', { ascending: false })
      .limit(8);

    if (recentLogs) {
      const formatted: TickerItem[] = recentLogs.map((row: any) => ({
        id: row.id,
        playerName: row.participants?.name ?? 'Guest',
        phoneLast4: row.participants?.phone_last4 ?? '••••',
        stallName: stallsMapRef.current[row.stall_id] ?? 'Game Stall',
        points: row.points,
        createdAt: row.created_at,
      }));
      setTicker(formatted);
    }
  }, []);

  useEffect(() => {
    fetchBoardState();

    let highlightTimeout: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel('wedding-big-screen')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants' },
        () => {
          // Re-fetch Top 10 whenever any participant score or registration changes
          fetchBoardState();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'score_logs' },
        async (payload) => {
          const newLog = payload.new as {
            id: string;
            participant_id: string;
            stall_id: string;
            points: number;
            created_at: string;
          };

          // Highlight the scorer on the leaderboard for 3 seconds
          setHighlightedPlayerId(newLog.participant_id);
          if (highlightTimeout) clearTimeout(highlightTimeout);
          highlightTimeout = setTimeout(() => setHighlightedPlayerId(null), 3000);

          // Fetch participant details for the live ticker entry
          const { data: player } = await supabase
            .from('participants')
            .select('name, phone_last4')
            .eq('id', newLog.participant_id)
            .single();

          const entry: TickerItem = {
            id: newLog.id,
            playerName: player?.name ?? 'Guest',
            phoneLast4: player?.phone_last4 ?? '••••',
            stallName: stallsMapRef.current[newLog.stall_id] ?? 'Game Stall',
            points: newLog.points,
            createdAt: newLog.created_at,
          };

          setTicker((prev) => {
            if (prev.some((item) => item.id === entry.id)) return prev;
            return [entry, ...prev].slice(0, 8);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'score_logs' },
        (payload) => {
          // Remove undone scores from the live ticker immediately
          const deletedId = (payload.old as { id?: string })?.id;
          if (deletedId) {
            setTicker((prev) => prev.filter((item) => item.id !== deletedId));
          }
          fetchBoardState();
        }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
      });

    // Heartbeat guard: re-sync standings every 15s in case venue Wi-Fi blips
    const heartbeat = setInterval(() => {
      if (channel.state !== 'joined') {
        setConnected(false);
        channel.subscribe();
      }
      fetchBoardState();
    }, 15000);

    return () => {
      if (highlightTimeout) clearTimeout(highlightTimeout);
      clearInterval(heartbeat);
      supabase.removeChannel(channel);
    };
  }, [fetchBoardState]);

  const getRankBadgeStyle = (index: number) => {
    if (index === 0)
      return 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/30 font-black';
    if (index === 1)
      return 'bg-slate-200 text-slate-900 ring-2 ring-slate-200/20 font-extrabold';
    if (index === 2)
      return 'bg-amber-700 text-amber-100 ring-2 ring-amber-600/20 font-extrabold';
    return 'bg-slate-800 text-slate-300 font-bold';
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 text-white flex flex-col select-none">
      {/* Top Event Banner */}
      <header className="px-8 py-5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
            <Trophy className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-400">
              Live Wedding Carnival Leaderboard
            </p>
            <h1 className="text-3xl font-black tracking-tight">
              Vignesh's Wedding Games
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Total Players
            </p>
            <p className="text-2xl font-black text-white">{totalPlayers}</p>
          </div>

          <div
            className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-2 ${
              connected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {connected ? (
              <>
                <Wifi className="w-4 h-4" /> LIVE
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 animate-pulse" /> SYNCING
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Screen: Top 10 Leaderboard (Left) + Live Activity Feed (Right) */}
      <main className="flex-1 grid grid-cols-12 gap-6 p-6 min-h-0">
        {/* Left 7 Columns: Top 10 Standings */}
        <section className="col-span-7 bg-slate-900/70 border border-slate-800 rounded-3xl p-6 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-xl font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" /> Top 10 Champions
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              Play any stall to climb the board
            </span>
          </div>

          {leaders.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-lg">
              Waiting for the first players to step up...
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-start gap-2.5 min-h-0 overflow-hidden">
              {leaders.map((player, index) => {
                const isHighlighted = player.id === highlightedPlayerId;
                return (
                  <div
                    key={player.id}
                    className={`px-5 py-2.5 rounded-2xl border flex items-center justify-between transition-all duration-500 ${
                      isHighlighted
                        ? 'bg-emerald-500/20 border-emerald-400 scale-[1.01] shadow-lg shadow-emerald-500/10'
                        : index === 0
                        ? 'bg-amber-500/10 border-amber-500/40'
                        : 'bg-slate-950/70 border-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${getRankBadgeStyle(
                          index
                        )}`}
                      >
                        {index + 1}
                      </span>
                      <div className="truncate">
                        <p className="text-xl font-bold text-white truncate">
                          {player.name}
                        </p>
                      </div>
                      <span className="text-sm font-mono text-slate-500 shrink-0">
                        •••• {player.phone_last4}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5 shrink-0 pl-4">
                      <span className="text-2xl font-black text-amber-400 tabular-nums">
                        {player.total_score}
                      </span>
                      <span className="text-xs font-bold uppercase text-slate-400">
                        pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 5 Columns: Live Score Feed */}
        <section className="col-span-5 bg-slate-900/70 border border-slate-800 rounded-3xl p-6 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-xl font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-400" /> Live Action
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              Latest scores
            </span>
          </div>

          {ticker.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-base text-center px-6">
              Scores awarded at any stall will flash here live!
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-3 overflow-hidden">
              {ticker.map((item, idx) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                    idx === 0
                      ? 'bg-slate-800/90 border-amber-500/40 shadow-md'
                      : 'bg-slate-950/60 border-slate-800/80 opacity-85'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-lg font-bold text-white truncate">
                      {item.playerName}{' '}
                      <span className="text-xs font-mono text-slate-400 font-normal">
                        ({item.phoneLast4})
                      </span>
                    </p>
                    <p className="text-sm text-amber-400 font-medium truncate">
                      {item.stallName}
                    </p>
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-xl shrink-0 tabular-nums">
                    +{item.points}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}