import { Seniority } from '@jobsherpa/shared';

export interface NormalizedJob {
  externalId: string;
  source: string;
  title: string;
  company: string;
  description: string;
  location: string | null;
  remote: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  url: string;
  postedAt: Date | null;
}

/** Diccionario de tecnologías reconocibles en título + descripción. */
const TECH_DICTIONARY: Record<string, RegExp> = {
  'Node.js': /\bnode(\.js)?\b/i,
  TypeScript: /\btypescript\b|\bts\b(?![a-z])/i,
  JavaScript: /\bjavascript\b/i,
  React: /\breact(?!\s*native)\b/i,
  'React Native': /\breact\s*native\b/i,
  'Next.js': /\bnext\.?js\b/i,
  NestJS: /\bnest\.?js\b/i,
  Python: /\bpython\b/i,
  Django: /\bdjango\b/i,
  Go: /\bgolang\b|\bgo\b(?=[\s,./)]|$)/,
  Java: /\bjava\b(?!script)/i,
  Kotlin: /\bkotlin\b/i,
  Swift: /\bswift\b/i,
  Ruby: /\bruby\b|\brails\b/i,
  PHP: /\bphp\b|\blaravel\b/i,
  'C#': /\bc#\b|\.net\b/i,
  Rust: /\brust\b/i,
  PostgreSQL: /\bpostgres(ql)?\b/i,
  MySQL: /\bmysql\b/i,
  MongoDB: /\bmongo(db)?\b/i,
  Redis: /\bredis\b/i,
  GraphQL: /\bgraphql\b/i,
  AWS: /\baws\b|\bamazon web services\b/i,
  GCP: /\bgcp\b|\bgoogle cloud\b/i,
  Azure: /\bazure\b/i,
  Docker: /\bdocker\b/i,
  Kubernetes: /\bkubernetes\b|\bk8s\b/i,
  Terraform: /\bterraform\b/i,
  Tailwind: /\btailwind\b/i,
  Vue: /\bvue(\.js)?\b/i,
  Angular: /\bangular\b/i,
};

export function detectStackTags(text: string): string[] {
  return Object.entries(TECH_DICTIONARY)
    .filter(([, re]) => re.test(text))
    .map(([name]) => name);
}

export function detectSeniority(text: string): Seniority | null {
  const t = text.toLowerCase();
  if (/\b(jr|junior|trainee|entry.level|intern)\b/.test(t)) return 'junior';
  if (/\b(ssr|semi.senior|semi senior|mid.level|midlevel|mid\b|pleno)\b/.test(t)) return 'ssr';
  if (/\b(sr|senior|staff|principal|lead)\b/.test(t)) return 'senior';
  return null;
}

export function detectRemote(title: string, location: string | null, description: string): boolean {
  const t = `${title} ${location ?? ''}`.toLowerCase();
  if (/\bremote\b|\bremoto\b|\banywhere\b|\bwork from home\b/.test(t)) return true;
  return /\b(fully|100%)\s*remote\b|\btrabajo remoto\b/i.test(description);
}

/** Texto plano a partir de descripciones HTML de las fuentes. */
export function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>(?=.)/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
