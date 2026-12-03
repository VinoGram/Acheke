import { useState } from 'react';
import Landing from '@/components/Landing';
import RegisterForm from '@/components/RegisterForm';
import TicketPass from '@/components/TicketPass';
import Scanner from '@/components/Scanner';
import AdminLogin from '@/components/AdminLogin';
import AdminDashboard from '@/components/AdminDashboard';
import { Ticket, PackageType } from '@/lib/tickets';

type View = 'landing' | 'register' | 'ticket' | 'admin-login' | 'admin-dashboard' | 'scanner';

export default function App() {
  const [view, setView] = useState<View>('landing');
  const [pkg, setPkg] = useState<PackageType>('general');
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [adminAuthed, setAdminAuthed] = useState(false);

  if (view === 'register') {
    return (
      <RegisterForm
        pkg={pkg}
        onBack={() => setView('landing')}
        onRegistered={(t) => { setTicket(t); setView('ticket'); }}
      />
    );
  }

  if (view === 'ticket' && ticket) {
    return <TicketPass ticket={ticket} onDone={() => setView('landing')} />;
  }

  if (view === 'admin-login') {
    return (
      <AdminLogin
        onAuthenticated={() => { setAdminAuthed(true); setView('admin-dashboard'); }}
      />
    );
  }

  if (view === 'admin-dashboard' && adminAuthed) {
    return (
      <AdminDashboard
        onGoToScanner={() => setView('scanner')}
        onLogout={() => { setAdminAuthed(false); setView('landing'); }}
      />
    );
  }

  if (view === 'scanner' && adminAuthed) {
    return <Scanner onBack={() => setView('admin-dashboard')} />;
  }

  return (
    <Landing
      onGoToTicket={(chosen) => { setPkg(chosen); setView('register'); }}
      onGoToAdmin={() => setView('admin-login')}
    />
  );
}
