import { Injectable, NotFoundException } from '@nestjs/common';
import { Job } from '@prisma/client';
import { JobDto, JobSource, MatchDto, MatchFilters, Seniority } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { EmbeddingsService } from './embeddings.service';

const SENIORITY_LABELS: Record<Seniority, string> = {
  junior: 'Junior',
  ssr: 'Semi-Senior',
  senior: 'Senior',
};

@Injectable()
export class MatchingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingsService,
  ) {}

  private toDto(job: Job): JobDto {
    return {
      id: job.id,
      source: job.source as JobSource,
      title: job.title,
      company: job.company,
      description: job.description,
      location: job.location,
      remote: job.remote,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      url: job.url,
      postedAt: job.postedAt?.toISOString() ?? null,
      stackTags: job.stackTags,
      seniorityTag: (job.seniorityTag as Seniority | null) ?? null,
    };
  }

  /**
   * Score determinístico (fallback sin embeddings, y componente del score con
   * ellos): overlap de stack + alineación de seniority + modalidad.
   */
  private overlapScore(
    job: Job,
    skills: string[],
    seniority: Seniority,
    wantsRemote: boolean,
  ): { score: number; matched: string[] } {
    const skillSet = new Set(skills.map((s) => s.toLowerCase()));
    const matched = job.stackTags.filter((t) => skillSet.has(t.toLowerCase()));
    const denom = Math.max(1, Math.min(skills.length, Math.max(job.stackTags.length, 3)));
    const stackScore = Math.min(1, matched.length / denom) * 55;

    let seniorityScore = 6; // desconocido: neutro bajo
    if (job.seniorityTag === seniority) seniorityScore = 20;
    else if (job.seniorityTag) seniorityScore = 4;

    let modalityScore = 10;
    if (wantsRemote && job.remote) modalityScore = 20;
    else if (wantsRemote && !job.remote) modalityScore = 2;
    else if (!wantsRemote && !job.remote) modalityScore = 18;

    const score = Math.round(Math.min(98, 5 + stackScore + seniorityScore + modalityScore));
    return { score, matched };
  }

  private buildReasons(job: Job, matched: string[], seniority: Seniority, wantsRemote: boolean): string[] {
    const reasons: string[] = [];
    if (matched.length >= 2) {
      reasons.push(
        `Tu stack (${matched.slice(0, 3).join(' + ')}) coincide con ${matched.length} de ${Math.max(job.stackTags.length, matched.length)} tecnologías del posting`,
      );
    } else if (matched.length === 1) {
      reasons.push(`Trabajás con ${matched[0]}, una tecnología central de este rol`);
    }
    if (job.seniorityTag === seniority) {
      reasons.push(`Seniority alineado: buscan ${SENIORITY_LABELS[seniority]}, igual que tu perfil`);
    }
    if (job.remote && wantsRemote) {
      reasons.push('Es remoto, tu modalidad preferida');
    } else if (!job.remote && wantsRemote) {
      reasons.push(`Requiere presencialidad en ${job.location ?? 'su oficina'} — revisá si te sirve`);
    }
    if (job.salaryMin || job.salaryMax) {
      reasons.push('El posting publica el rango salarial — menos incertidumbre al negociar');
    }
    if (!reasons.length) {
      reasons.push('Match parcial: puede servirte para ampliar el radar más allá de tu stack principal');
    }
    return reasons.slice(0, 3);
  }

  async getMatches(userId: string, filters: MatchFilters): Promise<{ matches: MatchDto[]; total: number }> {
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) return { matches: [], total: 0 };

    // Filtros duros (req. 4)
    const where: Record<string, unknown> = {};
    if (filters.remote === 'remote') where.remote = true;
    if (filters.remote === 'presencial') where.remote = false;
    if (filters.seniority !== 'all') {
      where.OR = [{ seniorityTag: filters.seniority }, { seniorityTag: null }];
    }

    const jobs = await this.prisma.job.findMany({ where, take: 500 });
    const wantsRemote = profile.modality === 'remote';
    const simMap = await this.embeddings.similarityMap(userId).catch(() => null);

    const scored = jobs.map((job) => {
      const { score: overlap, matched } = this.overlapScore(
        job,
        profile.skills,
        profile.seniority,
        wantsRemote,
      );
      // Con embeddings: 60% semántico + 40% determinístico. Sin: 100% determinístico.
      const sim = simMap?.get(job.id);
      const score = sim != null ? Math.round(Math.min(98, sim * 100 * 0.6 + overlap * 0.4)) : overlap;
      return {
        job: this.toDto(job),
        match: score,
        reasons: this.buildReasons(job, matched, profile.seniority, wantsRemote),
      };
    });

    scored.sort((a, b) => b.match - a.match);
    const matches = scored.filter((m) => m.match >= 25).slice(0, 40);
    return { matches, total: matches.length };
  }

  async getMatch(userId: string, jobId: string): Promise<MatchDto> {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Vacante no encontrada');
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) {
      return { job: this.toDto(job), match: 0, reasons: ['Cargá tu perfil para ver por qué matchea con vos'] };
    }
    const wantsRemote = profile.modality === 'remote';
    const { score, matched } = this.overlapScore(job, profile.skills, profile.seniority, wantsRemote);
    return {
      job: this.toDto(job),
      match: score,
      reasons: this.buildReasons(job, matched, profile.seniority, wantsRemote),
    };
  }
}
