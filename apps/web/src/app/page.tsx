import Link from 'next/link';
import { PageTracker } from '@/components/PageTracker';

const PASOS = [
  {
    n: '01',
    color: '#8FA692',
    title: 'Tu perfil',
    text: 'Stack, seniority y dónde querés trabajar. Sumá GitHub o un reto técnico y verificá tu skill de verdad.',
  },
  {
    n: '02',
    color: '#8CA3B0',
    title: 'Vacantes matcheadas',
    text: 'Un ranking ordenado por qué tanto encaja cada vacante con vos. No mil resultados: los tuyos.',
  },
  {
    n: '03',
    color: '#c58e5f',
    title: 'Prep de entrevista',
    text: 'Para cada vacante, un temario y un banco de preguntas según lo que esa empresa realmente pide.',
  },
];

export default function LandingPage() {
  return (
    <div>
      <PageTracker module="landing" />
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(180deg,#FBF9F2 0%,#F4F0E4 100%)',
          padding: '74px 24px 60px',
        }}
      >
        <div style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 15px',
              background: 'var(--primary-soft)',
              border: '1px solid var(--primary-border)',
              borderRadius: 999,
              fontSize: 13.5,
              color: 'var(--primary-text)',
              marginBottom: 26,
            }}
          >
            <span
              style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary)', display: 'inline-block' }}
            />
            Para devs que buscan trabajo en LatAm · remoto
          </div>
          <h1
            className="display"
            style={{ fontSize: 'clamp(34px, 7vw, 52px)', lineHeight: 1.08, letterSpacing: '-.02em', margin: '0 0 20px' }}
          >
            No es un buscador más.
            <br />
            Es el camino guiado.
          </h1>
          <p style={{ fontSize: 19, lineHeight: 1.55, color: 'var(--text-soft)', margin: '0 0 34px', textWrap: 'pretty' }}>
            Encontrá vacantes que matchean con tu perfil real, verificá tu skill de verdad y preparate para la
            entrevista técnica de cada empresa. Con calma, paso a paso.
          </p>
          <div style={{ display: 'flex', gap: 13, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/perfil" className="btn btn-accent" style={{ fontSize: 17, padding: '15px 28px' }}>
              Empezar mi perfil <span style={{ fontSize: 20, lineHeight: 0 }}>→</span>
            </Link>
            <Link href="/matches" className="btn btn-outline" style={{ fontSize: 17 }}>
              Ver mis matches
            </Link>
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--muted-2)', margin: '20px 0 0' }}>
            Sin registro complejo · gratis en esta fase
          </p>
        </div>
      </section>

      <section style={{ padding: '66px 24px 30px', maxWidth: 1000, margin: '0 auto' }}>
        <p className="kicker" style={{ textAlign: 'center', fontSize: 13 }}>
          El sendero
        </p>
        <h2 className="display" style={{ textAlign: 'center', fontSize: 32, margin: '0 0 52px' }}>
          Tres pasos, un solo camino
        </h2>

        <div style={{ position: 'relative' }}>
          <svg viewBox="0 0 1000 240" width="100%" style={{ display: 'block', overflow: 'visible' }} aria-hidden>
            <path
              d="M120 190 C 300 190, 320 70, 500 70 S 700 190, 880 60"
              fill="none"
              stroke="#C9C2B2"
              strokeWidth="2.5"
              strokeDasharray="3 8"
              strokeLinecap="round"
            />
            <circle cx="120" cy="190" r="9" fill="#8FA692" />
            <circle cx="500" cy="70" r="9" fill="#8CA3B0" />
            <circle cx="880" cy="60" r="11" fill="#D9A882" />
          </svg>
          <div className="three-col" style={{ marginTop: 26 }}>
            {PASOS.map((paso) => (
              <div key={paso.n} style={{ textAlign: 'center' }}>
                <div className="display" style={{ fontSize: 15, color: paso.color, marginBottom: 6 }}>
                  {paso.n}
                </div>
                <h3 className="display" style={{ fontSize: 21, margin: '0 0 8px' }}>
                  {paso.title}
                </h3>
                <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--text-soft)', margin: 0 }}>{paso.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '20px 24px 70px', textAlign: 'center' }}>
        <Link href="/perfil" className="btn btn-primary btn-sm" style={{ fontSize: 16, padding: '14px 26px' }}>
          Arrancar el camino
        </Link>
      </section>
    </div>
  );
}
