'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import type { MatchDto } from '@jobsherpa/shared';
import { api } from '@/lib/api';
import { track } from '@/lib/track';
import { Stepper } from '@/components/Stepper';
import { MatchRing } from '@/components/MatchRing';
import { Check } from '@/components/Check';
import { formatSalary } from '@/lib/format';

const SENIORITY_LABELS: Record<string, string> = { junior: 'Junior', ssr: 'Semi-Senior', senior: 'Senior' };

export default function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [match, setMatch] = useState<MatchDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<MatchDto>(`/matches/${id}`)
      .then((m) => {
        setMatch(m);
        track('match_opened', 'matches');
      })
      .catch((e) => setError((e as Error).message));
  }, [id]);

  if (error) {
    return (
      <div>
        <Stepper current="matches" />
        <div className="page-mid">
          <Link href="/matches" className="back-link">
            ← Volver a matches
          </Link>
          <div className="error-box" role="alert">
            {error}
          </div>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div>
        <Stepper current="matches" />
        <div className="page-mid">
          <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono)', fontSize: 14 }}>Cargando vacante…</p>
        </div>
      </div>
    );
  }

  const { job } = match;

  return (
    <div>
      <Stepper current="matches" />
      <div className="page-mid" style={{ maxWidth: 840 }}>
        <Link href="/matches" className="back-link">
          ← Volver a matches
        </Link>

        <div style={{ display: 'flex', gap: 22, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 26 }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <h1 className="display" style={{ fontSize: 32, margin: '0 0 8px', letterSpacing: '-.01em' }}>
              {job.title}
            </h1>
            <div style={{ fontSize: 17, color: 'var(--text-soft)', marginBottom: 16 }}>
              {job.company}
              {job.location ? ` · ${job.location}` : ''}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              <span className={`badge ${job.remote ? 'badge-remote' : 'badge-onsite'}`}>
                {job.remote ? 'Remoto' : 'Presencial / Híbrido'}
              </span>
              {job.seniorityTag && <span className="badge badge-seniority">{SENIORITY_LABELS[job.seniorityTag]}</span>}
              <span className="badge badge-salary">{formatSalary(job.salaryMin, job.salaryMax)}</span>
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <MatchRing match={match.match} size={84} fontSize={28} />
            <div style={{ fontSize: 11, color: 'var(--muted-3)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>MATCH</div>
          </div>
        </div>

        <section className="info-box" style={{ marginBottom: 26 }} aria-labelledby="reasons-title">
          <div
            id="reasons-title"
            style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--primary-text)', marginBottom: 11, display: 'flex', alignItems: 'center', gap: 7 }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8FA692" strokeWidth="2.2" aria-hidden>
              <path d="M12 2l2.4 7.4H22l-6 4.4 2.3 7.2-6.3-4.6L5.7 21 8 13.8 2 9.4h7.6z" />
            </svg>
            Por qué matchea con vos
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {match.reasons.map((reason) => (
              <div key={reason} style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: 14.5, color: '#4f5a4f', lineHeight: 1.45 }}>
                <span style={{ flexShrink: 0, marginTop: 2 }}>
                  <Check />
                </span>
                {reason}
              </div>
            ))}
          </div>
        </section>

        <h3 className="display" style={{ fontSize: 20, margin: '0 0 12px' }}>
          Sobre el rol
        </h3>
        <p style={{ fontSize: 15.5, lineHeight: 1.65, color: '#4f4d47', margin: '0 0 24px', textWrap: 'pretty', whiteSpace: 'pre-line' }}>
          {job.description.length > 2200 ? `${job.description.slice(0, 2200)}…` : job.description}
        </p>

        {job.stackTags.length > 0 && (
          <>
            <h3 className="display" style={{ fontSize: 20, margin: '0 0 12px' }}>
              Stack requerido
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 34 }}>
              {job.stackTags.map((tech) => (
                <span key={tech} className="mono-tag" style={{ fontSize: 13, padding: '6px 12px' }}>
                  {tech}
                </span>
              ))}
            </div>
          </>
        )}

        <div style={{ display: 'flex', gap: 13, alignItems: 'center', flexWrap: 'wrap', paddingTop: 22, borderTop: '1px solid var(--border-soft)' }}>
          <Link href={`/matches/${job.id}/prep`} className="btn btn-accent" style={{ fontSize: 16, padding: '15px 26px' }}>
            Preparar entrevista →
          </Link>
          <a href={job.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 14.5, color: 'var(--muted)' }}>
            Ver posting original ↗
          </a>
        </div>
      </div>
    </div>
  );
}
