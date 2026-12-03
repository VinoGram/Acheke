import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Download, PartyPopper, ShieldCheck, GraduationCap, Ticket as TicketIcon } from 'lucide-react';
import { Ticket, PackageType } from '@/lib/tickets';
import { renderTicketImage } from '@/lib/ticketImage';

interface Props {
  ticket: Ticket;
  onDone: () => void;
}

const META: Record<PackageType, { label: string; icon: React.ReactNode; badge: string }> = {
  general: { label: 'General · Party Discount', icon: <TicketIcon className="w-3.5 h-3.5" />, badge: 'bg-brand-orange-500/15 text-brand-orange-300 border-brand-orange-500/25' },
  student: { label: 'Student · Student Discount', icon: <GraduationCap className="w-3.5 h-3.5" />, badge: 'bg-brand-green-500/15 text-brand-green-300 border-brand-green-500/25' },
};

export default function TicketPass({ ticket, onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [saving, setSaving] = useState(false);
  const meta = META[ticket.package];

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, ticket.ticket_code, {
        width: 260, margin: 2,
        color: { dark: '#080808', light: '#ffffff' },
        errorCorrectionLevel: 'H',
      });
    }
  }, [ticket.ticket_code]);

  const download = async () => {
    setSaving(true);
    try {
      const canvas = await renderTicketImage(ticket);
      const link = document.createElement('a');
      link.download = `acheke-food-bazar-2026-${ticket.ticket_code}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen text-neutral-100 font-body flex flex-col items-center justify-center px-6 py-12 bg-dots">
      <div className="w-full max-w-sm">

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-brand-green-500/10 border border-brand-green-500/20 mb-5">
            <PartyPopper className="w-8 h-8 text-brand-green-400" />
          </div>
          <h1 className="font-display font-black text-4xl tracking-tight">You're in!</h1>
          <p className="mt-3 text-neutral-500 text-sm leading-relaxed">
            Spot <span className="text-brand-orange-400 font-bold">#{ticket.ticket_number}</span> of 200 is yours.
            Screenshot or save — you'll need it at the gate.
          </p>
        </div>

        {/* Ticket card */}
        <div className="rounded-3xl bg-white/5 border border-white/10 overflow-hidden shadow-2xl">
          <div className="px-6 pt-6 pb-5 text-center">
            <p className="text-xs font-display font-bold tracking-widest uppercase text-brand-orange-400">Acheke Food Bazar 2026</p>
            <p className="mt-2 font-display font-bold text-xl text-white">{ticket.full_name}</p>
            <span className={`mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest rounded-full border px-3 py-1 ${meta.badge}`}>
              {meta.icon}{meta.label}
            </span>
          </div>

          <div className="relative py-1">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#080808] -ml-2.5" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#080808] -mr-2.5" />
            <div className="border-t border-dashed border-white/10" />
          </div>

          <div className="px-6 pb-6 flex flex-col items-center gap-4 pt-4">
            <canvas ref={canvasRef} className="rounded-2xl bg-white p-2" />
            <div className="text-center">
              <p className="font-mono text-base font-bold tracking-widest text-white">{ticket.ticket_code}</p>
              <p className="text-xs text-neutral-600 mt-1">Scans exactly once</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-brand-green-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified ticket · Keep it private
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <button
            onClick={download}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-brand-orange-500 px-6 py-4 font-display font-bold text-neutral-950 shadow-xl shadow-brand-orange-500/20 transition hover:bg-brand-orange-400 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50"
          >
            <Download className="w-5 h-5" />
            {saving ? 'Preparing…' : 'Save My Ticket'}
          </button>
          <button
            onClick={onDone}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white/5 border border-white/10 px-6 py-4 font-semibold text-neutral-300 transition hover:bg-white/10 active:scale-[0.98]"
          >
            <CheckCircle2 className="w-5 h-5" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
