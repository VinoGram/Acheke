import { useEffect, useState } from 'react';
import { Users, ScanLine, GraduationCap, Ticket as TicketIcon, CheckCircle2, Clock, Loader2, RefreshCw, LogOut, Search, Phone, Mail, Hash } from 'lucide-react';
import { fetchEventStats, fetchAttendees, EventStats, Attendee } from '@/lib/tickets';

interface Props {
  onGoToScanner: () => void;
  onLogout: () => void;
}

type Filter = 'all' | 'general' | 'student' | 'checked-in' | 'pending';

export default function AdminDashboard({ onGoToScanner, onLogout }: Props) {
  const [stats, setStats] = useState<EventStats | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, a] = await Promise.all([fetchEventStats(), fetchAttendees()]);
      setStats(s);
      setAttendees(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const checkedIn = attendees.filter((a) => a.checked_in_at).length;

  const filtered = attendees.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || a.full_name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.phone.toLowerCase().includes(q) || a.ticket_code.toLowerCase().includes(q);
    const matchesFilter = filter === 'all' || (filter === 'general' && a.package === 'general') || (filter === 'student' && a.package === 'student') || (filter === 'checked-in' && !!a.checked_in_at) || (filter === 'pending' && !a.checked_in_at);
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen text-neutral-100 font-body bg-dots">
      <header className="px-6 pt-8 pb-6 max-w-3xl mx-auto flex items-center justify-between">
        <div>
          <p className="text-xs font-bold tracking-widest uppercase text-neutral-600 font-display mb-1">Acheke Food Bazar 2026</p>
          <h1 className="font-display font-black text-3xl tracking-tight">Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} disabled={loading} className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-neutral-400 hover:bg-white/10 transition disabled:opacity-40">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={onLogout} className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-neutral-400 hover:bg-white/10 transition">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="px-6 pb-16 max-w-3xl mx-auto flex flex-col gap-5">

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard icon={<Users className="w-4 h-4 text-brand-orange-400" />} label="Registered" value={stats.registered} sub={`of ${stats.capacity}`} />
            <StatCard icon={<CheckCircle2 className="w-4 h-4 text-brand-green-400" />} label="Checked In" value={checkedIn} sub={`of ${stats.registered}`} />
            <StatCard icon={<TicketIcon className="w-4 h-4 text-brand-orange-400" />} label="General" value={stats.general} />
            <StatCard icon={<GraduationCap className="w-4 h-4 text-brand-green-400" />} label="Student" value={stats.student} />
          </div>
        )}

        {/* Scanner CTA */}
        <button
          onClick={onGoToScanner}
          className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-brand-orange-500 px-6 py-4 font-display font-bold text-neutral-950 shadow-xl shadow-brand-orange-500/20 transition hover:bg-brand-orange-400 hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <ScanLine className="w-5 h-5" />
          Open Gate Scanner
        </button>

        {/* Search + filters */}
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone or code…"
              className="w-full rounded-2xl bg-white border border-neutral-300 pl-11 pr-4 py-3.5 text-sm text-neutral-900 placeholder-neutral-400 outline-none focus:border-brand-orange-500/60 transition"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {(['all', 'general', 'student', 'checked-in', 'pending'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${filter === f ? 'bg-brand-orange-500 text-neutral-950' : 'bg-white/5 border border-white/10 text-neutral-500 hover:text-neutral-200'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Attendee list */}
        <div className="rounded-3xl bg-white/3 border border-white/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
            <h2 className="font-display font-bold text-sm tracking-wide">Registrations</h2>
            <span className="text-xs text-neutral-600">{filtered.length} shown</span>
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 py-14 text-neutral-600">
              <Loader2 className="w-5 h-5 animate-spin" /><span className="text-sm">Loading…</span>
            </div>
          )}
          {error && <p className="text-center text-sm text-red-400 py-10">{error}</p>}
          {!loading && !error && filtered.length === 0 && (
            <p className="text-center text-sm text-neutral-600 py-10">No results.</p>
          )}

          {!loading && !error && filtered.map((a) => (
            <div key={a.id} className="px-5 py-4 border-b border-white/5 last:border-0 hover:bg-white/3 transition">
              <div className="flex items-start gap-3">
                <div className="shrink-0 mt-0.5">
                  {a.checked_in_at
                    ? <CheckCircle2 className="w-5 h-5 text-brand-green-400" />
                    : <Clock className="w-5 h-5 text-neutral-700" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-bold text-sm text-white">{a.full_name}</p>
                    <span className={`text-[10px] font-bold uppercase tracking-widest rounded-full px-2 py-0.5 ${a.package === 'student' ? 'bg-brand-green-500/15 text-brand-green-300' : 'bg-brand-orange-500/15 text-brand-orange-300'}`}>
                      {a.package === 'student' ? 'Student' : 'General'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-xs text-neutral-500"><Mail className="w-3 h-3 shrink-0" />{a.email}</span>
                    <span className="flex items-center gap-1.5 text-xs text-neutral-500"><Phone className="w-3 h-3 shrink-0" />{a.phone}</span>
                    <span className="flex items-center gap-1.5 text-xs text-neutral-600 font-mono"><Hash className="w-3 h-3 shrink-0" />{a.ticket_code}</span>
                  </div>
                  <p className={`mt-1.5 text-[11px] ${a.checked_in_at ? 'text-brand-green-500' : 'text-neutral-700'}`}>
                    {a.checked_in_at ? `✓ Checked in ${new Date(a.checked_in_at).toLocaleString()}` : `Registered ${new Date(a.created_at).toLocaleString()}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display font-black text-xl text-neutral-300">#{a.ticket_number}</p>
                  <p className="text-[10px] text-neutral-700">of 500</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: number; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white/5 border border-white/8 px-4 py-4">
      <div className="flex items-center gap-2 mb-2">{icon}<span className="text-xs text-neutral-600 font-medium">{label}</span></div>
      <p className="font-display font-black text-2xl tabular-nums">{value}</p>
      {sub && <p className="text-xs text-neutral-700 mt-0.5">{sub}</p>}
    </div>
  );
}
