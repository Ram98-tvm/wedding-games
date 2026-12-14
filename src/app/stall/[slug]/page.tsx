'use client';

import { Suspense, useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import {
  UserPlus,
  QrCode,
  ScanLine,
  Loader2,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useKeepScreenAwake } from '@/hooks/useKeepScreenAwake';
import type { Stall, Participant } from '@/types/database';
import { PinGate } from '@/components/stall/PinGate';
import { RegisterGuestModal } from '@/components/stall/RegisterGuestModal';
import { QrPassModal } from '@/components/stall/QrPassModal';
import { QrScannerBox } from '@/components/stall/QrScannerBox';
import { PlayerSearch } from '@/components/stall/PlayerSearch';
import { ScorePad } from '@/components/stall/ScorePad';

interface UndoToastData {
  logId: string;
  playerId: string;
  playerName: string;
  points: number;
}

function StallContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  useKeepScreenAwake();

  const [stall, setStall] = useState<Stall | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  // Active UI states
  const [scannerOpen, setScannerOpen] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Participant | null>(null);
  const [showPlayerQr, setShowPlayerQr] = useState(false);
  const [recentPlayers, setRecentPlayers] = useState<Participant[]>([]);
  const [awarding, setAwarding] = useState(false);

  // 5-second Undo Toast
  const [undoToast, setUndoToast] = useState<UndoToastData | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!slug) return;

    async function loadStall() {
      const { data, error } = await supabase
        .from('stalls')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const loadedStall = data as Stall;
      setStall(loadedStall);

      const masterPin = process.env.NEXT_PUBLIC_MASTER_PIN;
      const savedMaster = localStorage.getItem('stall_unlocked_master');
      const savedStallPin = localStorage.getItem(`stall_unlocked_${loadedStall.slug}`);

      if (
        (masterPin && savedMaster === masterPin) ||
        savedStallPin === loadedStall.pin_code
      ) {
        setUnlocked(true);
      }
      setLoading(false);
    }

    loadStall();
  }, [slug]);

  const selectPlayer = (player: Participant) => {
    setSelectedPlayer(player);
    setScannerOpen(false);
    setRecentPlayers((prev) => {
      const filtered = prev.filter((p) => p.id !== player.id);
      return [player, ...filtered].slice(0, 4);
    });
  };

  const handleAwardPoints = async (points: number) => {
    if (!stall || !selectedPlayer || awarding) return;

    setAwarding(true);

    const { data, error } = await supabase
      .from('score_logs')
      .insert({
        participant_id: selectedPlayer.id,
        stall_id: stall.id,
        points,
      })
      .select('id')
      .single();

    setAwarding(false);

    if (error || !data) {
      alert('Failed to log score. Check internet connection.');
      return;
    }

    // Optimistically update selected player & recent list totals
    const updatedScore = selectedPlayer.total_score + points;
    const updatedPlayer = { ...selectedPlayer, total_score: updatedScore };
    setSelectedPlayer(updatedPlayer);
    setRecentPlayers((prev) =>
      prev.map((p) => (p.id === updatedPlayer.id ? updatedPlayer : p))
    );

    // Trigger 5-second Undo Toast
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({
      logId: data.id,
      playerId: selectedPlayer.id,
      playerName: selectedPlayer.name,
      points,
    });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 5000);
  };

  const handleUndo = async () => {
    if (!undoToast) return;

    const { logId, playerId, points } = undoToast;
    setUndoToast(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    // Deleting the score_logs row triggers trg_sync_score in Postgres to subtract points
    const { error } = await supabase.from('score_logs').delete().eq('id', logId);
    if (error) return;

    setSelectedPlayer((prev) =>
      prev && prev.id === playerId
        ? { ...prev, total_score: prev.total_score - points }
        : prev
    );
    setRecentPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId ? { ...p, total_score: p.total_score - points } : p
      )
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  if (notFound || !stall) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
        <h1 className="text-xl font-bold">Stall Not Found</h1>
        <p className="text-sm text-slate-400 mt-1">
          Check the stall URL with the event organizer.
        </p>
      </div>
    );
  }

  if (!unlocked) {
    return <PinGate stall={stall} onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-24">
      {/* Top Stall Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3.5 flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Active Stall
          </span>
          <h1 className="text-lg font-bold leading-tight">{stall.name}</h1>
        </div>

        <button
          onClick={() => setShowRegisterModal(true)}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-1.5 shadow-lg transition"
        >
          <UserPlus className="w-4 h-4" />
          New Guest
        </button>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-4">
        {/* Primary Check-In Bar: Scan QR Button + Search Fallback */}
        {scannerOpen ? (
          <QrScannerBox
            onPlayerFound={(player) => selectPlayer(player)}
            onClose={() => setScannerOpen(false)}
          />
        ) : (
          <button
            onClick={() => setScannerOpen(true)}
            className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-400 font-bold text-sm flex items-center justify-center gap-2 shadow transition"
          >
            <ScanLine className="w-5 h-5" />
            Scan Player QR Pass
          </button>
        )}

        <PlayerSearch
          recentPlayers={recentPlayers}
          onSelectPlayer={(player) => selectPlayer(player)}
        />

        {/* Selected Player & Scoring Controls */}
        {selectedPlayer ? (
          <div className="space-y-3 pt-1">
            <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-emerald-400 font-semibold uppercase">
                  Active Player
                </span>
                <h2 className="text-xl font-bold">{selectedPlayer.name}</h2>
                <p className="text-sm text-slate-400">
                  •••• {selectedPlayer.phone_last4} • Total:{' '}
                  <span className="text-white font-bold">
                    {selectedPlayer.total_score} pts
                  </span>
                </p>
              </div>

              <button
                onClick={() => setShowPlayerQr(true)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <QrCode className="w-4 h-4 text-amber-400" />
                Show QR
              </button>
            </div>

            <ScorePad
              player={selectedPlayer}
              submitting={awarding}
              onAwardPoints={handleAwardPoints}
            />
          </div>
        ) : (
          <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-sm">
            Scan a guest's QR photo, search by name/digits, or tap{' '}
            <strong className="text-amber-400">+ New Guest</strong> to start scoring.
          </div>
        )}
      </main>

      {/* 5-Second Undo Toast */}
      {undoToast && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto bg-slate-900 border border-emerald-500/50 rounded-2xl px-4 py-3.5 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              Added <strong className="text-emerald-400">+{undoToast.points}</strong> to{' '}
              <strong>{undoToast.playerName}</strong>
            </span>
          </div>

          <button
            onClick={handleUndo}
            className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo
          </button>
        </div>
      )}

      {/* Registration + Instant QR Modal */}
      {showRegisterModal && (
        <RegisterGuestModal
          onClose={() => setShowRegisterModal(false)}
          onSelectForScoring={(player) => selectPlayer(player)}
        />
      )}

      {/* Re-open QR Modal */}
      {showPlayerQr && selectedPlayer && (
        <QrPassModal
          participant={selectedPlayer}
          onClose={() => setShowPlayerQr(false)}
          onScoreNow={() => setShowPlayerQr(false)}
        />
      )}
    </div>
  );
}

export default function StallVolunteerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        </div>
      }
    >
      <StallContent />
    </Suspense>
  );
}