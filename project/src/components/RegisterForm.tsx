import { FormEvent, useState } from 'react';
import { Loader2, ArrowRight, PartyPopper, GraduationCap, Ticket as TicketIcon, ArrowLeft } from 'lucide-react';
import { registerAttendee, fetchAttendees, Ticket, PackageType } from '@/lib/tickets';

interface Props {
  pkg: PackageType;
  onRegistered: (ticket: Ticket) => void;
  onBack: () => void;
}

const META: Record<PackageType, { label: string; discount: string; icon: React.ReactNode; accent: string; ring: string }> = {
  general: { label: 'General Package', discount: 'Party Discount', icon: <TicketIcon className="w-4 h-4" />, accent: 'text-brand-orange-300', ring: 'bg-brand-orange-500/10 border-brand-orange-500/25' },
  student: { label: 'Student Package', discount: 'Student Discount', icon: <GraduationCap className="w-4 h-4" />, accent: 'text-brand-green-300', ring: 'bg-brand-green-500/10 border-brand-green-500/25' },
};

export default function RegisterForm({ pkg, onRegistered, onBack }: Props) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const meta = META[pkg];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      // fetch public IP (silent fail — don't block registration if unavailable)
      let ip: string | null = null;
      try {
        const res = await fetch('https://api.ipify.org?format=json');
        const data = await res.json();
        ip = data.ip ?? null;
      } catch { /* ignore */ }

      // check for duplicates: phone, email, IP
      const existing = await fetchAttendees();
      const phoneTaken = existing.some(a => a.phone.replace(/\s/g, '') === phone.replace(/\s/g, ''));
      const emailTaken = existing.some(a => a.email.toLowerCase() === email.toLowerCase());
      const ipTaken    = ip && existing.some(a => a.ip === ip);
      if (phoneTaken) throw new Error('This phone number already has a ticket.');
      if (emailTaken) throw new Error('This email already has a ticket.');
      if (ipTaken)    throw new Error('A ticket has already been registered from this device.');

      const ticket = await registerAttendee(fullName, email, phone, pkg, ip);
      onRegistered(ticket);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full rounded-2xl bg-white/5 border border-white/10 px-4 py-3.5 text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-brand-orange-500/60 focus:bg-white focus:ring-2 focus:ring-brand-orange-500/15 font-body bg-white border-neutral-300';

  return (
    <div className="min-h-screen text-neutral-100 font-body flex flex-col bg-dots">
      <header className="px-6 pt-8 pb-10 text-center max-w-md mx-auto w-full">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-300 transition mb-8">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold border ${meta.ring} ${meta.accent}`}>
          {meta.icon}{meta.label} · {meta.discount}
        </div>
        <h1 className="mt-5 font-display font-black text-4xl tracking-tight leading-tight">
          Claim your<br /><span className="text-brand-orange-400">spot</span>
        </h1>
        <p className="mt-3 text-neutral-500 text-sm leading-relaxed max-w-xs mx-auto">
          Fill in your details and get your personal barcode instantly.
        </p>
      </header>

      <main className="flex-1 px-6 pb-12 w-full max-w-md mx-auto">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {[
            { id: 'fullName', label: 'Full name', type: 'text', value: fullName, onChange: setFullName, placeholder: 'e.g. Ama Serwaa' },
            { id: 'email', label: 'Email', type: 'email', value: email, onChange: setEmail, placeholder: 'you@example.com' },
            { id: 'phone', label: 'Phone number', type: 'tel', value: phone, onChange: setPhone, placeholder: 'e.g. 024 123 4567' },
          ].map(({ id, label, type, value, onChange, placeholder }) => (
            <div key={id}>
              <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-2">{label}</label>
              <input id={id} type={type} required value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
            </div>
          ))}

          {error && (
            <div className="rounded-2xl bg-red-500/8 border border-red-500/20 px-4 py-3 text-sm text-red-300">{error}</div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full flex items-center justify-center gap-2 rounded-2xl bg-brand-orange-500 px-6 py-4 font-display font-bold text-neutral-950 shadow-xl shadow-brand-orange-500/20 transition hover:bg-brand-orange-400 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? <><Loader2 className="w-5 h-5 animate-spin" />Claiming…</> : <><PartyPopper className="w-5 h-5" />Claim My Spot<ArrowRight className="w-5 h-5" /></>}
          </button>
        </form>
      </main>
    </div>
  );
}
