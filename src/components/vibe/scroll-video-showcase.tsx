'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';

const CHAPTERS = [
  {
    range: [0, 0.34],
    badge: '01 · Origen',
    title: 'Fruta fresca escogida meticulosamente',
    text: 'Cada helado nace con pulpa 100 % natural de Imbabura, sin saborizantes artificiales.',
  },
  {
    range: [0.34, 0.68],
    badge: '02 · Tradición desde 1988',
    title: 'Preparación artesanal en cada copa',
    text: 'Recetas de la casa perfeccionadas durante más de tres décadas en el corazón de Ibarra.',
  },
  {
    range: [0.68, 1.01],
    badge: '03 · Experiencia Rosinelda',
    title: 'Listo para disfrutar en local o por pedido',
    text: 'Descubre nuestro menú actualizado en vivo y arma tu combinación favorita.',
  },
];

export function ScrollVideoShowcase({
  videoUrl,
  posterUrl,
}: {
  videoUrl: string;
  posterUrl?: string | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;

    const updateVideoTime = () => {
      const container = containerRef.current;
      const video = videoRef.current;
      if (!container || !video) return;

      const rect = container.getBoundingClientRect();
      const scrollable = container.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const raw = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      setProgress(clamped);

      if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
        const targetTime = clamped * video.duration;
        if (Math.abs(video.currentTime - targetTime) > 0.03) {
          video.currentTime = targetTime;
        }
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateVideoTime);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateVideoTime();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const activeChapter =
    CHAPTERS.find((c) => progress >= c.range[0] && progress < c.range[1]) ?? CHAPTERS[0];

  return (
    <section
      ref={containerRef}
      aria-label="Recorrido interactivo de La Rosinelda"
      className={reducedMotion ? 'py-12' : 'relative h-[240vh]'}
    >
      <div
        className={
          reducedMotion
            ? 'max-w-6xl mx-auto px-4 sm:px-6'
            : 'sticky top-16 h-[calc(100vh-4rem)] flex items-center overflow-hidden bg-foreground/5 border-y border-border'
        }
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Video controlado por scroll */}
          <div className="lg:col-span-7">
            <div className="relative rounded-3xl overflow-hidden border border-border bg-black shadow-xl">
              <video
                ref={videoRef}
                src={videoUrl}
                poster={posterUrl ?? undefined}
                muted
                playsInline
                preload="auto"
                controls={reducedMotion}
                className="w-full aspect-video object-cover"
              />
              {!reducedMotion && (
                <div className="absolute bottom-3 left-3 right-3 flex items-center gap-3 rounded-full bg-black/55 backdrop-blur px-3.5 py-1.5 text-[11px] text-white">
                  <span className="font-semibold whitespace-nowrap">
                    Desliza para reproducir
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full bg-accent transition-[width] duration-75"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono">{Math.round(progress * 100)}%</span>
                </div>
              )}
            </div>
          </div>

          {/* Narrativa sincronizada con el scroll */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/50 px-3.5 py-1 text-xs font-bold text-accent-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {activeChapter.badge}
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight leading-tight">
              {activeChapter.title}
            </h2>
            <p className="text-sm md:text-base text-muted-foreground">
              {activeChapter.text}
            </p>
            <div className="pt-2">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm hover:opacity-90 transition"
              >
                Ver todo el menú
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
