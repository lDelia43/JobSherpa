import { AiProvider } from '@jobsherpa/shared';

export interface LlmConfig {
  provider: AiProvider;
  apiKey: string;
  baseUrl?: string | null;
  model?: string | null;
}

const DEFAULT_MODELS: Record<AiProvider, string> = {
  claude: 'claude-sonnet-5',
  openai: 'gpt-4o-mini',
  compatible: 'gpt-4o-mini',
};

/**
 * Cliente unificado BYOK: Anthropic Messages API para "claude", formato
 * OpenAI chat/completions para "openai" y cualquier endpoint "compatible".
 */
export async function llmComplete(config: LlmConfig, system: string, user: string): Promise<string> {
  const model = config.model || DEFAULT_MODELS[config.provider];

  if (config.provider === 'claude') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 3000,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`El proveedor de IA respondió ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = (await res.json()) as { content: { type: string; text?: string }[] };
    return data.content.filter((c) => c.type === 'text').map((c) => c.text ?? '').join('');
  }

  const base = (config.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 3000,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`El proveedor de IA respondió ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as { choices: { message: { content: string } }[] };
  return data.choices[0]?.message?.content ?? '';
}
