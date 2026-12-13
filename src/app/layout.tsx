import type { Metadata } from 'next';
import { Open_Sans, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const openSans = Open_Sans({
  variable: '--font-open-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'La Rosinelda · Heladería, Frutería y Cafetería desde 1988',
  description:
    'Heladería artesanal de Ibarra, Imbabura, Ecuador. Plataforma de gestión y sitio promocional.',
  icons: {
    icon: '/vibe/logo.svg',
    shortcut: '/vibe/logo.svg',
    apple: '/vibe/logo.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${openSans.variable} ${geistMono.variable} antialiased`}>
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
