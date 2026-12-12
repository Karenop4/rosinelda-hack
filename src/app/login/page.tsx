'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || 'No se pudo iniciar sesión.');
        return;
      }
      router.push('/panel');
      router.refresh();
    } catch {
      setError('Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-2xl bg-border/45 p-3 border border-border/70"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/vibe/logo.svg"
              alt="La Rosinelda"
              className="h-24 w-auto object-contain mx-auto"
            />
          </Link>
          <h1 className="text-xl font-bold tracking-tight pt-2">
            Ingreso al Panel de Gestión
          </h1>
          <p className="text-sm text-muted-foreground">
            Usa tu cuenta de administrador o cajero.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium block">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rosinelda.test"
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium block">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Ingresando...' : 'Iniciar sesión'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="rounded-xl bg-muted p-4 space-y-2 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">Credenciales de demostración:</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@rosinelda.test');
                setPassword('Admin2026!');
              }}
              className="rounded-lg border border-border bg-card px-2.5 py-1.5 font-medium text-foreground hover:border-primary transition cursor-pointer"
            >
              Llenar Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('cajero@rosinelda.test');
                setPassword('Cajero2026!');
              }}
              className="rounded-lg border border-border bg-card px-2.5 py-1.5 font-medium text-foreground hover:border-secondary transition cursor-pointer"
            >
              Llenar Cajero
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
