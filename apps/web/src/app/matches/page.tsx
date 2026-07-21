'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { MatchDto } from '@jobsherpa/shared';
import { api } from '@/lib/api';
import { Stepper } from '@/components/Stepper';
import { MatchRing } from '@/components/MatchRing';
import { PageTracker } from '@/components/PageTracker';
import { formatSalary, timeAgo } from '@/lib/format';

const REMOTE_FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'remote', label: 'Remoto' },
  { value: 'presencial', label: 'Presencial' },
] as const;

const SENIORITY_FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'junior', label: 'Junior' },
  { value: 'ssr', label: 'Semi-Senior' },
  { value: 'senior', label: 'Senior' },
] as const;

const SENIORITY_LABELS: Record<string, string> = { junior: 'Junior', ssr: 'Semi-Senior', senior: 'Senior' };

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchDto[] | null>(null);
  const [remote, setRemote] = useState<string>('all');
  const [seniority, setSeniority] = useState<string>('all');
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (r: string, s: string) => {
    setError(null);
    try {
      const { matches, total } = await api<{ matches: MatchDto[]; total: number }>(
        `/matches?remote=${r}&seniority=${s}`,
      );
      setMatches(matches);
      return { matches, total };
    } catch (e) {
      setError((e as Error).message);
      setMatches([]);
      return null;
    }
  }, []);

  useEffect(() => {
    api<{ profile: unknown }>('/profile')
      .then(({ profile }) => setHasProfile(Boolean(profile)))
      .catch(() => setHasProfile(false));
    load('all', 'all');
  }, [load]);

  const setFilter = (r: string, s: string) => {
    setRemote(r);
    setSeniority(s);
    setMatches(null);
    load(r, s);
  };

  return (
    <div>
      <PageTracker module="matches" />
      <Stepper current="matches" />
      <div className="page-wide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap', marginBottom: 8 }}>
          <div>
            <p className="kicker">Paso 03 · Tus matches</p>
            <h1 className="page-title" style={{ margin: 0 }}>
              Vacantes hechas para tu perfil
            </h1>
          </div>
          {matches !== null && matches.length > 0 && (
            <div style={{ textAlign: 'right' }}>
              <div className="display" style={{ fontSize: 30, color: 'var(--primary)' }}>
                {matches.length}
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>matches ordenados por afinidad</div>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            gap: 22,
            flexWrap: 'wrap',
            padding: '18px 0 22px',
            borderBottom: '1px solid var(--border-soft)',
            marginBottom: 26,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>Modalidad</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {REMOTE_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  className={`filter-btn${remote === f.value ? ' active' : ''}`}
                  aria-pressed={remote === f.value}
                  onClick={() => setFilter(f.value, seniority)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>Seniority</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {SENIORITY_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  className={`filter-btn${seniority === f.value ? ' active' : ''}`}
                  aria-pressed={seniority === f.value}
                  onClick={() => setFilter(remote, f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="error-box" style={{ marginBottom: 18 }} role="alert">
            {error}
          </div>
        )}

        {hasProfile === false ? (
          <div style={{ textAlign: 'center', padding: '50px 20px' }}>
            <p className="display" style={{ fontSize: 19, color: 'var(--text-soft)', margin: '0 0 6px' }}>
              Todavía no cargaste tu perfil
            </p>
            <p style={{ fontSize: 14.5, color: 'var(--muted)', margin: '0 0 20px' }}>
              Es el primer paso del sendero: con tu stack y seniority armamos tu ranking de vacantes.
            </p>
            <Link href="/perfil" className="btn btn-accent btn-sm">
              Crear mi perfil →
            </Link>
          </div>
        ) : matches === null ? (
          <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono)', fontSize: 14 }}>Buscando tus matches…</p>
        ) : matches.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--muted)' }}>
            <p className="display" style={{ fontSize: 19, color: 'var(--text-soft)', margin: '0 0 6px' }}>
              Ningún match con estos filtros
            </p>
            <p style={{ fontSize: 14.5, margin: 0 }}>Probá aflojar la modalidad o el seniority.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {matches.map(({ job, match }) => (
              <Link key={job.id} href={`/matches/${job.id}`} className="match-card">
                <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
                  <div style={{ flexShrink: 0, textAlign: 'center' }}>
                    <MatchRing match={match} />
                    <div style={{ fontSize: 10.5, color: 'var(--muted-3)', marginTop: 5, fontFamily: 'var(--font-mono)' }}>MATCH</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 className="display" style={{ fontSize: 20, margin: '0 0 5px' }}>
                      {job.title}
                    </h3>
                    <div style={{ fontSize: 15, color: 'var(--text-soft)', marginBottom: 13 }}>
                      {job.company}
                      {job.location ? ` · ${job.location}` : ''}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 14 }}>
                      <span className={`badge ${job.remote ? 'badge-remote' : 'badge-onsite'}`}>
                        {job.remote ? 'Remoto' : 'Presencial / Híbrido'}
                      </span>
                      {job.seniorityTag && <span className="badge badge-seniority">{SENIORITY_LABELS[job.seniorityTag]}</span>}
                      {job.stackTags.slice(0, 4).map((tech) => (
                        <span key={tech} className="mono-tag">
                          {tech}
                        </span>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 14, color: 'var(--muted)' }}>
                        {formatSalary(job.salaryMin, job.salaryMax)}
                        {job.postedAt ? ` · ${timeAgo(job.postedAt)}` : ''}
                      </span>
                      <span style={{ fontSize: 14, color: 'var(--primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        Ver detalle →
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
