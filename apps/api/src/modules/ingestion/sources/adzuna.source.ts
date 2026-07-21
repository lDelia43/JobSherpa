import { Logger } from '@nestjs/common';
import { NormalizedJob } from '../normalize';

interface AdzunaJob {
  id: string;
  title: string;
  description: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  salary_min?: number;
  salary_max?: number;
  redirect_url: string;
  created?: string;
}

const logger = new Logger('AdzunaSource');

/**
 * API oficial de Adzuna con rate limit conocido (fuente permitida, sección 5).
 * Solo corre si hay ADZUNA_APP_ID / ADZUNA_APP_KEY configuradas.
 */
export async function fetchAdzunaJobs(appId: string, appKey: string): Promise<NormalizedJob[]> {
  const jobs: NormalizedJob[] = [];
  // Adzuna no tiene país "Argentina" — usamos el corpus remoto de mercados con teletrabajo hacia LatAm
  const queries = [
    { country: 'us', what: 'software developer remote latin america' },
    { country: 'us', what: 'software engineer remote latam' },
  ];
  for (const q of queries) {
    try {
      const url = new URL(`https://api.adzuna.com/v1/api/jobs/${q.country}/search/1`);
      url.searchParams.set('app_id', appId);
      url.searchParams.set('app_key', appKey);
      url.searchParams.set('what', q.what);
      url.searchParams.set('results_per_page', '50');
      url.searchParams.set('content-type', 'application/json');
      const res = await fetch(url);
      if (!res.ok) {
        logger.warn(`Adzuna respondió ${res.status} para "${q.what}" — se saltea`);
        continue;
      }
      const data = (await res.json()) as { results?: AdzunaJob[] };
      for (const j of data.results ?? []) {
        jobs.push({
          externalId: String(j.id),
          source: 'adzuna',
          title: j.title,
          company: j.company?.display_name ?? 'Empresa confidencial',
          description: j.description,
          location: j.location?.display_name ?? null,
          remote: false,
          salaryMin: j.salary_min ? Math.round(j.salary_min) : null,
          salaryMax: j.salary_max ? Math.round(j.salary_max) : null,
          url: j.redirect_url,
          postedAt: j.created ? new Date(j.created) : null,
        });
      }
    } catch (err) {
      logger.warn(`Error consultando Adzuna: ${(err as Error).message}`);
    }
  }
  return jobs;
}
