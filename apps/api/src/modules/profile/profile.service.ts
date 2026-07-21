import { Injectable, NotFoundException } from '@nestjs/common';
import { ProfileDto, ProfileInput } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<ProfileDto | null> {
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) return null;
    return {
      userId: profile.userId,
      skills: profile.skills,
      seniority: profile.seniority,
      modality: profile.modality,
      location: profile.location,
      githubUsername: profile.githubUsername,
      cvText: profile.cvText,
      updatedAt: profile.updatedAt.toISOString(),
    };
  }

  async upsert(userId: string, input: ProfileInput): Promise<ProfileDto> {
    await this.prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });
    const data = {
      skills: input.skills,
      seniority: input.seniority,
      modality: input.modality,
      location: input.location ?? null,
      githubUsername: input.githubUsername ?? null,
      cvText: input.cvText ?? null,
    };
    const profile = await this.prisma.profile.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
    return {
      userId,
      ...input,
      location: profile.location,
      githubUsername: profile.githubUsername,
      cvText: profile.cvText,
      updatedAt: profile.updatedAt.toISOString(),
    };
  }

  /** Derecho a eliminar datos (sección 11): borra el usuario y TODO lo asociado en cascada. */
  async deleteAll(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('No hay datos para este usuario');
    await this.prisma.user.delete({ where: { id: userId } });
  }
}
