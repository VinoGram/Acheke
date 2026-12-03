import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  GraduationCap, Ticket as TicketIcon, Loader2,
  MapPin, CalendarDays, ArrowRight, UtensilsCrossed,
} from 'lucide-react';
import { fetchEventStats, EventStats } from '@/lib/tickets';
import images from '@/lib/images';

interface Props {
  onGoToTicket: (pkg: 'general' | 'student') => void;
  onGoToAdmin: () => void;
}

/* ── 3-D circular orbit — responsive + shake to scatter ── */
function FoodScene({ foodImages }: { foodImages: string[] }) {
  const wrapRef     = useRef<HTMLDivElement>(null);
  const ringRef     = useRef<HTMLDivElement>(null);
  const iconRef     = useRef<HTMLDivElement>(null);  // centre drop target
  const platesRef   = useRef<HTMLDivElement[]>([]);
  const angleRef    = useRef(0);
  const rafRef      = useRef(0);
  const scattered   = useRef(false);
  const orbitPaused = useRef(false);
  const spinning    = useRef(false);   // true during icon spin
  const dragIdx     = useRef(-1);      // which plate is being dragged
  const count = foodImages.length;

  useEffect(() => {
    if (!wrapRef.current || !ringRef.current) return;

    const W       = wrapRef.current.offsetWidth;
    const RADIUS  = Math.round(W * 0.34);
    const SIZE    = Math.round(W * 0.22);
    const SCENE_H = RADIUS * 2 + SIZE + 20;
    const CX      = W / 2;
    const CY      = SCENE_H / 2;

    wrapRef.current.style.height = `${SCENE_H}px`;

    platesRef.current.forEach(el => {
      if (!el) return;
      gsap.set(el, { width: SIZE, height: SIZE, x: CX - SIZE / 2, y: CY - SIZE / 2 });
    });

    // ── helpers ──────────────────────────────────────────────
    function orbitPos(angle: number, i: number) {
      const a = ((angle + (360 / count) * i) * Math.PI) / 180;
      return {
        x:     CX - SIZE / 2 + Math.sin(a) * RADIUS,
        y:     CY - SIZE / 2 - Math.cos(a) * RADIUS,
        depth: (Math.cos(a) + 1) / 2,
      };
    }

    function scatter() {
      if (scattered.current) return;
      scattered.current  = true;
      orbitPaused.current = true;

      platesRef.current.forEach((el, i) => {
        if (!el) return;
        // fling each plate to a random position outside the orbit
        const angle  = Math.random() * 360;
        const dist   = RADIUS * (1.4 + Math.random() * 0.8);
        const rad    = (angle * Math.PI) / 180;
        const tx     = CX - SIZE / 2 + Math.sin(rad) * dist;
        const ty     = CY - SIZE / 2 - Math.cos(rad) * dist;
        const spin   = (Math.random() - 0.5) * 720;

        gsap.to(el, {
          x: tx, y: ty,
          rotateZ: spin,
          scale: 0.5 + Math.random() * 0.5,
          opacity: 0.6,
          duration: 0.55,
          delay: i * 0.04,
          ease: 'power3.out',
          overwrite: true,
          onComplete: i === count - 1 ? reassemble : undefined,
        });
      });
    }

    function reassemble() {
      platesRef.current.forEach((el, i) => {
        if (!el) return;
        const { x, y, depth } = orbitPos(angleRef.current, i);
        const scale = 0.65 + depth * 0.45;

        gsap.to(el, {
          x, y,
          rotateZ: 0,
          scale,
          opacity: 1,
          duration: 0.9,
          delay: i * 0.07,
          ease: 'back.out(1.5)',
          overwrite: true,
          onComplete: i === count - 1 ? () => {
            scattered.current   = false;
            orbitPaused.current = false;
          } : undefined,
        });
      });
    }

    // ── entrance burst ───────────────────────────────────────
    const ctx = gsap.context(() => {
      platesRef.current.forEach((el, i) => {
        if (!el) return;
        const { x, y } = orbitPos(0, i);
        gsap.fromTo(
          el,
          { x: CX - SIZE / 2, y: CY - SIZE / 2, scale: 0, opacity: 0, rotateZ: -180 },
          {
            x, y, scale: 1, opacity: 1, rotateZ: 0,
            duration: 1.0,
            delay: i * 0.12,
            ease: 'back.out(1.6)',
            onComplete: () => startOrbit(),
          },
        );
      });

      // ── orbit rAF loop ───────────────────────────────────
      let started = false;
      function startOrbit() {
        if (started) return;
        started = true;
        function tick() {
          if (!orbitPaused.current) {
            angleRef.current += 0.25;
            platesRef.current.forEach((el, i) => {
              if (!el) return;
              const { x, y, depth } = orbitPos(angleRef.current, i);
              const scale = 0.65 + depth * 0.45;
              gsap.set(el, {
                x, y, scale,
                zIndex: Math.round(depth * 10),
                filter: `drop-shadow(0 ${4 + depth * 12}px ${8 + depth * 16}px rgba(0,0,0,${0.08 + depth * 0.13}))`,
              });
            });
          }
          rafRef.current = requestAnimationFrame(tick);
        }
        rafRef.current = requestAnimationFrame(tick);
      }

      // ── drag-to-icon: spin the centre icon 360° fast ────
      function spinIcon() {
        if (spinning.current || !iconRef.current) return;
        spinning.current = true;
        gsap.to(iconRef.current, {
          rotateZ: '+=360',
          duration: 0.45,
          ease: 'power3.in',
          onComplete: () => {
            gsap.set(iconRef.current!, { rotateZ: 0 });
            spinning.current = false;
          },
        });
      }

      // drag events on each plate
      platesRef.current.forEach((el, i) => {
        if (!el) return;
        el.setAttribute('draggable', 'true');
        el.style.cursor = 'grab';
        el.addEventListener('dragstart', () => { dragIdx.current = i; });
        el.addEventListener('dragend',   () => { dragIdx.current = -1; });
        // touch drag — long-press sets dragIdx, touchend on icon triggers spin
        el.addEventListener('touchstart', () => { dragIdx.current = i; }, { passive: true });
        el.addEventListener('touchend',   () => { dragIdx.current = -1; }, { passive: true });
      });

      // drop zone on the centre icon
      if (iconRef.current) {
        iconRef.current.style.pointerEvents = 'auto';
        iconRef.current.addEventListener('dragover',  e => e.preventDefault());
        iconRef.current.addEventListener('drop',      e => { e.preventDefault(); spinIcon(); });
        // touch: if a plate touch ends over the icon area, spin
        iconRef.current.addEventListener('touchstart', () => {
          if (dragIdx.current !== -1) spinIcon();
        }, { passive: true });
      }

      const tilt = (mx: number, my: number) => {
        if (!ringRef.current) return;
        gsap.to(ringRef.current, { rotateY: mx * 20, rotateX: -my * 12, duration: 1.0, ease: 'power2.out' });
      };
      const onMouse = (e: MouseEvent) =>
        tilt((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
      const onTouch = (e: TouchEvent) => {
        const t = e.touches[0];
        tilt((t.clientX / window.innerWidth - 0.5) * 2, (t.clientY / window.innerHeight - 0.5) * 2);
      };

      // ── shake detection via DeviceMotion ─────────────────
      let lastShake = 0;
      let lastAcc   = { x: 0, y: 0, z: 0 };
      const SHAKE_THRESHOLD = 18; // m/s² — adjust if too sensitive

      const onMotion = (e: DeviceMotionEvent) => {
        const acc = e.accelerationIncludingGravity;
        if (!acc) return;
        const ax = acc.x ?? 0, ay = acc.y ?? 0, az = acc.z ?? 0;
        const delta = Math.abs(ax - lastAcc.x) + Math.abs(ay - lastAcc.y) + Math.abs(az - lastAcc.z);
        lastAcc = { x: ax, y: ay, z: az };
        const now = Date.now();
        if (delta > SHAKE_THRESHOLD && now - lastShake > 1200) {
          lastShake = now;
          scatter();
        }
      };

      window.addEventListener('mousemove', onMouse);
      window.addEventListener('touchmove', onTouch, { passive: true });
      window.addEventListener('devicemotion', onMotion);

      return () => {
        window.removeEventListener('mousemove', onMouse);
        window.removeEventListener('touchmove', onTouch);
        window.removeEventListener('devicemotion', onMotion);
        cancelAnimationFrame(rafRef.current);
      };
    }, wrapRef);

    // update SVG orbit guide
    const svg = wrapRef.current.querySelector('circle');
    if (svg) {
      svg.setAttribute('cx', String(CX));
      svg.setAttribute('cy', String(CY));
      svg.setAttribute('r',  String(RADIUS));
    }

    return () => ctx.revert();
  }, [foodImages]);

  return (
    <div ref={wrapRef} className="relative w-full" style={{ perspective: '900px' }}>
      {/* shake hint — visible on touch devices */}
      <div className="absolute top-2 left-0 right-0 flex justify-center pointer-events-none z-30">
        <span className="sm:hidden text-[9px] font-semibold tracking-widest uppercase text-neutral-300">
          shake to scatter
        </span>
      </div>

      {/* centre badge — drag a plate here to spin it */}
      <div
        ref={iconRef}
        className="absolute inset-0 flex flex-col items-center justify-center z-20"
      >
        <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-neutral-200 bg-white shadow-md flex items-center justify-center cursor-copy">
          <UtensilsCrossed className="w-5 h-5 sm:w-6 sm:h-6 text-brand-orange-500" />
        </div>
        <p className="text-[8px] sm:text-[9px] font-bold tracking-widest uppercase text-neutral-400 mt-1.5 pointer-events-none">AFB 2026</p>
      </div>

      {/* ring — tilted by parallax */}
      <div
        ref={ringRef}
        className="absolute inset-0"
        style={{ transformStyle: 'preserve-3d', transformOrigin: 'center center' }}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <circle fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="1" strokeDasharray="5 9" />
        </svg>

        {foodImages.map((src, i) => (
          <div
            key={i}
            ref={el => { if (el) platesRef.current[i] = el; }}
            className="absolute"
            style={{ transformStyle: 'preserve-3d', willChange: 'transform, filter' }}
          >
            <img
              src={src}
              alt={`Food ${i + 1}`}
              className="w-full h-full object-contain select-none"
              draggable={false}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Package card ── */
function PackageCard({ title, subtitle, badge, count, icon, accent, onClick, disabled, delay }: {
  title: string; subtitle: string; badge: string; count: number;
  icon: React.ReactNode; accent: string;
  onClick: () => void; disabled: boolean; delay: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ animationDelay: delay }}
      className="fade-up group relative w-full text-left rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm transition-shadow duration-200 hover:shadow-md hover:border-neutral-300 disabled:opacity-40 disabled:cursor-not-allowed"
      onPointerDown={e => {
        gsap.to(e.currentTarget, { scale: 0.96, duration: 0.1, ease: 'power2.in' });
      }}
      onPointerUp={e => {
        gsap.to(e.currentTarget, { scale: 1, duration: 0.5, ease: 'elastic.out(1.3, 0.5)' });
      }}
      onPointerLeave={e => {
        gsap.to(e.currentTarget, { scale: 1, duration: 0.3, ease: 'power2.out' });
      }}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        {icon}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-bold text-base sm:text-lg text-neutral-900">{title}</h3>
            <span className={`text-[10px] font-bold uppercase tracking-widest rounded-full px-2.5 py-0.5 ${accent}`}>{badge}</span>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">{subtitle}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-1 transition-all shrink-0" />
      </div>
      <div className="mt-3 sm:mt-4 flex items-center gap-3">
        <div className="flex-1 h-1 bg-neutral-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${accent.includes('orange') ? 'bg-brand-orange-500' : 'bg-brand-green-500'}`}
            style={{ width: `${Math.min(100, (count / 500) * 100)}%` }}
          />
        </div>
        <span className="text-xs text-neutral-400 tabular-nums font-mono">{count}/500</span>
      </div>
    </button>
  );
}

/* ── Main page ── */
export default function Landing({ onGoToTicket, onGoToAdmin }: Props) {
  const [stats, setStats] = useState<EventStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    fetchEventStats().then(setStats).catch((e) => setError(e.message));
  }, []);

  const handleTitleTap = () => {
    const next = taps + 1;
    if (next >= 3) { setTaps(0); onGoToAdmin(); }
    else setTaps(next);
  };

  const remaining = stats ? stats.capacity - stats.registered : null;
  const soldOut   = remaining === 0;
  const foodImages = images.food.filter(Boolean) as string[];

  return (
    <div className="min-h-screen bg-white text-neutral-900 overflow-x-hidden">

      {/* ── NAVBAR ── */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-neutral-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button onClick={handleTitleTap} className="flex items-center gap-2 select-none min-w-0">
            <UtensilsCrossed className="w-4 h-4 text-brand-orange-500 shrink-0" />
            <span className="text-sm font-bold tracking-tight text-neutral-900 truncate">Acheke Food Bazar</span>
            {taps > 0 && (
              <span className="flex gap-1 ml-1 shrink-0">
                {Array.from({ length: 3 }).map((_, i) => (
                  <span key={i} className={`w-1 h-1 rounded-full transition-colors ${i < taps ? 'bg-brand-orange-500' : 'bg-neutral-200'}`} />
                ))}
              </span>
            )}
          </button>
          <a href="#packages" className="shrink-0 text-xs sm:text-sm font-semibold text-white bg-neutral-900 px-3 sm:px-4 py-2 rounded-full hover:bg-neutral-700 transition-colors">
            Get tickets
          </a>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden">
        {images.hero ? (
          <div className="relative h-[60vh] min-h-[400px]">
            <img src={images.hero} alt="Event" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/10 to-transparent" />
          </div>
        ) : (
          <div className="pt-16 sm:pt-24 pb-8 sm:pb-10 px-4 sm:px-6 text-center max-w-3xl mx-auto">
            <div className="fade-up fade-up-1 inline-flex items-center gap-2 border border-neutral-200 bg-neutral-50 px-3 sm:px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase text-neutral-500 mb-8 sm:mb-10">
              2026 Edition · Limited to 500
            </div>

            <h1 className="fade-up fade-up-2 font-display font-black leading-[0.9] tracking-tight">
              <span className="block text-[clamp(3rem,15vw,7rem)] text-neutral-900">Acheke</span>
              <span className="block text-[clamp(3rem,15vw,7rem)]">
                Food <span className="text-brand-orange-500">Bazar</span>
              </span>
            </h1>

            <p className="fade-up fade-up-3 mt-6 sm:mt-8 text-neutral-500 text-base sm:text-lg leading-relaxed max-w-sm mx-auto">
              The continent's favourite food party is back.{' '}
              <span className="text-neutral-900 font-medium">Only 500 spots.</span>
            </p>

            {/* info pills — stack on mobile */}
            <div className="fade-up fade-up-4 mt-5 sm:mt-6 flex flex-col sm:flex-row items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 border border-neutral-200 px-3 py-1.5 text-xs text-neutral-500 rounded-full bg-neutral-50">
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />Coming 2026
              </span>
              <span className="inline-flex items-center gap-1.5 border border-neutral-200 px-3 py-1.5 text-xs text-neutral-500 rounded-full bg-neutral-50 text-center leading-snug max-w-[280px] sm:max-w-none">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                Acheke Republic, beside Mukaase Taste, Koforidua
              </span>
            </div>

            <div className="fade-up fade-up-5 mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#packages"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand-green-800 text-white px-8 py-4 rounded-full font-semibold text-sm hover:bg-brand-green-900 transition-colors"
onClick={e => {
                  gsap.timeline()
                    .to(e.currentTarget, { scale: 0.92, duration: 0.1, ease: 'power2.in' })
                    .to(e.currentTarget, { scale: 1, duration: 0.4, ease: 'elastic.out(1.2, 0.5)' });
                }}
              >
                <TicketIcon className="w-4 h-4" />
                Get the Discount
              </a>
              <span className="text-sm text-neutral-400">
                {stats ? (
                  soldOut
                    ? <span className="text-red-500 font-medium">All 200 spots taken</span>
                    : <><span className="text-brand-green-600 font-bold font-mono">{remaining}</span> spots remaining</>
                ) : 'Checking availability…'}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* ── 3D FOOD SCENE ── */}
      {foodImages.length > 0 && (
        <section className="relative overflow-hidden bg-gradient-to-b from-white via-orange-50/40 to-white">
          <div className="w-full max-w-lg mx-auto px-4 sm:px-6">
            <div className="text-center pt-8 sm:pt-10 pb-4">
              <p className="text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase text-neutral-400 mb-1">The Experience</p>
              <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-neutral-900">
                Taste the <span className="text-brand-orange-500">flavours</span>
              </h2>
            </div>
            <FoodScene foodImages={foodImages} />
          </div>
        </section>
      )}

      {/* ── LIVE COUNTER ── */}
      <section className="px-4 sm:px-6 py-10 sm:py-12 max-w-md mx-auto w-full">
        {stats && (
          <div className="fade-up border border-neutral-200 rounded-2xl p-4 sm:p-5 bg-neutral-50">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Spots claimed</span>
              <span className="text-sm font-semibold text-neutral-500">
                <span className="text-2xl font-bold text-neutral-900 tabular-nums">{stats.registered}</span>
                {' '}<span className="text-neutral-400">/ 500</span>
              </span>
            </div>
            <div className="h-1.5 bg-neutral-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-green-500 to-brand-orange-500 transition-all duration-700"
                style={{ width: `${Math.min(100, (stats.registered / stats.capacity) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-[10px] text-neutral-400">{stats.capacity - stats.registered} spots left</span>
              <span className="text-[10px] text-neutral-400">{Math.round((stats.registered / stats.capacity) * 100)}% full</span>
            </div>
          </div>
        )}
        {!stats && !error && (
          <div className="border border-neutral-200 rounded-2xl p-5 flex items-center justify-center gap-2 text-neutral-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs tracking-wide">Loading…</span>
          </div>
        )}
        {error && <p className="text-center text-xs text-red-500">{error}</p>}
      </section>

      {/* ── PACKAGES ── */}
      <section id="packages" className="px-4 sm:px-6 pb-20 max-w-md mx-auto w-full">
        <div className="mb-8 sm:mb-10">
          <p className="text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase text-neutral-400 mb-2">Registration</p>
          <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tight text-neutral-900">
            Choose your <span className="text-brand-orange-500">package</span>
          </h2>
          <p className="mt-3 text-sm text-neutral-500">One barcode per person — scans once at the gate.</p>
        </div>

        <div className="flex flex-col gap-3 sm:gap-4">
          <PackageCard
            title="General Package" subtitle="GH₵ 200 · Standard party discount" badge="Party Discount"
            count={stats?.general ?? 0} disabled={soldOut} onClick={() => onGoToTicket('general')}
            delay="0.1s"
            icon={<div className="w-10 h-10 sm:w-11 sm:h-11 border border-neutral-200 bg-neutral-50 flex items-center justify-center shrink-0 rounded-xl"><TicketIcon className="w-4 h-4 sm:w-5 sm:h-5 text-brand-orange-500" /></div>}
            accent="bg-orange-50 text-brand-orange-600 border border-orange-100"
          />
          <PackageCard
            title="Student Package" subtitle="GH₵ 100 · Extra discount with valid student ID" badge="Student Discount"
            count={stats?.student ?? 0} disabled={soldOut} onClick={() => onGoToTicket('student')}
            delay="0.25s"
            icon={<div className="w-10 h-10 sm:w-11 sm:h-11 border border-neutral-200 bg-neutral-50 flex items-center justify-center shrink-0 rounded-xl"><GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-brand-green-600" /></div>}
            accent="bg-green-50 text-brand-green-700 border border-green-100"
          />
        </div>
      </section>

      {/* ── FOOTER ── */}
      <div className="flex items-center gap-4 px-4 sm:px-6 max-w-md mx-auto pb-12">
        <div className="flex-1 h-px bg-neutral-100" />
        <UtensilsCrossed className="w-4 h-4 text-neutral-300" />
        <div className="flex-1 h-px bg-neutral-100" />
      </div>
      <p className="text-[9px] sm:text-[10px] text-neutral-300 tracking-widest uppercase text-center pb-10 px-4">
        Acheke Food Bazar 2026 · One barcode per person · Each code scans once
      </p>
    </div>
  );
}
