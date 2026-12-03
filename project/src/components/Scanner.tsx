import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle2, XCircle, AlertTriangle, CameraOff, Keyboard, ArrowLeft } from 'lucide-react';
import { checkInTicket, CheckInResult } from '@/lib/tickets';

type ScanOutcome = { kind: 'ok' | 'already_used' | 'not_found' | 'error'; message: string; detail?: string };

const READER_ID = 'ticket-scanner-region';

export default function Scanner({ onBack }: { onBack: () => void }) {
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    if (manualMode) return;
    const scanner = new Html5Qrcode(READER_ID);
    scannerRef.current = scanner;
    scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      (decodedText: string) => {
        if (busyRef.current) return;
        busyRef.current = true;
        handleCode(decodedText).finally(() => { setTimeout(() => { busyRef.current = false; }, 2000); });
      },
      () => {}
    ).catch(() => setCameraError('Camera not available. Use manual entry below.'));
    return () => { scanner.stop().then(() => scanner.clear()).catch(() => {}); };
  }, [manualMode]);

  const handleCode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    try {
      const result: CheckInResult = await checkInTicket(code);
      if (result.status === 'ok') {
        setOutcome({ kind: 'ok', message: `Welcome, ${result.full_name}!`, detail: `${result.package === 'student' ? 'Student' : 'General'} · Ticket #${result.ticket_number}` });
      } else if (result.status === 'already_used') {
        setOutcome({ kind: 'already_used', message: 'Already scanned', detail: `${result.full_name} · Ticket #${result.ticket_number} was already used.` });
      } else {
        setOutcome({ kind: 'not_found', message: 'Invalid ticket', detail: `"${code}" is not registered.` });
      }
    } catch (err) {
      setOutcome({ kind: 'error', message: 'Check failed', detail: err instanceof Error ? err.message : 'Please try again.' });
    }
    if (navigator.vibrate) navigator.vibrate(200);
  };

  const handleManualSubmit = async () => {
    if (!manualCode.trim()) return;
    await handleCode(manualCode);
    setManualCode('');
  };

  const outcomeColors = {
    ok: 'bg-brand-green-500/10 border-brand-green-500/30 text-brand-green-300',
    already_used: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    not_found: 'bg-red-500/10 border-red-500/30 text-red-300',
    error: 'bg-red-500/10 border-red-500/30 text-red-300',
  };

  return (
    <div className="min-h-screen text-neutral-100 font-body flex flex-col bg-dots">
      <header className="px-6 pt-8 pb-6 max-w-md mx-auto w-full">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-300 transition mb-6">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </button>
        <h1 className="font-display font-black text-3xl tracking-tight">Gate Scanner</h1>
        <p className="mt-1 text-sm text-neutral-600">Each code scans exactly once</p>
      </header>

      <main className="flex-1 px-6 pb-10 w-full max-w-md mx-auto flex flex-col gap-4">
        {!manualMode && !cameraError && (
          <div className="rounded-3xl overflow-hidden border border-brand-green-500/20 bg-white/3 ring-1 ring-brand-green-500/10">
            <div id={READER_ID} className="[&_video]:rounded-3xl" />
          </div>
        )}

        {!manualMode && cameraError && (
          <div className="rounded-3xl border border-amber-500/20 bg-amber-500/8 px-5 py-4 flex items-start gap-3">
            <CameraOff className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-200">{cameraError}</p>
          </div>
        )}

        {outcome && (
          <div className={`rounded-3xl border px-5 py-4 flex items-start gap-3 ${outcomeColors[outcome.kind]}`}>
            {outcome.kind === 'ok' ? <CheckCircle2 className="w-6 h-6 shrink-0" /> : outcome.kind === 'already_used' ? <AlertTriangle className="w-6 h-6 shrink-0" /> : <XCircle className="w-6 h-6 shrink-0" />}
            <div>
              <p className="font-display font-bold">{outcome.message}</p>
              {outcome.detail && <p className="text-sm text-neutral-400 mt-0.5">{outcome.detail}</p>}
            </div>
          </div>
        )}

        {manualMode && (
          <div className="rounded-3xl bg-white/5 border border-white/10 p-5 flex flex-col gap-3">
            <label htmlFor="manualCode" className="text-xs font-bold uppercase tracking-widest text-neutral-600">Enter ticket code</label>
            <input
              id="manualCode"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="AFB2026-XXXXXX"
              autoCapitalize="characters"
              className="w-full rounded-2xl bg-[#080808] border border-white/10 px-4 py-3.5 font-mono tracking-widest text-neutral-100 placeholder-neutral-700 outline-none focus:border-brand-orange-500/50 transition"
            />
            <button
              onClick={handleManualSubmit}
              className="rounded-2xl bg-brand-orange-500 px-5 py-3.5 font-display font-bold text-neutral-950 transition hover:bg-brand-orange-400 active:scale-[0.98]"
            >
              Check Ticket
            </button>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-3">
          <button
            onClick={() => { setOutcome(null); setManualMode((m) => !m); }}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white/5 border border-white/10 px-6 py-3.5 font-semibold text-neutral-300 transition hover:bg-white/10 active:scale-[0.98]"
          >
            <Keyboard className="w-5 h-5" />
            {manualMode ? 'Switch to Camera' : 'Enter Code Manually'}
          </button>
        </div>
      </main>
    </div>
  );
}
