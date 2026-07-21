import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { PrepDto, PrepResultData, prepResultSchema } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { AiProviderService } from '../ai-provider/ai-provider.service';
import { llmComplete } from '../ai-provider/llm-client';

const SYSTEM_PROMPT = `Sos un coach técnico que prepara a developers para entrevistas.
A partir de un job posting real, generás un plan de estudio concreto.
Respondés SOLO con JSON válido, sin markdown ni texto extra, con esta forma exacta:
{
  "topics": [{ "title": "...", "detail": "..." }],   // 5 a 7 temas de estudio, del más al menos importante
  "questions": [{ "tag": "...", "text": "..." }]      // 6 a 10 preguntas típicas; tag es "técnica" | "diseño" | "behavioral" | "código"
}
Los temas y preguntas deben salir del stack y responsabilidades REALES del posting, no genéricos.
Escribí en español rioplatense, tono directo y calmo.`;

@Injectable()
export class PrepService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiProvider: AiProviderService,
  ) {}

  private toDto(jobId: string, data: PrepResultData, createdAt: Date, cached: boolean): PrepDto {
    return { jobId, topics: data.topics, questions: data.questions, createdAt: createdAt.toISOString(), cached };
  }

  async getCached(userId: string, jobId: string): Promise<PrepDto | null> {
    const cached = await this.prisma.prepResult.findUnique({
      where: { userId_jobId: { userId, jobId } },
    });
    if (!cached) return null;
    const data = prepResultSchema.parse({ topics: cached.topics, questions: cached.questions });
    return this.toDto(jobId, data, cached.createdAt, true);
  }

  async generate(userId: string, jobId: string): Promise<PrepDto> {
    const existing = await this.getCached(userId, jobId);
    if (existing) return existing;

    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Vacante no encontrada');

    const runtime = await this.aiProvider.resolveRuntime(userId);

    const userPrompt = [
      `Puesto: ${job.title}`,
      `Empresa: ${job.company}`,
      `Stack detectado: ${job.stackTags.join(', ') || 'no detectado — inferilo de la descripción'}`,
      `Seniority: ${job.seniorityTag ?? 'no especificado'}`,
      '',
      'Descripción del posting:',
      job.description.slice(0, 6000),
    ].join('\n');

    let raw: string;
    try {
      raw = await llmComplete(runtime, SYSTEM_PROMPT, userPrompt);
    } catch (err) {
      throw new BadGatewayException(`No pudimos generar la prep: ${(err as Error).message}`);
    }

    // El modelo puede envolver el JSON en fences — lo extraemos de forma tolerante
    const jsonText = raw.replace(/```(json)?/g, '').trim();
    const start = jsonText.indexOf('{');
    const end = jsonText.lastIndexOf('}');
    if (start === -1 || end === -1) {
      throw new BadGatewayException('El proveedor de IA devolvió una respuesta no parseable. Probá de nuevo.');
    }
    let data: PrepResultData;
    try {
      data = prepResultSchema.parse(JSON.parse(jsonText.slice(start, end + 1)));
    } catch {
      throw new BadGatewayException('La respuesta de la IA no tiene el formato esperado. Probá de nuevo.');
    }

    if (runtime.usingPlatformKey) {
      await this.aiProvider.countFreeTierUse(userId);
    }

    await this.prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });
    const saved = await this.prisma.prepResult.upsert({
      where: { userId_jobId: { userId, jobId } },
      update: { topics: data.topics, questions: data.questions },
      create: { userId, jobId, topics: data.topics, questions: data.questions },
    });
    return this.toDto(jobId, data, saved.createdAt, false);
  }
}
