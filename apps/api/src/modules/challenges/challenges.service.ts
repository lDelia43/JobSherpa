import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { ChallengeAttemptDto, ChallengeDto } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';

interface PistonResult {
  run: { stdout: string; stderr: string; code: number | null; signal: string | null };
  compile?: { stdout: string; stderr: string; code: number | null };
}

const RESULT_MARKER = '__JOBSHERPA_RESULT__';

/**
 * Los retos corren en Piston: sandbox aislado sin red ni filesystem del host,
 * con límites de tiempo y memoria por ejecución (sección 5 del doc). El código
 * del usuario JAMÁS se ejecuta en el proceso del backend.
 */
@Injectable()
export class ChallengesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<ChallengeDto[]> {
    const challenges = await this.prisma.challenge.findMany({ orderBy: { stack: 'asc' } });
    return challenges.map((c) => ({
      id: c.id,
      stack: c.stack,
      language: c.language,
      title: c.title,
      prompt: c.prompt,
      starterCode: c.starterCode,
    }));
  }

  async submitAttempt(userId: string, challengeId: string, code: string): Promise<ChallengeAttemptDto> {
    const challenge = await this.prisma.challenge.findUnique({ where: { id: challengeId } });
    if (!challenge) throw new NotFoundException('Reto no encontrado');

    const program = challenge.testRunner.replace('__USER_CODE__', code);
    const pistonUrl = (process.env.PISTON_URL ?? 'https://emkc.org/api/v2/piston').replace(/\/$/, '');

    let result: PistonResult;
    try {
      const res = await fetch(`${pistonUrl}/execute`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          language: challenge.language,
          version: challenge.version,
          files: [{ name: `main.${challenge.language === 'python' ? 'py' : challenge.language === 'typescript' ? 'ts' : 'js'}`, content: program }],
          run_timeout: 3_000,
          compile_timeout: 10_000,
          run_memory_limit: 256 * 1024 * 1024,
        }),
        signal: AbortSignal.timeout(40_000),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Piston respondió ${res.status}: ${text.slice(0, 150)}`);
      }
      result = (await res.json()) as PistonResult;
    } catch (err) {
      throw new BadGatewayException(
        `El sandbox de ejecución no está disponible ahora (${(err as Error).message}). El resto del producto sigue funcionando — probá más tarde.`,
      );
    }

    let detail: { name: string; passed: boolean }[] = [];
    let passed = false;
    let score = 0;

    const marker = result.run.stdout.split('\n').find((l) => l.startsWith(RESULT_MARKER));
    if (marker) {
      try {
        const parsed = JSON.parse(marker.slice(RESULT_MARKER.length)) as { results: { name: string; passed: boolean }[] };
        detail = parsed.results;
        const ok = detail.filter((d) => d.passed).length;
        score = detail.length ? Math.round((ok / detail.length) * 100) : 0;
        passed = detail.length > 0 && ok === detail.length;
      } catch {
        detail = [{ name: 'Resultado no parseable del sandbox', passed: false }];
      }
    } else {
      const error = (result.compile?.stderr || result.run.stderr || 'El código no produjo resultados (¿error de sintaxis o timeout?)').slice(0, 300);
      detail = [{ name: `Error de ejecución: ${error}`, passed: false }];
    }

    await this.prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });
    const attempt = await this.prisma.challengeAttempt.create({
      data: { userId, challengeId, stack: challenge.stack, code, passed, score, detail },
    });

    return {
      id: attempt.id,
      challengeId,
      passed,
      score,
      detail,
      submittedAt: attempt.submittedAt.toISOString(),
    };
  }

  /** Último intento por reto, para mostrar el estado verificado en el perfil. */
  async latestAttempts(userId: string): Promise<ChallengeAttemptDto[]> {
    const attempts = await this.prisma.challengeAttempt.findMany({
      where: { userId },
      orderBy: { submittedAt: 'desc' },
    });
    const seen = new Set<string>();
    const latest: ChallengeAttemptDto[] = [];
    for (const a of attempts) {
      if (seen.has(a.challengeId)) continue;
      seen.add(a.challengeId);
      latest.push({
        id: a.id,
        challengeId: a.challengeId,
        passed: a.passed,
        score: a.score,
        detail: a.detail as { name: string; passed: boolean }[],
        submittedAt: a.submittedAt.toISOString(),
      });
    }
    return latest;
  }
}
