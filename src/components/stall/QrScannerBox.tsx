'use client';

import { useState, useRef } from 'react';
import { Scanner, type IDetectedBarcode } from '@yudiel/react-qr-scanner';
import { CameraOff, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Participant } from '@/types/database';

interface QrScannerBoxProps {
  onPlayerFound: (participant: Participant) => void;
  onClose: () => void;
}

export function QrScannerBox({ onPlayerFound, onClose }: QrScannerBoxProps) {
  const [lookingUp, setLookingUp] = useState(false);
  const [scanError, setScanError] = useState('');
  const lastScannedRef = useRef<string>('');

  const handleScan = async (detectedCodes: IDetectedBarcode[]) => {
    if (!detectedCodes.length || lookingUp) return;

    const rawValue = detectedCodes[0].rawValue?.trim().toUpperCase();
    if (!rawValue || rawValue === lastScannedRef.current) return;

    if (!rawValue.startsWith('VIG:')) {
      setScanError('Not a valid wedding game QR pass.');
      return;
    }

    lastScannedRef.current = rawValue;
    setLookingUp(true);
    setScanError('');

    const { data, error } = await supabase
      .from('participants')
      .select('*')
      .eq('qr_code', rawValue)
      .single();

    setLookingUp(false);

    if (error || !data) {
      setScanError(`Pass "${rawValue}" not found. Try searching by name.`);
      lastScannedRef.current = '';
      return;
    }

    onPlayerFound(data as Participant);
  };

  return (
    <div className="bg-slate-900 border border-amber-500/40 rounded-2xl overflow-hidden shadow-xl">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800">
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          Point camera at guest's QR photo
        </span>
        <button
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800"
        >
          <CameraOff className="w-3.5 h-3.5" /> Close
        </button>
      </div>

      <div className="relative aspect-square max-h-72 w-full bg-black">
        <Scanner
          onScan={handleScan}
          onError={() =>
            setScanError('Camera blocked. Allow camera permission in browser settings.')
          }
          components={{ finder: true }}
          styles={{
            container: { width: '100%', height: '100%' },
            video: { objectFit: 'cover' },
          }}
        />

        {lookingUp && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
            <span className="text-sm font-medium text-white">Loading player...</span>
          </div>
        )}
      </div>

      {scanError && (
        <div className="px-4 py-2.5 bg-rose-950/60 border-t border-rose-500/30 text-xs text-rose-300 text-center">
          {scanError}
        </div>
      )}
    </div>
  );
}