import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { GithubSignalDto } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';

interface GithubRepo {
  language: string | null;
  pushed_at: string | null;
  fork: boolean;
}

/**
 * Señal de actividad real desde datos PÚBLICOS de GitHub (req. 8).
 * Sin OAuth: solo lectura anónima de la REST API — nunca tocamos repos privados.
 * GITHUB_TOKEN (opcional) solo sube el rate limit de 60/h a 5000/h.
 */
@Injectable()
export class GithubService {
  constructor(private readonly prisma: PrismaService) {}

  private headers(): Record<string, string> {
    const headers: Record<string, string> = {
      accept: 'application/vnd.github+json',
      'user-agent': 'jobsherpa-mvp',
    };
    if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    return headers;
  }

  private async fetchJson<T>(url: string): Promise<T> {
    const res = await fetch(url, { headers: this.headers() });
    if (res.status === 404) throw new NotFoundException('Ese usuario de GitHub no existe');
    if (res.status === 403 || res.status === 429) {
      throw new BadGatewayException('GitHub limitó las consultas por ahora. Probá de nuevo en unos minutos.');
    }
    if (!res.ok) throw new BadGatewayException(`GitHub respondió ${res.status}`);
    return res.json() as Promise<T>;
  }

  async analyze(userId: string, username: string): Promise<GithubSignalDto> {
    const clean = username.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').split('/')[0];
    if (!clean) throw new NotFoundException('Ingresá un usuario de GitHub válido');

    const user = await this.fetchJson<{ public_repos: number }>(`https://api.github.com/users/${clean}`);
    const repos = await this.fetchJson<GithubRepo[]>(
      `https://api.github.com/users/${clean}/repos?per_page=100&sort=pushed`,
    );
    const events = await this.fetchJson<{ created_at: string }[]>(
      `https://api.github.com/users/${clean}/events/public?per_page=100`,
    ).catch(() => [] as { created_at: string }[]);

    // Lenguajes principales: distribución por repos propios (no forks)
    const own = repos.filter((r) => !r.fork && r.language);
    const counts = new Map<string, number>();
    for (const r of own) counts.set(r.language as string, (counts.get(r.language as string) ?? 0) + 1);
    const totalCounted = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
    const mainLanguages = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, n]) => ({ name, percent: Math.round((n / totalCounted) * 100) }));

    // Consistencia: semanas ISO distintas con actividad pública en el último año
    const yearAgo = Date.now() - 365 * 24 * 3600 * 1000;
    const weeks = new Set<string>();
    const addWeek = (iso: string | null) => {
      if (!iso) return;
      const d = new Date(iso);
      if (d.getTime() < yearAgo) return;
      const onejan = new Date(d.getFullYear(), 0, 1);
      const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
      weeks.add(`${d.getFullYear()}-${week}`);
    };
    for (const e of events) addWeek(e.created_at);
    for (const r of repos) addWeek(r.pushed_at);
    const activeWeeks = Math.min(52, weeks.size);

    await this.prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });
    const saved = await this.prisma.githubSignal.upsert({
      where: { userId },
      update: { username: clean, mainLanguages, publicRepoCount: user.public_repos, activeWeeks, lastAnalyzedAt: new Date() },
      create: { userId, username: clean, mainLanguages, publicRepoCount: user.public_repos, activeWeeks },
    });

    return {
      username: clean,
      mainLanguages,
      publicRepoCount: user.public_repos,
      activeWeeks,
      lastAnalyzedAt: saved.lastAnalyzedAt.toISOString(),
    };
  }

  async getSignal(userId: string): Promise<GithubSignalDto | null> {
    const signal = await this.prisma.githubSignal.findUnique({ where: { userId } });
    if (!signal) return null;
    return {
      username: signal.username,
      mainLanguages: signal.mainLanguages as { name: string; percent: number }[],
      publicRepoCount: signal.publicRepoCount,
      activeWeeks: signal.activeWeeks,
      lastAnalyzedAt: signal.lastAnalyzedAt.toISOString(),
    };
  }
}
