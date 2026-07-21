import { Injectable } from '@nestjs/common';
import { AnalyticsEventInput } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Métricas desde el día uno (req. 7): solo anonId — el reporte agregado
 * jamás incluye nombres, emails ni datos identificables.
 */
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: AnalyticsEventInput): Promise<void> {
    await this.prisma.analyticsEvent.create({
      data: { anonId: input.anonId, event: input.event, module: input.module },
    });
  }

  async report() {
    const since30d = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const events = await this.prisma.analyticsEvent.findMany({
      where: { createdAt: { gte: since30d } },
      select: { anonId: true, event: true, module: true, createdAt: true },
    });

    const users = new Set(events.map((e) => e.anonId));

    // Retención semanal: usuarios con actividad en 2+ semanas ISO distintas
    const weeksByUser = new Map<string, Set<string>>();
    for (const e of events) {
      const week = `${e.createdAt.getFullYear()}-${Math.ceil((e.createdAt.getDate() + new Date(e.createdAt.getFullYear(), e.createdAt.getMonth(), 1).getDay()) / 7)}-${e.createdAt.getMonth()}`;
      if (!weeksByUser.has(e.anonId)) weeksByUser.set(e.anonId, new Set());
      weeksByUser.get(e.anonId)!.add(week);
    }
    const returning = [...weeksByUser.values()].filter((w) => w.size >= 2).length;

    // Uso por módulo
    const byModule: Record<string, number> = {};
    for (const e of events) byModule[e.module] = (byModule[e.module] ?? 0) + 1;

    // Adopción de verificación de skill
    const verifiedUsers = new Set(
      events.filter((e) => e.event === 'github_analyzed' || e.event === 'challenge_submitted').map((e) => e.anonId),
    );

    // Días activos promedio por usuario (proxy de tiempo activo)
    const daysByUser = new Map<string, Set<string>>();
    for (const e of events) {
      if (!daysByUser.has(e.anonId)) daysByUser.set(e.anonId, new Set());
      daysByUser.get(e.anonId)!.add(e.createdAt.toISOString().slice(0, 10));
    }
    const avgActiveDays = users.size
      ? [...daysByUser.values()].reduce((sum, d) => sum + d.size, 0) / users.size
      : 0;

    return {
      windowDays: 30,
      totalUsers: users.size,
      returningUsers: returning,
      weeklyRetention: users.size ? Math.round((returning / users.size) * 100) : 0,
      moduleUsage: byModule,
      skillVerificationAdoption: users.size ? Math.round((verifiedUsers.size / users.size) * 100) : 0,
      avgActiveDaysPerUser: Math.round(avgActiveDays * 10) / 10,
    };
  }
}
