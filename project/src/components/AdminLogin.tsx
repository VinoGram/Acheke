import { FormEvent, useState } from 'react';
import { Lock, Loader2, Flame } from 'lucide-react';

interface Props {
  onAuthenticated: () => void;
}

export default function AdminLogin({ onAuthenticated }: Props) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setTimeout(() => {
      if (pin === import.meta.env.VITE_ADMIN_PIN) {
        onAuthenticated();
      } else {
        setError(true);
        setPin('');
      }
      setChecking(false);
    }, 400);
  };

  return (
    <div className="min-h-screen text-neutral-100 font-body flex items-center justify-center px-6 bg-dots">
      <div className="w-full max-w-sm">

        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-brand-orange-500/10 border border-brand-orange-500/20 mb-5">
            <Lock className="w-7 h-7 text-brand-orange-400" />
          </div>
          <div className="flex items-center justify-center gap-2 mb-3">
            <Flame className="w-4 h-4 text-brand-orange-400" />
            <span className="text-xs font-bold tracking-widest uppercase text-neutral-500 font-display">Acheke Food Bazar</span>
          </div>
          <h1 className="font-display font-black text-4xl tracking-tight">Admin Access</h1>
          <p className="mt-2 text-sm text-neutral-500">Enter your PIN to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError(false); }}
            placeholder="• • • • • •"
            autoFocus
            className="w-full rounded-2xl bg-white/5 border border-white/10 px-4 py-4 text-center text-2xl tracking-[0.6em] text-neutral-100 placeholder-neutral-700 outline-none transition focus:border-brand-orange-500/50 focus:ring-2 focus:ring-brand-orange-500/15"
          />

          {error && (
            <p className="text-center text-sm text-red-400 font-medium">Incorrect PIN. Try again.</p>
          )}

          <button
            type="submit"
            disabled={!pin || checking}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-brand-orange-500 px-6 py-4 font-display font-bold text-neutral-950 shadow-xl shadow-brand-orange-500/20 transition hover:bg-brand-orange-400 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-40"
          >
            {checking ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Unlock Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
