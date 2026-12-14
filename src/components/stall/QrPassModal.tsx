'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Camera, Trophy, X } from 'lucide-react';
import type { Participant } from '@/types/database';

interface QrPassModalProps {
  participant: Participant;
  isExistingGuest?: boolean;
  onClose: () => void;
  onScoreNow: (participant: Participant) => void;
}

export function QrPassModal({
  participant,
  isExistingGuest = false,
  onClose,
  onScoreNow,
}: QrPassModalProps) {
  // Format "VIG:7392:K4" -> "7392-K4" for quick manual fallback
  const shortFallback = participant.qr_code.replace(/^VIG:/, '').replace(':', '-');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              {isExistingGuest ? 'Existing Pass Found' : 'Player Registered'}
            </span>
            <h2 className="text-xl font-bold text-white leading-tight">
              {participant.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* High-Contrast White QR Card */}
        <div className="p-6 flex flex-col items-center">
          <div className="flex items-center gap-2 text-amber-300 text-sm font-medium mb-4 text-center">
            <Camera className="w-4 h-4 shrink-0" />
            <span>Ask guest to take a photo of this QR pass</span>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-inner flex flex-col items-center">
            <QRCodeSVG
              value={participant.qr_code}
              size={210}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#000000"
            />
            <span className="mt-3 font-mono text-lg font-extrabold tracking-widest text-slate-900">
              {shortFallback}
            </span>
          </div>

          {isExistingGuest && (
            <p className="mt-3 text-xs text-slate-300 text-center">
              Already registered earlier — current score:{' '}
              <strong className="text-amber-400">{participant.total_score} pts</strong>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="px-5 pb-5 flex flex-col gap-2.5">
          <button
            onClick={() => onScoreNow(participant)}
            className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-2 transition"
          >
            <Trophy className="w-5 h-5" />
            Score This Player Now
          </button>
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}