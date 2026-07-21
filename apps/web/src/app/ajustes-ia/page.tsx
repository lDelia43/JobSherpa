'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AiConfigDto, AiProvider } from '@jobsherpa/shared';
import { api } from '@/lib/api';
import { track } from '@/lib/track';
import { Check } from '@/components/Check';
import { PageTracker } from '@/components/PageTracker';

type Choice = AiProvider | 'free';

const PROVIDERS: { id: Choice; name: string; desc: string; free?: boolean }[] = [
  { id: 'claude', name: 'Claude (Anthropic)', desc: 'Tu API key de console.anthropic.com' },
  { id: 'openai', name: 'OpenAI', desc: 'Tu API key de platform.openai.com' },
  { id: 'compatible', name: 'Endpoint compatible', desc: 'Cualquier API con formato OpenAI (OpenRouter, Groq…)' },
  { id: 'free', name: 'Tier gratuito', desc: 'Usá la key de la plataforma, con límite de generaciones', free: true },
];

export default function AjustesIaPage() {
  const router = useRouter();
  const [config, setConfig] = useState<AiConfigDto | null>(null);
  const [choice, setChoice] = useState<Choice>('claude');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<AiConfigDto>('/ai-config')
      .then((c) => {
        setConfig(c);
        if (c.provider) setChoice(c.provider);
        else if (c.freeTierAvailable) setChoice('free');
        if (c.baseUrl) setBaseUrl(c.baseUrl);
      })
      .catch(() => {});
  }, []);

  const needsKey = choice !== 'free';

  const save = async () => {
    setError(null);
    if (choice === 'free') {
      track('ai_config_saved', 'ai-config');
      router.push('/matches');
      return;
    }
    if (!apiKey.trim() && !config?.hasKey) {
      setError('Pegá tu API key para guardar la configuración.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api<AiConfigDto>('/ai-config', {
        method: 'PUT',
        body: JSON.stringify({
          provider: choice,
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          ...(choice === 'compatible' && baseUrl.trim() ? { baseUrl: baseUrl.trim() } : {}),
        }),
      });
      setConfig(updated);
      setApiKey('');
      setSaved(true);
      track('ai_config_saved', 'ai-config');
      setTimeout(() => router.push('/matches'), 700);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageTracker module="ai-config" />
      <div className="page">
        <p className="kicker">Ajustes · Proveedor de IA</p>
        <h1 className="page-title">Elegí tu motor de IA</h1>
        <p className="page-lead" style={{ marginBottom: 32 }}>
          Usamos IA para preparar tus entrevistas. Traé tu propia API key, o usá el tier gratuito con la nuestra.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 26 }} role="radiogroup" aria-label="Proveedor de IA">
          {PROVIDERS.map((p) => {
            const active = choice === p.id;
            const freeDisabled = p.id === 'free' && config !== null && !config.freeTierAvailable;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={freeDisabled}
                onClick={() => {
                  setChoice(p.id);
                  setSaved(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  textAlign: 'left',
                  padding: '16px 18px',
                  background: active ? 'var(--primary-soft)' : 'var(--surface)',
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 14,
                  cursor: freeDisabled ? 'not-allowed' : 'pointer',
                  opacity: freeDisabled ? 0.55 : 1,
                  transition: 'border-color .15s',
                }}
              >
                <span
                  aria-hidden
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    border: `2px solid ${active ? 'var(--primary)' : 'var(--border-input)'}`,
                    background: active ? 'var(--primary)' : 'transparent',
                    boxShadow: active ? 'inset 0 0 0 3px var(--primary-soft)' : 'none',
                    flexShrink: 0,
                  }}
                />
                <span style={{ flex: 1 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: 16, marginBottom: 2, color: 'var(--text)' }}>
                    {p.name}
                    {p.id !== 'free' && config?.provider === p.id && config.hasKey && (
                      <span style={{ marginLeft: 9, fontWeight: 400, fontSize: 13, color: 'var(--primary-text)' }}>
                        key guardada {config.keyHint}
                      </span>
                    )}
                  </span>
                  <span style={{ display: 'block', fontSize: 13.5, color: 'var(--muted)' }}>
                    {p.id === 'free' && freeDisabled
                      ? config && config.freeTierUsed >= config.freeTierLimit
                        ? 'Límite del tier gratuito alcanzado'
                        : 'No disponible por ahora — cargá tu propia key'
                      : p.desc}
                  </span>
                </span>
                {p.free && !freeDisabled && (
                  <span className="mono-tag mono-tag-green" style={{ fontSize: 11.5 }}>
                    GRATIS
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {needsKey && (
          <div className="fade-in" style={{ marginBottom: 26 }}>
            <label className="field-label" htmlFor="api-key-input">
              Tu API key
              {config?.hasKey && config.provider === choice && (
                <span style={{ fontWeight: 400, color: 'var(--muted-2)' }}> · ya hay una guardada, pegá otra solo si querés reemplazarla</span>
              )}
            </label>
            <div className="input-wrap">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#8B8880" strokeWidth="1.8" aria-hidden>
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              <input
                id="api-key-input"
                type="password"
                value={apiKey}
                placeholder={config?.hasKey && config.provider === choice ? `guardada ${config.keyHint}` : 'sk-…'}
                style={{ fontFamily: 'var(--font-mono)' }}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            {choice === 'compatible' && (
              <div style={{ marginTop: 14 }}>
                <label className="field-label" htmlFor="base-url-input" style={{ marginBottom: 10 }}>
                  Base URL del endpoint
                </label>
                <div className="input-wrap">
                  <input
                    id="base-url-input"
                    value={baseUrl}
                    placeholder="https://openrouter.ai/api/v1"
                    style={{ fontFamily: 'var(--font-mono)' }}
                    onChange={(e) => setBaseUrl(e.target.value)}
                  />
                </div>
              </div>
            )}
            <p style={{ fontSize: 13, color: 'var(--muted-2)', margin: '10px 0 0', display: 'flex', alignItems: 'center', gap: 6, lineHeight: 1.4 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8FA692" strokeWidth="2" aria-hidden>
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              Se guarda encriptada. Nunca la mostramos de nuevo ni la exponemos al frontend.
            </p>
          </div>
        )}

        {error && (
          <div className="error-box" style={{ marginBottom: 18 }} role="alert">
            {error}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-accent" onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar y ver matches'}
          </button>
          {saved && (
            <span className="check-line fade-in">
              <Check size={16} />
              Configuración guardada
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
