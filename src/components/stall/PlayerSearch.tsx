'use client';

import { useState, useEffect } from 'react';
import { Search, UserCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Participant } from '@/types/database';

interface PlayerSearchProps {
  recentPlayers: Participant[];
  onSelectPlayer: (participant: Participant) => void;
}

export function PlayerSearch({
  recentPlayers,
  onSelectPlayer,
}: PlayerSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Participant[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      const { data } = await supabase
        .from('participants')
        .select('*')
        .or(
          `name.ilike.%${trimmed}%,phone_last4.ilike.%${trimmed}%,qr_code.ilike.%${trimmed}%`
        )
        .order('total_score', { ascending: false })
        .limit(6);

      setResults((data as Participant[]) || []);
      setSearching(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-3">
      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, last 4 digits, or pass code..."
          className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      {/* Live Search Results */}
      {query.trim() !== '' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800 overflow-hidden">
          {searching ? (
            <p className="p-3 text-xs text-slate-400 text-center">Searching...</p>
          ) : results.length === 0 ? (
            <p className="p-3 text-xs text-slate-400 text-center">
              No matching player found. Tap <strong>+ New Guest</strong> above.
            </p>
          ) : (
            results.map((player) => (
              <button
                key={player.id}
                onClick={() => {
                  onSelectPlayer(player);
                  setQuery('');
                }}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-800/80 text-left transition"
              >
                <div>
                  <p className="font-semibold text-sm text-white">{player.name}</p>
                  <p className="text-xs text-slate-400 font-mono">
                    •••• {player.phone_last4} •{' '}
                    {player.qr_code.replace(/^VIG:/, '').replace(':', '-')}
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-amber-400">
                  {player.total_score} pts
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {/* Recent Players at This Stall */}
      {query.trim() === '' && recentPlayers.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5" /> Recent at this stall
          </p>
          <div className="flex flex-wrap gap-2">
            {recentPlayers.map((player) => (
              <button
                key={player.id}
                onClick={() => onSelectPlayer(player)}
                className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 transition"
              >
                {player.name}{' '}
                <span className="text-slate-500 font-mono">({player.phone_last4})</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}