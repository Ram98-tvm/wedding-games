'use client';

import { useState } from 'react';
import { Lock, ArrowRight } from 'lucide-react';
import type { Stall } from '@/types/database';

interface PinGateProps {
  stall: Stall;
  onUnlock: () => void;
}

const MASTER_PIN = process.env.NEXT_PUBLIC_MASTER_PIN;

export function PinGate({ stall, onUnlock }: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = pin.trim();

    if (MASTER_PIN && entered === MASTER_PIN) {
      localStorage.setItem('stall_unlocked_master', MASTER_PIN);
      onUnlock();
      return;
    }

    if (entered === stall.pin_code) {
      localStorage.setItem(`stall_unlocked_${stall.slug}`, stall.pin_code);
      onUnlock();
      return;
    }

    setError('Incorrect PIN. Check with the event coordinator.');
    setPin('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
          <Lock className="w-6 h-6" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          Vignesh's Wedding Games
        </p>
        <h1 className="text-2xl font-bold mt-1">{stall.name}</h1>
        <p className="text-sm text-slate-400 mt-1">
          Enter the 4-digit stall PIN or coordinator master PIN.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoFocus
            value={pin}
            onChange={(e) => {
              setError('');
              setPin(e.target.value.replace(/\D/g, ''));
            }}
            placeholder="••••"
            className="w-full text-center text-3xl tracking-[0.6em] font-mono bg-slate-950 border border-slate-700 rounded-xl py-4 focus:outline-none focus:border-amber-400"
          />

          {error && (
            <p className="text-sm text-rose-400 text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={pin.length !== 4}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-slate-950 font-bold flex items-center justify-center gap-2 transition"
          >
            Unlock Stall <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}