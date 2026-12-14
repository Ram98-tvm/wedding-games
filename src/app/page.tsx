'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Monitor, Store, Trophy, ArrowUpRight, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Stall } from '@/types/database';

export default function EventLauncherPage() {
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStalls() {
      const { data } = await supabase
        .from('stalls')
        .select('*')
        .order('created_at', { ascending: true });

      setStalls((data as Stall[]) || []);
      setLoading(false);
    }
    fetchStalls();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center p-6">
      <div className="max-w-md mx-auto w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 mx-auto">
            <Trophy className="w-7 h-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Event Control Hub
          </p>
          <h1 className="text-2xl font-black">Vignesh's Wedding Games</h1>
          <p className="text-sm text-slate-400">
            Launch the projector display or open a stall scoring pad.
          </p>
        </div>

        {/* Big Screen Projector Launcher */}
        <Link
          href="/screen"
          className="block p-5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-xl hover:brightness-105 transition"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Monitor className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-black text-lg leading-tight">
                  Big Screen Leaderboard
                </p>
                <p className="text-xs font-semibold text-slate-900/80">
                  Open on the venue TV or projector laptop
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-5 h-5 shrink-0" />
          </div>
        </Link>

        {/* Stalls Directory */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 px-1">
            <Store className="w-4 h-4 text-amber-400" /> Game Stalls (PIN Protected)
          </p>

          {loading ? (
            <div className="py-6 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {stalls.map((stall) => (
                <Link
                  key={stall.id}
                  href={`/stall/${stall.slug}`}
                  className="py-3.5 px-2 flex items-center justify-between hover:bg-slate-800/60 rounded-xl transition"
                >
                  <div>
                    <p className="font-bold text-white">{stall.name}</p>
                    <p className="text-xs font-mono text-slate-500">
                      /stall/{stall.slug}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}