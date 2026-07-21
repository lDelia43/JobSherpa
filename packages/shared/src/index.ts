import { z } from 'zod';

// ── Enums ────────────────────────────────────────────────────────

export const SENIORITIES = ['junior', 'ssr', 'senior'] as const;
export type Seniority = (typeof SENIORITIES)[number];

export const MODALITIES = ['remote', 'hybrid', 'onsite'] as const;
export type Modality = (typeof MODALITIES)[number];

export const AI_PROVIDERS = ['claude', 'openai', 'compatible'] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export const JOB_SOURCES = ['adzuna', 'greenhouse', 'lever', 'seed'] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

// ── Perfil ───────────────────────────────────────────────────────

export const profileSchema = z.object({
  skills: z.array(z.string().min(1).max(40)).min(1).max(30),
  seniority: z.enum(SENIORITIES),
  modality: z.enum(MODALITIES),
  location: z.string().max(120).optional().nullable(),
  githubUsername: z.string().max(80).optional().nullable(),
  cvText: z.string().max(20_000).optional().nullable(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export interface ProfileDto extends ProfileInput {
  userId: string;
  updatedAt: string;
}

// ── Vacantes / matches ───────────────────────────────────────────

export interface JobDto {
  id: string;
  source: JobSource;
  title: string;
  company: string;
  description: string;
  location: string | null;
  remote: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  url: string;
  postedAt: string | null;
  stackTags: string[];
  seniorityTag: Seniority | null;
}

export interface MatchDto {
  job: JobDto;
  match: number; // 0-100
  reasons: string[];
}

export const matchFiltersSchema = z.object({
  remote: z.enum(['all', 'remote', 'presencial']).default('all'),
  seniority: z.enum(['all', ...SENIORITIES]).default('all'),
});
export type MatchFilters = z.infer<typeof matchFiltersSchema>;

// ── Config de IA (BYOK) ──────────────────────────────────────────

export const aiConfigInputSchema = z.object({
  provider: z.enum(AI_PROVIDERS),
  apiKey: z.string().min(8).max(500).optional(),
  baseUrl: z.string().url().max(300).optional(),
  model: z.string().max(120).optional(),
});
export type AiConfigInput = z.infer<typeof aiConfigInputSchema>;

export interface AiConfigDto {
  provider: AiProvider | null;
  hasKey: boolean;
  keyHint: string | null; // últimos 4 caracteres
  baseUrl: string | null;
  model: string | null;
  freeTierUsed: number;
  freeTierLimit: number;
  freeTierAvailable: boolean;
}

// ── Prep de entrevista ───────────────────────────────────────────

export const prepTopicSchema = z.object({
  title: z.string(),
  detail: z.string(),
});
export const prepQuestionSchema = z.object({
  tag: z.string(), // p. ej. "técnica", "diseño", "behavioral"
  text: z.string(),
});
export const prepResultSchema = z.object({
  topics: z.array(prepTopicSchema).min(3).max(10),
  questions: z.array(prepQuestionSchema).min(4).max(15),
});
export type PrepResultData = z.infer<typeof prepResultSchema>;

export interface PrepDto extends PrepResultData {
  jobId: string;
  createdAt: string;
  cached: boolean;
}

// ── Señal de GitHub ──────────────────────────────────────────────

export interface GithubSignalDto {
  username: string;
  mainLanguages: { name: string; percent: number }[];
  publicRepoCount: number;
  /** semanas con actividad pública en el último año (0-52) */
  activeWeeks: number;
  lastAnalyzedAt: string;
}

// ── Retos técnicos ───────────────────────────────────────────────

export interface ChallengeDto {
  id: string;
  stack: string;
  language: string;
  title: string;
  prompt: string;
  starterCode: string;
}

export interface ChallengeAttemptDto {
  id: string;
  challengeId: string;
  passed: boolean;
  score: number;
  detail: { name: string; passed: boolean }[];
  submittedAt: string;
}

// ── Analytics ────────────────────────────────────────────────────

export const ANALYTICS_MODULES = ['landing', 'profile', 'verify', 'ai-config', 'matches', 'prep'] as const;
export const analyticsEventSchema = z.object({
  anonId: z.string().uuid(),
  event: z.string().min(1).max(80),
  module: z.enum(ANALYTICS_MODULES),
});
export type AnalyticsEventInput = z.infer<typeof analyticsEventSchema>;
