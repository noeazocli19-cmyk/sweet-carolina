import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ChevronDown } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { ButtonLink } from '@/components/ui/Button';
import { cn } from '@/lib/format';
import type { SceneDriver } from '@/components/three/HeroScene';

const HeroScene = lazy(() => import('@/components/three/HeroScene'));
const FALLBACK = '/images/illustrations/hero-fallback.webp';

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Hero() {
  const { settings } = useSettings();
  const reduce = useReducedMotion();
  const home = settings.homepage;
  const section = useRef<HTMLElement>(null);
  const driver = useRef<SceneDriver>({ scroll: 0, pointer: { x: 0, y: 0 } });
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    import('@/components/three/HeroScene')
      .then((m) => alive && setWebgl(m.detectWebGL()))
      .catch(() => alive && setWebgl(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = section.current?.offsetHeight ?? window.innerHeight;
        driver.current.scroll = Math.min(1, Math.max(0, window.scrollY / h));
      });
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      driver.current.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      driver.current.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const useScene = webgl === true;

  return (
    <section ref={section} className="grain relative flex min-h-[100svh] flex-col overflow-hidden bg-noir" aria-labelledby="hero-title">
      {/* Fond cinématographique */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,rgba(232,166,181,0.16)_0%,rgba(217,160,170,0.06)_30%,rgba(5,5,5,0)_58%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-noir via-noir/70 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
        <motion.div
          className="absolute left-1/2 top-[52%] h-[46vmin] w-[46vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-powder/15 blur-[110px]"
          animate={reduce ? undefined : { opacity: [0.55, 0.85, 0.55], scale: [1, 1.08, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* Scène 3D ou visuel de remplacement */}
      <div className={cn('absolute inset-0 transition-opacity duration-[1600ms]', ready ? 'opacity-100' : 'opacity-0')} style={{ zIndex: 10 }}>
        {useScene ? (
          <SceneBoundary fallback={<FallbackBottle />}>
            <Suspense fallback={null}>
              <HeroScene driver={driver} onReady={onReady} />
            </Suspense>
          </SceneBoundary>
        ) : (
          <FallbackBottle onReady={onReady} />
        )}
      </div>

      {/* Contenu */}
      <div className="container-luxe relative flex flex-1 flex-col items-center px-5 pb-24 pt-[11vh] text-center sm:pb-28 sm:pt-[11vh]" style={{ zIndex: 5 }}>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="eyebrow mb-5 tracking-wide-luxe sm:mb-6 sm:tracking-luxe">
          {settings.brand.name} · {settings.brand.shopName}
        </motion.p>
        <h1 id="hero-title" className="font-display text-balance text-[clamp(2.4rem,6.2vw,6rem)] font-light leading-[0.98] tracking-tight text-champagne">
          <motion.span className="block" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
            L'élégance a désormais
          </motion.span>
          <motion.span className="block italic" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
            son parfum.
          </motion.span>
        </h1>
        {/* Espace occupé par le flacon 3D */}
        <div className="h-[45vh] min-h-[300px] sm:h-[41vh] sm:min-h-[290px]" aria-hidden="true" />
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 1 }} className="max-w-xl text-[15px] leading-relaxed text-cream/75 sm:text-base">
          {home.heroSubtitle}
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.95, duration: 1 }} className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
          <ButtonLink to="/boutique" variant="primary" size="lg">{home.heroPrimaryCta}</ButtonLink>
          <ButtonLink to="/boutique?category=homme" variant="outline" size="lg">{home.heroSecondaryCta}</ButtonLink>
        </motion.div>
      </div>

      {/* Indicateur de défilement */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 1 }} className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-luxe text-cream/50">
        <span>Défiler</span>
        <Link to="#collections" aria-label="Faire défiler vers les collections" className="relative flex h-9 w-5 items-start justify-center rounded-full border border-cream/25">
          <motion.span animate={reduce ? undefined : { y: [2, 14, 2], opacity: [1, 0, 1] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} className="mt-1 h-1.5 w-1 rounded-full bg-rose-powder" />
          <ChevronDown className="sr-only" />
          <ArrowDown className="sr-only" />
        </Link>
      </motion.div>
    </section>
  );
}

function FallbackBottle({ onReady }: { onReady?: () => void }) {
  useEffect(() => onReady?.(), [onReady]);
  return (
    <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
      <motion.img
        src={FALLBACK}
        alt=""
        width={864}
        height={1152}
        fetchPriority="high"
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        className="h-[46vh] max-h-[420px] w-auto object-contain object-center drop-shadow-[0_40px_80px_rgba(232,166,181,0.25)] sm:h-[62vh] sm:max-h-[720px] sm:animate-float"
      />
    </div>
  );
}
