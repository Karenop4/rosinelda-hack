import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Iniciar Sesión · Panel La Rosinelda',
  description: 'Acceso al panel de gestión y punto de venta de La Rosinelda.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
