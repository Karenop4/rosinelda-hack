import Image from 'next/image';
import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-8 md:p-12 shadow-sm text-center space-y-6">
        <div className="flex justify-center">
          <Image
            src="/vibe/logo.svg"
            alt="La Rosinelda"
            width={220}
            height={58}
            priority
          />
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-accent/30 px-4 py-1.5 text-sm font-medium text-accent-foreground">
          Ibarra, Imbabura · Desde 1988
        </div>

        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
          Heladería, Frutería y Cafetería Artesanal
        </h1>

        <p className="text-muted-foreground text-base md:text-lg max-w-xl mx-auto">
          100 % naturales con ingredientes frescos. Plataforma de gestión y sitio promocional
          construida para el VibeThon 2026.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
          >
            Ingresar al Panel
          </Link>
          <Link
            href="/api/health"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            Verificar Turso (/api/health)
          </Link>
        </div>

        <div className="pt-6 border-t border-border flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-primary" />
            Primario
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-secondary" />
            Secundario
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-accent" />
            Acento
          </span>
        </div>
      </div>
    </main>
  );
}
