import type { Metadata } from 'next';
import { Fraunces, IBM_Plex_Mono, Public_Sans } from 'next/font/google';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' });
const publicSans = Public_Sans({ subsets: ['latin'], variable: '--font-public-sans', display: 'swap' });
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'JobSherpa — el camino guiado para conseguir trabajo como dev',
  description:
    'No es un buscador más: matching de vacantes con tu perfil real, verificación de skill y prep de entrevista técnica para cada empresa. Para devs de LatAm.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${fraunces.variable} ${publicSans.variable} ${plexMono.variable}`}>
        <header className="chrome">
          <Link
            href="/"
            aria-label="JobSherpa — inicio"
            style={{ display: 'flex', alignItems: 'center', gap: 11, color: 'inherit' }}
          >
            <Logo />
            <span className="display" style={{ fontSize: 23 }}>
              JobSherpa
            </span>
          </Link>
          <Link
            href="/ajustes-ia"
            title="Proveedor de IA"
            aria-label="Ajustes del proveedor de IA"
            style={{
              width: 40,
              height: 40,
              display: 'grid',
              placeItems: 'center',
              background: 'var(--surface)',
              border: '1px solid var(--border-input)',
              borderRadius: 10,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f5c54" strokeWidth="1.8" aria-hidden>
              <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </Link>
        </header>
        <main className="frame">{children}</main>
        <footer style={{ textAlign: 'center', padding: '0 20px 34px', fontSize: 13, color: 'var(--muted-2)' }}>
          <Link href="/privacidad" style={{ color: 'var(--muted)' }}>
            Política de privacidad
          </Link>
          {' · '}Gratis en esta fase · hecho para devs de LatAm
        </footer>
      </body>
    </html>
  );
}
