'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Modality, ProfileDto, Seniority } from '@jobsherpa/shared';
import { api } from '@/lib/api';
import { track } from '@/lib/track';
import { Stepper } from '@/components/Stepper';
import { Check, GithubIcon } from '@/components/Check';
import { PageTracker } from '@/components/PageTracker';

const ALL_SKILLS = [
  'Node.js',
  'TypeScript',
  'React',
  'Next.js',
  'NestJS',
  'PostgreSQL',
  'Python',
  'Go',
  'AWS',
  'Docker',
  'GraphQL',
  'React Native',
];

const SENIORITY_OPTIONS: { value: Seniority; label: string }[] = [
  { value: 'junior', label: 'Junior' },
  { value: 'ssr', label: 'Semi-Senior' },
  { value: 'senior', label: 'Senior' },
];

const MODALITY_OPTIONS: { value: Modality; label: string }[] = [
  { value: 'remote', label: 'Remoto' },
  { value: 'hybrid', label: 'Híbrido' },
  { value: 'onsite', label: 'Presencial' },
];

export default function PerfilPage() {
  const router = useRouter();
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [seniority, setSeniority] = useState<Seniority>('ssr');
  const [modality, setModality] = useState<Modality>('remote');
  const [github, setGithub] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasExisting, setHasExisting] = useState(false);

  useEffect(() => {
    api<{ profile: ProfileDto | null }>('/profile')
      .then(({ profile }) => {
        if (!profile) return;
        setSkills(profile.skills);
        setSeniority(profile.seniority);
        setModality(profile.modality);
        setGithub(profile.githubUsername ?? '');
        setHasExisting(true);
      })
      .catch(() => {
        /* sin perfil todavía: estado limpio */
      });
  }, []);

  const toggleSkill = (skill: string) => {
    setSaved(false);
    setSkills((prev) => (prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]));
  };

  const addCustomSkill = () => {
    const s = customSkill.trim();
    if (s && !skills.includes(s)) setSkills((prev) => [...prev, s]);
    setCustomSkill('');
  };

  const save = async () => {
    setError(null);
    if (!skills.length) {
      setError('Elegí al menos una tecnología de tu stack para poder buscar tus matches.');
      return;
    }
    setSaving(true);
    try {
      await api('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          skills,
          seniority,
          modality,
          githubUsername: github.trim() || null,
        }),
      });
      setSaved(true);
      setHasExisting(true);
      track('profile_saved', 'profile');
      setTimeout(() => router.push('/verificar'), 700);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const deleteAll = async () => {
    if (!confirm('¿Borrar tu perfil y todos tus datos asociados? Esta acción no se puede deshacer.')) return;
    try {
      await api('/profile', { method: 'DELETE' });
      localStorage.removeItem('jobsherpa_uid');
      router.push('/');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div>
      <PageTracker module="profile" />
      <Stepper current="profile" />
      <div className="page">
        <p className="kicker">Paso 01 · Tu perfil</p>
        <h1 className="page-title">Contanos quién sos como dev</h1>
        <p className="page-lead">
          Solo lo necesario para encontrar tus matches. Lo podés editar o borrar cuando quieras — te toma menos de dos
          minutos.
        </p>

        <div style={{ marginBottom: 28 }}>
          <label className="field-label">Tu stack y skills</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
            {ALL_SKILLS.map((skill) => (
              <button
                key={skill}
                type="button"
                className={`chip${skills.includes(skill) ? ' active' : ''}`}
                aria-pressed={skills.includes(skill)}
                onClick={() => toggleSkill(skill)}
              >
                {skill}
              </button>
            ))}
            {skills
              .filter((s) => !ALL_SKILLS.includes(s))
              .map((skill) => (
                <button
                  key={skill}
                  type="button"
                  className="chip active"
                  aria-pressed
                  onClick={() => toggleSkill(skill)}
                >
                  {skill} ×
                </button>
              ))}
          </div>
          <div style={{ display: 'flex', gap: 9, marginTop: 12, maxWidth: 340 }}>
            <div className="input-wrap" style={{ flex: 1 }}>
              <input
                value={customSkill}
                placeholder="Otra tecnología…"
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomSkill()}
                aria-label="Agregar otra tecnología"
              />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={addCustomSkill}>
              Agregar
            </button>
          </div>
        </div>

        <div className="two-col" style={{ marginBottom: 28 }}>
          <div>
            <label className="field-label">Seniority</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {SENIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`option-btn${seniority === opt.value ? ' active' : ''}`}
                  aria-pressed={seniority === opt.value}
                  onClick={() => setSeniority(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="field-label">Modalidad</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {MODALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`option-btn${modality === opt.value ? ' active' : ''}`}
                  aria-pressed={modality === opt.value}
                  onClick={() => setModality(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 28 }}>
          <label className="field-label" htmlFor="github-input">
            GitHub <span style={{ fontWeight: 400, color: 'var(--muted-2)' }}>· opcional</span>
          </label>
          <div className="input-wrap">
            <GithubIcon />
            <input
              id="github-input"
              value={github}
              placeholder="github.com/tu-usuario"
              onChange={(e) => setGithub(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="error-box" style={{ marginBottom: 18 }} role="alert">
            {error}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-accent" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar perfil y seguir'}
          </button>
          {saved && (
            <span className="check-line fade-in">
              <Check size={16} />
              Perfil guardado
            </span>
          )}
        </div>

        {hasExisting && (
          <div style={{ marginTop: 44, paddingTop: 18, borderTop: '1px solid var(--border-soft)' }}>
            <button type="button" className="btn-ghost" onClick={deleteAll}>
              Eliminar mi perfil y todos mis datos
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
