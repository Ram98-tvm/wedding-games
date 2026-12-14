'use client';

import { useState } from 'react';
import { UserPlus, X, Loader2 } from 'lucide-react';
import { supabase, generatePassCode } from '@/lib/supabase';
import type { Participant } from '@/types/database';
import { QrPassModal } from './QrPassModal';

interface RegisterGuestModalProps {
  onClose: () => void;
  onSelectForScoring: (participant: Participant) => void;
}

export function RegisterGuestModal({
  onClose,
  onSelectForScoring,
}: RegisterGuestModalProps) {
  const [name, setName] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdGuest, setCreatedGuest] = useState<{
    participant: Participant;
    isExisting: boolean;
  } | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || phoneLast4.length !== 4) {
      setError('Enter guest name and exact 4 digits.');
      return;
    }

    setSubmitting(true);
    setError('');

    const qrCode = generatePassCode(phoneLast4);

    const { data, error: insertError } = await supabase
      .from('participants')
      .insert({
        name: cleanName,
        phone_last4: phoneLast4,
        qr_code: qrCode,
      })
      .select()
      .single();

    if (!insertError && data) {
      setSubmitting(false);
      setCreatedGuest({ participant: data as Participant, isExisting: false });
      return;
    }

    // Handle duplicate (Name + Last 4 already exists) gracefully
    if (insertError?.code === '23505') {
      const { data: existing, error: fetchError } = await supabase
        .from('participants')
        .select('*')
        .eq('phone_last4', phoneLast4)
        .ilike('name', cleanName)
        .single();

      setSubmitting(false);

      if (!fetchError && existing) {
        setCreatedGuest({
          participant: existing as Participant,
          isExisting: true,
        });
        return;
      }
    }

    setSubmitting(false);
    setError(insertError?.message || 'Could not register guest. Try again.');
  };

  // Once registered (or matched), immediately flip into the QR Pass screen
  if (createdGuest) {
    return (
      <QrPassModal
        participant={createdGuest.participant}
        isExistingGuest={createdGuest.isExisting}
        onClose={onClose}
        onScoreNow={(p) => {
          onSelectForScoring(p);
          onClose();
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-amber-400">
            <UserPlus className="w-5 h-5" />
            <h2 className="text-lg font-bold text-white">New Player Pass</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Guest Name
            </label>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Menon"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-lg focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Last 4 Digits of Mobile
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              required
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 7392"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-lg font-mono tracking-widest focus:outline-none focus:border-amber-400"
            />
          </div>

          {error && <p className="text-sm text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !name.trim() || phoneLast4.length !== 4}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold flex items-center justify-center gap-2 transition"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Creating Pass...
              </>
            ) : (
              'Generate QR Pass'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}