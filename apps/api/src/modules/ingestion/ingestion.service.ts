import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import { EmbeddingsService } from '../matching/embeddings.service';
import { detectRemote, detectSeniority, detectStackTags, NormalizedJob } from './normalize';
import { fetchGreenhouseJobs } from './sources/greenhouse.source';
import { fetchLeverJobs } from './sources/lever.source';
import { fetchAdzunaJobs } from './sources/adzuna.source';

export interface IngestionSummary {
  fetched: number;
  upserted: number;
  bySource: Record<string, number>;
  startedAt: string;
  finishedAt: string;
}

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingsService,
  ) {}

  /**
   * Ingesta centralizada (req. 2): solo este worker consulta las fuentes,
   * nunca requests en vivo disparados por usuarios.
   */
  @Cron(process.env.INGESTION_CRON ?? '0 */3 * * *')
  async scheduledRun() {
    await this.run();
  }

  async run(): Promise<IngestionSummary> {
    if (this.running) {
      this.logger.warn('Ingesta ya en curso — se ignora la corrida');
      return { fetched: 0, upserted: 0, bySource: {}, startedAt: '', finishedAt: '' };
    }
    this.running = true;
    const startedAt = new Date().toISOString();
    try {
      const boards = (process.env.GREENHOUSE_BOARDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
      const companies = (process.env.LEVER_COMPANIES ?? '').split(',').map((s) => s.trim()).filter(Boolean);

      const batches: NormalizedJob[][] = [];
      if (boards.length) batches.push(await fetchGreenhouseJobs(boards));
      if (companies.length) batches.push(await fetchLeverJobs(companies));

      const adzunaId = process.env.ADZUNA_APP_ID;
      const adzunaKey = process.env.ADZUNA_APP_KEY;
      if (adzunaId && adzunaKey) {
        batches.push(await fetchAdzunaJobs(adzunaId, adzunaKey));
      } else {
        this.logger.log('Adzuna sin credenciales — fuente salteada');
      }

      const all = batches.flat();
      const bySource: Record<string, number> = {};
      let upserted = 0;

      for (const job of all) {
        const text = `${job.title}\n${job.description}`;
        const stackTags = detectStackTags(text);
        const seniorityTag = detectSeniority(job.title) ?? detectSeniority(job.description);
        const remote = job.remote || detectRemote(job.title, job.location, job.description);
        const data = {
          title: job.title,
          company: job.company,
          description: job.description.slice(0, 20_000),
          location: job.location,
          remote,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          url: job.url,
          postedAt: job.postedAt,
          stackTags,
          seniorityTag,
        };
        // Upsert por (source, externalId): correr dos veces no duplica filas (req. 3)
        await this.prisma.job.upsert({
          where: { source_externalId: { source: job.source, externalId: job.externalId } },
          update: data,
          create: { source: job.source, externalId: job.externalId, ...data },
        });
        bySource[job.source] = (bySource[job.source] ?? 0) + 1;
        upserted++;
      }

      // Embeddings solo si hay key de plataforma; si no, el matching usa el fallback por overlap
      await this.embeddings.embedPendingJobs().catch((err) => {
        this.logger.warn(`Embeddings salteados: ${(err as Error).message}`);
      });

      const summary: IngestionSummary = {
        fetched: all.length,
        upserted,
        bySource,
        startedAt,
        finishedAt: new Date().toISOString(),
      };
      this.logger.log(`Ingesta terminada: ${JSON.stringify(summary.bySource)} (${upserted} upserts)`);
      return summary;
    } finally {
      this.running = false;
    }
  }
}
