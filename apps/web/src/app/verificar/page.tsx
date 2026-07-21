'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ChallengeAttemptDto, ChallengeDto, GithubSignalDto, ProfileDto } from '@jobsherpa/shared';
import { api } from '@/lib/api';
import { track } from '@/lib/track';
import { Stepper } from '@/components/Stepper';
import { Check, GithubIcon } from '@/components/Check';
import { PageTracker } from '@/components/PageTracker';

export default function VerificarPage() {
  // GitHub
  const [username, setUsername] = useState('');
  const [signal, setSignal] = useState<GithubSignalDto | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);

  // Reto técnico
  const [challenges, setChallenges] = useState<ChallengeDto[]>([]);
  const [selected, setSelected] = useState<ChallengeDto | null>(null);
  const [code, setCode] = useState('');
  const [running, setRunning] = useState(false);
  const [attempt, setAttempt] = useState<ChallengeAttemptDto | null>(null);
  const [challengeError, setChallengeError] = useState<string | null>(null);

  useEffect(() => {
    api<{ signal: GithubSignalDto | null }>('/github/signal')
      .then(({ signal }) => {
        if (signal) {
          setSignal(signal);
          setUsername(signal.username);
        }
      })
      .catch(() => {});
    api<{ profile: ProfileDto | null }>('/profile')
      .then(({ profile }) => {
        if (profile?.githubUsername) setUsername((u) => u || profile.githubUsername!);
      })
      .catch(() => {});
    api<{ challenges: ChallengeDto[] }>('/challenges')
      .then(({ challenges }) => {
        setChallenges(challenges);
        if (challenges.length) {
          setSelected(challenges[0]);
          setCode(challenges[0].starterCode);
        }
      })
      .catch(() => setChallengeError('No pudimos cargar los retos. Verificá que la API esté corriendo.'));
  }, []);

  const analyze = async () => {
    if (!username.trim()) {
      setGithubError('Ingresá tu usuario de GitHub.');
      return;
    }
    setGithubError(null);
    setAnalyzing(true);
    try {
      const result = await api<GithubSignalDto>('/github/analyze', {
        method: 'POST',
        body: JSON.stringify({ username }),
      });
      setSignal(result);
      track('github_analyzed', 'verify');
    } catch (e) {
      setGithubError((e as Error).message);
    } finally {
      setAnalyzing(false);
    }
  };

  const selectChallenge = (c: ChallengeDto) => {
    setSelected(c);
    setCode(c.starterCode);
    setAttempt(null);
    setChallengeError(null);
  };

  const run = async () => {
    if (!selected) return;
    setChallengeError(null);
    setRunning(true);
    setAttempt(null);
    try {
      const result = await api<ChallengeAttemptDto>(`/challenges/${selected.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setAttempt(result);
      track('challenge_submitted', 'verify');
    } catch (e) {
      setChallengeError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <PageTracker module="verify" />
      <Stepper current="verify" />
      <div className="page-wide" style={{ maxWidth: 900 }}>
        <p className="kicker">Paso 02 · Verificar skill</p>
        <h1 className="page-title">Que tu skill hable por vos</h1>
        <p className="page-lead" style={{ maxWidth: 640 }}>
          En un mercado lleno de CVs generados con IA, una señal de skill real te diferencia. Es opcional — pero suma
          mucho a tu perfil.
        </p>

        <div className="two-col">
          {/* GitHub */}
          <section className="card" aria-labelledby="github-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 16 }}>
              <GithubIcon size={24} color="#3A3A36" />
              <h3 id="github-title" className="display" style={{ fontSize: 20, margin: 0 }}>
                Señal de GitHub
              </h3>
            </div>

            {signal ? (
              <div className="fade-in">
                <div className="check-line" style={{ fontSize: 14, marginBottom: 18 }}>
                  <Check />
                  {signal.username} · solo lectura pública
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 7 }}>Lenguajes principales</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                      {signal.mainLanguages.length ? (
                        signal.mainLanguages.map((l, i) => (
                          <span key={l.name} className={`mono-tag${i === 0 ? ' mono-tag-green' : ''}`} style={{ fontSize: 12.5 }}>
                            {l.name} {l.percent}%
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>Sin repos públicos con lenguaje detectable</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 24 }}>
                    <div>
                      <div className="display" style={{ fontSize: 26 }}>
                        {signal.publicRepoCount}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>repos públicos</div>
                    </div>
                    <div>
                      <div className="display" style={{ fontSize: 26 }}>
                        {signal.activeWeeks}
                        <span style={{ fontSize: 15, color: 'var(--muted)' }}>/52</span>
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>semanas activas</div>
                    </div>
                  </div>
                  <button type="button" className="btn-ghost" style={{ alignSelf: 'flex-start' }} onClick={analyze} disabled={analyzing}>
                    {analyzing ? 'Actualizando…' : 'Volver a analizar'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: 14.5, color: 'var(--text-soft)', lineHeight: 1.5, margin: '0 0 14px' }}>
                  Derivamos tus lenguajes principales y tu consistencia de aportes desde tus repos públicos. Nunca
                  pedimos acceso a repos privados.
                </p>
                <div className="input-wrap" style={{ marginBottom: 12 }}>
                  <GithubIcon />
                  <input
                    value={username}
                    placeholder="tu-usuario"
                    aria-label="Usuario de GitHub"
                    onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && analyze()}
                  />
                </div>
                {githubError && (
                  <div className="error-box" style={{ marginBottom: 12 }} role="alert">
                    {githubError}
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-dark"
                  style={{ width: '100%', justifyContent: 'center', padding: 13, fontSize: 15 }}
                  onClick={analyze}
                  disabled={analyzing}
                >
                  {analyzing ? 'Analizando repos públicos…' : 'Analizar mi GitHub'}
                </button>
              </div>
            )}
          </section>

          {/* Reto técnico */}
          <section className="card" aria-labelledby="challenge-title">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 10 }}>
              <h3 id="challenge-title" className="display" style={{ fontSize: 20, margin: 0 }}>
                Reto técnico
              </h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {challenges.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`filter-btn${selected?.id === c.id ? ' active' : ''}`}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                    aria-pressed={selected?.id === c.id}
                    onClick={() => selectChallenge(c)}
                  >
                    {c.stack}
                  </button>
                ))}
              </div>
            </div>

            {selected ? (
              <>
                <p style={{ fontSize: 14, color: 'var(--text-soft)', lineHeight: 1.5, margin: '0 0 12px' }}>
                  <strong style={{ color: 'var(--text)' }}>{selected.title}.</strong> {selected.prompt}
                </p>
                <label htmlFor="code-editor" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                  Tu solución
                </label>
                <textarea
                  id="code-editor"
                  className="code-editor"
                  value={code}
                  spellCheck={false}
                  onChange={(e) => setCode(e.target.value)}
                />

                {attempt && (
                  <div
                    className="fade-in"
                    style={{
                      marginTop: 13,
                      background: attempt.passed ? 'var(--primary-soft)' : 'var(--accent-soft)',
                      border: `1px solid ${attempt.passed ? 'var(--primary-border)' : '#e8cbaf'}`,
                      borderRadius: 10,
                      padding: 13,
                    }}
                    role="status"
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        color: attempt.passed ? 'var(--primary-text)' : 'var(--accent-text)',
                        fontWeight: 600,
                        fontSize: 14.5,
                        marginBottom: 6,
                      }}
                    >
                      {attempt.passed ? <Check /> : '✕'}
                      {attempt.passed ? 'Aprobado' : 'No aprobado'} · {attempt.detail.filter((d) => d.passed).length}/
                      {attempt.detail.length} tests · {attempt.score} pts
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text-soft)', margin: 0, lineHeight: 1.5, fontFamily: 'var(--font-mono)' }}>
                      {attempt.detail.map((d) => `${d.passed ? '✓' : '✕'} ${d.name}`).join('  ')}
                    </p>
                  </div>
                )}

                {challengeError && (
                  <div className="error-box" style={{ marginTop: 13 }} role="alert">
                    {challengeError}
                  </div>
                )}

                {running ? (
                  <div
                    style={{
                      marginTop: 13,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      color: 'var(--muted)',
                      fontSize: 14,
                      fontFamily: 'var(--font-mono)',
                    }}
                    role="status"
                  >
                    <span className="pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--secondary)' }} />
                    Ejecutando en sandbox aislado…
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ marginTop: 13, width: '100%', justifyContent: 'center', padding: 12, fontSize: 15 }}
                    onClick={run}
                  >
                    Ejecutar y calificar
                  </button>
                )}
              </>
            ) : (
              <p style={{ fontSize: 14.5, color: 'var(--muted)' }}>{challengeError ?? 'Cargando retos…'}</p>
            )}
          </section>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 30, flexWrap: 'wrap' }}>
          <Link href="/matches" className="btn btn-accent">
            Ver mis matches →
          </Link>
          <Link href="/matches" className="btn-ghost">
            Omitir por ahora
          </Link>
        </div>
      </div>
    </div>
  );
}
