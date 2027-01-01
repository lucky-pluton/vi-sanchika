import { useCallback, useEffect, useRef } from 'react';
import { PartyPopper } from 'lucide-react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  rotation: number;
  vRot: number;
  color: string;
  opacity: number;
  shape: 'rect' | 'circle' | 'ribbon';
  life: number;
  maxLife: number;
}

const PALETTE = [
  '#C96A1B', // saffron
  '#E08A3C', // warm amber
  '#2E797C', // muted teal
  '#56A5A8', // soft lotus teal
  '#D4AE6A', // antique gold
  '#F2E8D8', // warm ivory
];

export function CelebrationSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const hasAutoFiredRef = useRef(false);

  const runLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);

    const alive: Particle[] = [];
    for (const p of particlesRef.current) {
      p.life += 1;
      if (p.life >= p.maxLife) continue;

      p.vy += 0.11; // gentle gravity
      p.vx *= 0.992; // subtle air resistance
      p.x += p.vx + Math.sin(p.life * 0.08 + p.rotation) * 0.35;
      p.y += p.vy;
      p.rotation += p.vRot;

      const progress = p.life / p.maxLife;
      const alpha = progress > 0.7 ? p.opacity * (1 - (progress - 0.7) / 0.3) : p.opacity;

      if (p.y > height + 30) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.width * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.width * 0.5, -p.height * 0.5, p.width, p.height * 1.9);
      } else {
        ctx.fillRect(-p.width * 0.5, -p.height * 0.5, p.width, p.height);
      }

      ctx.restore();
      alive.push(p);
    }

    ctx.restore();
    particlesRef.current = alive;

    if (alive.length > 0 && width > 0 && height > 0) {
      rafRef.current = window.requestAnimationFrame(runLoop);
    } else {
      rafRef.current = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const triggerCelebration = useCallback(
    (force = false) => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion && !force) return;

      const canvas = canvasRef.current;
      const section = sectionRef.current;
      if (!canvas || !section) return;

      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));

      const count = reducedMotion ? 26 : 84;
      const origins = [
        { x: rect.width * 0.14, y: rect.height * 0.42, dir: 1 },
        { x: rect.width * 0.86, y: rect.height * 0.42, dir: -1 },
      ];

      const newParticles: Particle[] = [];
      for (let i = 0; i < count; i++) {
        const origin = origins[i % 2];
        const angleSpread = (Math.random() - 0.5) * 1.1;
        const speed = 3.2 + Math.random() * 5.8;
        const shapeRoll = Math.random();
        const shape: Particle['shape'] =
          shapeRoll < 0.25 ? 'circle' : shapeRoll < 0.55 ? 'ribbon' : 'rect';

        newParticles.push({
          x: origin.x + (Math.random() - 0.5) * 16,
          y: origin.y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angleSpread) * speed * origin.dir * 0.72 + (Math.random() - 0.5) * 1.4,
          vy: -Math.abs(Math.sin(angleSpread) * 2.5) - (3.6 + Math.random() * 4.2),
          width: 4 + Math.random() * 5,
          height: 7 + Math.random() * 7,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          opacity: 0.75 + Math.random() * 0.22,
          shape,
          life: 0,
          maxLife: 135 + Math.floor(Math.random() * 70),
        });
      }

      particlesRef.current = [...particlesRef.current.slice(-100), ...newParticles];
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(runLoop);
      }
    },
    [runLoop]
  );

  // Trigger gracefully once when scrolled into view
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAutoFiredRef.current) {
            hasAutoFiredRef.current = true;
            triggerCelebration(false);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [triggerCelebration]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="celebration-heading"
      className="relative overflow-hidden bg-cream py-20 sm:py-28"
    >
      {/* Subtle warm editorial corner glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/4 h-72 w-72 rounded-full bg-saffron-soft/75 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 bottom-0 h-72 w-72 rounded-full bg-teal-soft/75 blur-3xl"
      />

      {/* Confetti / ribbon canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      <div className="relative z-20 mx-auto max-w-3xl px-5 text-center sm:px-8">
        <div className="mx-auto mb-7 inline-flex items-center justify-center rounded-full border border-rule bg-paper px-4 py-1.5 shadow-2xs">
          <span className="text-[11px] font-medium tracking-[0.22em] text-sepia uppercase">
            2026 &rarr; 2027
          </span>
        </div>

        <h2
          id="celebration-heading"
          className="font-serif text-2xl font-normal text-sepia italic sm:text-3xl"
        >
          Here&rsquo;s to what we&rsquo;ll make of it.
        </h2>

        <p className="mt-4 font-serif text-4xl leading-[1.12] font-normal tracking-tight text-ink sm:text-6xl">
          HAPPY NEW YEAR <span className="text-saffron">2027</span>!
        </p>

        <p className="mx-auto mt-6 max-w-xl text-base leading-[1.8] text-sepia sm:text-lg">
          May the coming year bring new ideas, unexpected friendships, meaningful experiences and
          countless reasons to smile.
        </p>

        <div className="mt-9">
          <button
            type="button"
            onClick={() => triggerCelebration(true)}
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-teal/35 bg-paper px-7 py-3 text-[15px] font-medium text-teal-deep shadow-xs transition-all hover:border-teal hover:bg-teal hover:text-paper"
          >
            <PartyPopper className="h-4 w-4" aria-hidden="true" />
            <span>Celebrate 2027</span>
          </button>
        </div>

        <div className="mx-auto mt-14 flex max-w-md items-center gap-4" aria-hidden="true">
          <div className="h-px flex-1 bg-rule-strong/70" />
          <img
            src="/vicharanashala-logo.png"
            alt=""
            width={34}
            height={34}
            className="brand-logo-blend h-8 w-8 object-contain"
          />
          <div className="h-px flex-1 bg-rule-strong/70" />
        </div>

        <p className="mt-6 font-serif text-lg tracking-wide text-ink sm:text-xl">
          Different journeys. Different memories.{' '}
          <span className="text-teal-deep">One Vicharanashala.</span>
        </p>
      </div>
    </section>
  );
}
