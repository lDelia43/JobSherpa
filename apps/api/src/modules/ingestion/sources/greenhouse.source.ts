import { Logger } from '@nestjs/common';
import { NormalizedJob, stripHtml } from '../normalize';

interface GreenhouseJob {
  id: number;
  title: string;
  updated_at?: string;
  location?: { name?: string };
  content?: string;
  absolute_url: string;
  company_name?: string;
}

const logger = new Logger('GreenhouseSource');

/**
 * Endpoint público de Greenhouse pensado para consumo automatizado
 * (fuente permitida según sección 5 del doc). No requiere API key.
 */
export async function fetchGreenhouseJobs(boards: string[]): Promise<NormalizedJob[]> {
  const jobs: NormalizedJob[] = [];
  for (const board of boards) {
    try {
      const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`);
      if (!res.ok) {
        logger.warn(`Board "${board}" respondió ${res.status} — se saltea`);
        continue;
      }
      const data = (await res.json()) as { jobs?: GreenhouseJob[] };
      for (const j of data.jobs ?? []) {
        jobs.push({
          externalId: String(j.id),
          source: 'greenhouse',
          title: j.title,
          company: j.company_name ?? board,
          description: stripHtml(j.content ?? ''),
          location: j.location?.name ?? null,
          remote: false, // se recalcula en la normalización final
          salaryMin: null,
          salaryMax: null,
          url: j.absolute_url,
          postedAt: j.updated_at ? new Date(j.updated_at) : null,
        });
      }
    } catch (err) {
      logger.warn(`Error consultando board "${board}": ${(err as Error).message}`);
    }
  }
  return jobs;
}
