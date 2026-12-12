import Link from 'next/link';

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="shrink-0 flex items-center gap-2 rounded-xl bg-border/45 px-2.5 py-1 border border-border/70"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/vibe/logo.svg"
              alt="La Rosinelda"
              className="h-11 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="hover:text-primary transition">
              Inicio
            </Link>
            <Link href="/menu" className="hover:text-primary transition">
              Menú
            </Link>
            <Link href="/promociones" className="hover:text-primary transition">
              Promociones
            </Link>
            <Link href="/contacto" className="hover:text-primary transition">
              Contacto
            </Link>
          </nav>

          <Link
            href="/login"
            className="rounded-xl bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 transition"
          >
            Panel
          </Link>
        </div>

        {/* Navegación móvil rápida */}
        <nav className="md:hidden border-t border-border px-4 py-2 flex items-center justify-around text-xs font-medium bg-card">
          <Link href="/" className="hover:text-primary">
            Inicio
          </Link>
          <Link href="/menu" className="hover:text-primary">
            Menú
          </Link>
          <Link href="/promociones" className="hover:text-primary">
            Promociones
          </Link>
          <Link href="/contacto" className="hover:text-primary">
            Contacto
          </Link>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-card mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-xl bg-border/45 px-2 py-1 border border-border/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/vibe/logo.svg"
                alt="La Rosinelda"
                className="h-9 w-auto object-contain"
              />
            </span>
            <span>· Heladería, Frutería y Cafetería desde 1988 · Ibarra, Ecuador</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://www.instagram.com/rosinelda_ec"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground hover:text-primary transition"
            >
              Instagram
            </a>
            <a
              href="https://www.facebook.com/rosineldaec/?locale=es_LA"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground hover:text-primary transition"
            >
              Facebook
            </a>
            <span>· VibeThon 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
