import { Logger } from '@nestjs/common';
import { NormalizedJob, stripHtml } from '../normalize';

interface LeverPosting {
  id: string;
  text: string;
  createdAt?: number;
  hostedUrl: string;
  categories?: { location?: string; commitment?: string; team?: string };
  descriptionPlain?: string;
  description?: string;
  workplaceType?: string;
  salaryRange?: { min?: number; max?: number };
}

const logger = new Logger('LeverSource');

/** Endpoint público de postings de Lever (fuente permitida, sección 5). Sin key. */
export async function fetchLeverJobs(companies: string[]): Promise<NormalizedJob[]> {
  const jobs: NormalizedJob[] = [];
  for (const company of companies) {
    try {
      const res = await fetch(`https://api.lever.co/v0/postings/${company}?mode=json`);
      if (!res.ok) {
        logger.warn(`Empresa "${company}" respondió ${res.status} — se saltea`);
        continue;
      }
      const data = (await res.json()) as LeverPosting[];
      for (const p of data) {
        jobs.push({
          externalId: p.id,
          source: 'lever',
          title: p.text,
          company,
          description: p.descriptionPlain ?? stripHtml(p.description ?? ''),
          location: p.categories?.location ?? null,
          remote: p.workplaceType === 'remote',
          salaryMin: p.salaryRange?.min ?? null,
          salaryMax: p.salaryRange?.max ?? null,
          url: p.hostedUrl,
          postedAt: p.createdAt ? new Date(p.createdAt) : null,
        });
      }
    } catch (err) {
      logger.warn(`Error consultando empresa "${company}": ${(err as Error).message}`);
    }
  }
  return jobs;
}
