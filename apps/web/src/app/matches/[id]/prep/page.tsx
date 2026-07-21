'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import type { MatchDto, PrepDto } from '@jobsherpa/shared';
import { api, ApiError } from '@/lib/api';
import { track } from '@/lib/track';
import { Stepper } from '@/components/Stepper';
import { PageTracker } from '@/components/PageTracker';

export default function PrepPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [match, setMatch] = useState<MatchDto | null>(null);
  const [prep, setPrep] = useState<PrepDto | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<{ message: string; needsKey: boolean } | null>(null);

  useEffect(() => {
    api<MatchDto>(`/matches/${id}`)
      .then(setMatch)
      .catch((e) => setError({ message: (e as Error).message, needsKey: false }));
    // si ya la generó antes, la mostramos directo (cache)
    api<PrepDto>(`/prep/${id}`)
      .then(setPrep)
      .catch(() => {});
  }, [id]);

  const generate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const result = await api<PrepDto>(`/prep/${id}`, { method: 'POST' });
      setPrep(result);
      track('prep_generated', 'prep');
    } catch (e) {
      const err = e as ApiError;
      setError({ message: err.message, needsKey: err.code === 'NO_AI_KEY' || err.status === 422 });
    } finally {
      setGenerating(false);
    }
  };

  const job = match?.job;

  return (
    <div>
      <PageTracker module="prep" />
      <Stepper current="prep" />
      <div className="page-mid">
        <Link href={`/matches/${id}`} className="back-link">
          ← Volver a la vacante
        </Link>

        <p className="kicker">Prep de entrevista</p>
        <h1 className="page-title" style={{ fontSize: 32 }}>
          {job ? `Preparate para ${job.company}` : 'Preparate para la entrevista'}
        </h1>
        <p className="page-lead" style={{ marginBottom: 32 }}>
          Temario y preguntas armados a partir del posting real
          {job ? (
            <>
              {' '}
              de <strong style={{ color: 'var(--text)' }}>{job.title}</strong> y su stack.
            </>
          ) : (
            ' de esta vacante y su stack.'
          )}
        </p>

        {!prep && !generating && (
          <div className="card" style={{ textAlign: 'center', padding: '40px 26px', marginBottom: 28 }}>
            <p className="display" style={{ fontSize: 19, margin: '0 0 6px' }}>
              Tu plan de estudio para esta entrevista
            </p>
            <p style={{ fontSize: 14.5, color: 'var(--muted)', margin: '0 0 20px', maxWidth: 440, marginLeft: 'auto', marginRight: 'auto' }}>
              La IA lee el posting completo y arma un temario priorizado más un banco de preguntas típicas para este
              stack puntual.
            </p>
            {error && (
              <div className="error-box" style={{ marginBottom: 18, textAlign: 'left' }} role="alert">
                {error.message}
                {error.needsKey && (
                  <>
                    {' '}
                    <Link href="/ajustes-ia" style={{ fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'underline' }}>
                      Ir a Ajustes de IA →
                    </Link>
                  </>
                )}
              </div>
            )}
            <button type="button" className="btn btn-accent" onClick={generate}>
              Generar mi prep →
            </button>
          </div>
        )}

        {generating && (
          <div className="card" style={{ textAlign: 'center', padding: '40px 26px', marginBottom: 28 }} role="status">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 9,
                color: 'var(--muted)',
                fontSize: 14.5,
                fontFamily: 'var(--font-mono)',
              }}
            >
              <span className="pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--secondary)' }} />
              Leyendo el posting y armando tu plan…
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--muted-2)', margin: '14px 0 0' }}>Esto toma unos segundos.</p>
          </div>
        )}

        {prep && (
          <>
            <div className="two-col fade-in" style={{ alignItems: 'start' }}>
              <section className="card" style={{ padding: 24 }} aria-labelledby="topics-title">
                <h3 id="topics-title" className="display" style={{ fontSize: 19, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 9 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8FA692" strokeWidth="1.9" aria-hidden>
                    <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                  </svg>
                  Temario de estudio
                </h3>
                <div>
                  {prep.topics.map((t, i) => (
                    <div
                      key={t.title}
                      style={{ display: 'flex', gap: 13, alignItems: 'flex-start', padding: '11px 0', borderBottom: '1px solid #F0ECE1' }}
                    >
                      <span
                        style={{
                          flexShrink: 0,
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: 'var(--primary-soft)',
                          color: 'var(--primary-text)',
                          fontSize: 12.5,
                          fontWeight: 600,
                          display: 'grid',
                          placeItems: 'center',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {i + 1}
                      </span>
                      <div>
                        <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 2 }}>{t.title}</div>
                        <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.4 }}>{t.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card" style={{ padding: 24 }} aria-labelledby="questions-title">
                <h3 id="questions-title" className="display" style={{ fontSize: 19, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 9 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D9A882" strokeWidth="1.9" aria-hidden>
                    <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                    <path d="M12 17h.01" />
                    <circle cx="12" cy="12" r="10" />
                  </svg>
                  Banco de preguntas
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                  {prep.questions.map((q) => (
                    <div key={q.text} className="card-soft">
                      <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#b0a89a', flexShrink: 0, marginTop: 2 }}>
                          {q.tag}
                        </span>
                        <span style={{ fontSize: 14, lineHeight: 1.45 }}>{q.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div
              style={{
                marginTop: 28,
                textAlign: 'center',
                padding: 24,
                background: 'var(--surface-soft)',
                border: '1px dashed #D8D2C2',
                borderRadius: 16,
              }}
            >
              <p className="display" style={{ fontSize: 18, margin: '0 0 4px' }}>
                Ya recorriste el sendero completo
              </p>
              <p style={{ fontSize: 14.5, color: 'var(--muted)', margin: '0 0 16px' }}>
                Perfil → skill verificado → match → prep. Volvé cuando quieras a revisar nuevos matches.
              </p>
              <Link href="/matches" className="btn btn-primary btn-sm">
                Ver más matches
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
