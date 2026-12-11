'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export function VibeScoopBadge({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const [popped, setPopped] = useState(false);

  function triggerPop() {
    setPopped(true);
    setTimeout(() => setPopped(false), 600);
  }

  return (
    <button
      type="button"
      onClick={triggerPop}
      onMouseEnter={triggerPop}
      aria-label="Animación artesanal La Rosinelda"
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-3.5 py-1.5 shadow-sm transition-all duration-300 hover:border-primary hover:shadow-md focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer select-none',
        className,
      )}
    >
      <span className="relative flex items-center justify-center h-6 w-6">
        {/* Tres bolas animadas con los colores oficiales: Rojo, Amarillo, Celeste */}
        <span
          className={cn(
            'absolute -left-0.5 bottom-0.5 h-3 w-3 rounded-full bg-secondary transition-transform duration-300 motion-reduce:transition-none',
            popped ? '-translate-y-1 scale-110' : 'group-hover:-translate-y-0.5',
          )}
        />
        <span
          className={cn(
            'absolute -right-0.5 bottom-0.5 h-3 w-3 rounded-full bg-accent transition-transform duration-300 delay-75 motion-reduce:transition-none',
            popped ? '-translate-y-1.5 scale-110' : 'group-hover:-translate-y-1',
          )}
        />
        <span
          className={cn(
            'relative h-3.5 w-3.5 rounded-full bg-primary shadow-xs transition-transform duration-300 delay-150 motion-reduce:transition-none',
            popped ? '-translate-y-2 scale-125' : 'group-hover:-translate-y-1',
          )}
        />
      </span>
      <span className={cn('font-bold tracking-tight text-foreground', compact ? 'text-[11px]' : 'text-xs')}>
        {compact ? '100% Artesanal · 1988' : 'Ibarra, Imbabura · Tradición desde 1988'}
      </span>
      <Sparkles
        className={cn(
          'h-3.5 w-3.5 text-primary transition-transform duration-300 motion-reduce:transition-none',
          popped && 'rotate-180 scale-125',
        )}
      />
    </button>
  );
}
