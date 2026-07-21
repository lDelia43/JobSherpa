import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Embeddings SIEMPRE con la key de plataforma (no BYOK): el corpus de vacantes
 * es compartido entre usuarios y mezclar modelos de embedding distintos
 * rompería el espacio vectorial. Sin key configurada, el matching usa el
 * fallback determinístico por overlap de stack.
 */
@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  get enabled(): boolean {
    return Boolean(process.env.PLATFORM_OPENAI_KEY);
  }

  private async embed(texts: string[]): Promise<number[][]> {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${process.env.PLATFORM_OPENAI_KEY}`,
      },
      body: JSON.stringify({ model: 'text-embedding-3-small', input: texts }),
    });
    if (!res.ok) throw new Error(`OpenAI embeddings respondió ${res.status}`);
    const data = (await res.json()) as { data: { index: number; embedding: number[] }[] };
    return data.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  }

  private toVectorLiteral(v: number[]): string {
    return `[${v.join(',')}]`;
  }

  async embedPendingJobs(): Promise<number> {
    if (!this.enabled) return 0;
    const pending = await this.prisma.$queryRaw<{ id: string; title: string; company: string; description: string }[]>`
      SELECT id, title, company, description FROM "Job" WHERE embedding IS NULL LIMIT 200`;
    if (!pending.length) return 0;

    for (let i = 0; i < pending.length; i += 20) {
      const batch = pending.slice(i, i + 20);
      const vectors = await this.embed(
        batch.map((j) => `${j.title} en ${j.company}\n${j.description.slice(0, 4000)}`),
      );
      for (let k = 0; k < batch.length; k++) {
        await this.prisma.$executeRawUnsafe(
          `UPDATE "Job" SET embedding = $1::vector WHERE id = $2`,
          this.toVectorLiteral(vectors[k]),
          batch[k].id,
        );
      }
    }
    this.logger.log(`Embeddings calculados para ${pending.length} vacantes`);
    return pending.length;
  }

  async embedProfile(userId: string): Promise<boolean> {
    if (!this.enabled) return false;
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) return false;
    const text = [
      `Skills: ${profile.skills.join(', ')}`,
      `Seniority: ${profile.seniority}`,
      profile.cvText ? `CV: ${profile.cvText.slice(0, 4000)}` : '',
    ].join('\n');
    const [vector] = await this.embed([text]);
    await this.prisma.$executeRawUnsafe(
      `UPDATE "Profile" SET embedding = $1::vector WHERE "userId" = $2`,
      this.toVectorLiteral(vector),
      userId,
    );
    return true;
  }

  /** similitud coseno job↔perfil vía pgvector; null si falta alguno de los dos embeddings */
  async similarityMap(userId: string): Promise<Map<string, number> | null> {
    if (!this.enabled) return null;
    const rows = await this.prisma.$queryRaw<{ id: string; sim: number }[]>`
      SELECT j.id, 1 - (j.embedding <=> p.embedding) AS sim
      FROM "Job" j, "Profile" p
      WHERE p."userId" = ${userId}::text AND p.embedding IS NOT NULL AND j.embedding IS NOT NULL`;
    if (!rows.length) return null;
    return new Map(rows.map((r) => [r.id, Number(r.sim)]));
  }
}
