'use client';

import { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import type { Participant } from '@/types/database';

interface ScorePadProps {
  player: Participant;
  submitting: boolean;
  onAwardPoints: (points: number) => void;
}

const PRESET_POINTS = [10, 20, 50, 100];

export function ScorePad({ player, submitting, onAwardPoints }: ScorePadProps) {
  const [customPoints, setCustomPoints] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(customPoints, 10);
    if (!val || val <= 0) return;
    onAwardPoints(val);
    setCustomPoints('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Award Points to {player.name}
        </span>
        {submitting && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
      </div>

      {/* Preset Score Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        {PRESET_POINTS.map((pts) => (
          <button
            key={pts}
            disabled={submitting}
            onClick={() => onAwardPoints(pts)}
            className="py-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-[0.98] border border-emerald-500/40 text-emerald-300 font-extrabold text-xl transition disabled:opacity-40"
          >
            +{pts}
          </button>
        ))}
      </div>

      {/* Custom Points Input */}
      <form onSubmit={handleCustomSubmit} className="flex gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={1000}
          value={customPoints}
          onChange={(e) => setCustomPoints(e.target.value)}
          placeholder="Custom pts..."
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={submitting || !customPoints}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-sm flex items-center gap-1 transition"
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>
    </div>
  );
}