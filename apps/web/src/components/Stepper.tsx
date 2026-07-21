'use client';

import Link from 'next/link';
import { Fragment } from 'react';

const STEPS = [
  { key: 'profile', label: 'Perfil', href: '/perfil' },
  { key: 'verify', label: 'Skill', href: '/verificar' },
  { key: 'matches', label: 'Matches', href: '/matches' },
  { key: 'prep', label: 'Prep', href: '/matches' },
] as const;

export type StepKey = (typeof STEPS)[number]['key'];

/** Sendero: el hilo que conecta perfil → skill → matches → prep (sección 10.5). */
export function Stepper({ current }: { current: StepKey }) {
  const currentIdx = STEPS.findIndex((s) => s.key === current);
  return (
    <nav className="stepper" aria-label="Pasos del camino">
      <div className="stepper-track">
        {STEPS.map((step, i) => {
          const done = i < currentIdx;
          const isCurrent = i === currentIdx;
          return (
            <Fragment key={step.key}>
              {i > 0 && <div className={`step-connector${i <= currentIdx ? ' done' : ''}`} aria-hidden />}
              <Link
                href={step.href}
                className={`step${done ? ' done' : ''}${isCurrent ? ' current' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="step-dot">
                  {done && (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FBF9F2" strokeWidth="3.2" aria-hidden>
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  )}
                </span>
                <span className="step-label">{step.label}</span>
              </Link>
            </Fragment>
          );
        })}
      </div>
    </nav>
  );
}
