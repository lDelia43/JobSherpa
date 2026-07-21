import { HttpException, Injectable } from '@nestjs/common';
import { AiConfigDto, AiConfigInput, AiProvider } from '@jobsherpa/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { decryptSecret, encryptSecret } from '../../common/crypto';
import { LlmConfig } from './llm-client';

export interface RuntimeLlm extends LlmConfig {
  usingPlatformKey: boolean;
}

@Injectable()
export class AiProviderService {
  constructor(private readonly prisma: PrismaService) {}

  private freeTierLimit(): number {
    return Number(process.env.FREE_TIER_PREP_LIMIT ?? 5);
  }

  private platformConfig(): LlmConfig | null {
    if (process.env.PLATFORM_ANTHROPIC_KEY) {
      return { provider: 'claude', apiKey: process.env.PLATFORM_ANTHROPIC_KEY };
    }
    if (process.env.PLATFORM_OPENAI_KEY) {
      return { provider: 'openai', apiKey: process.env.PLATFORM_OPENAI_KEY };
    }
    return null;
  }

  async getConfig(userId: string): Promise<AiConfigDto> {
    const config = await this.prisma.aiProviderConfig.findUnique({ where: { userId } });
    const freeTierUsed = config?.freeTierUsed ?? 0;
    const platform = this.platformConfig();
    return {
      provider: (config?.provider as AiProvider | undefined) ?? null,
      hasKey: Boolean(config?.encryptedKey),
      keyHint: config?.keyHint ?? null,
      baseUrl: config?.baseUrl ?? null,
      model: config?.model ?? null,
      freeTierUsed,
      freeTierLimit: this.freeTierLimit(),
      freeTierAvailable: Boolean(platform) && freeTierUsed < this.freeTierLimit(),
    };
  }

  async saveConfig(userId: string, input: AiConfigInput): Promise<AiConfigDto> {
    await this.prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });
    // La key se encripta con AES-256-GCM antes de tocar la base (sección 5 del doc)
    const encrypted = input.apiKey ? encryptSecret(input.apiKey) : undefined;
    const keyHint = input.apiKey ? `····${input.apiKey.slice(-4)}` : undefined;
    await this.prisma.aiProviderConfig.upsert({
      where: { userId },
      update: {
        provider: input.provider,
        baseUrl: input.baseUrl ?? null,
        model: input.model ?? null,
        ...(encrypted ? { encryptedKey: encrypted, keyHint } : {}),
      },
      create: {
        userId,
        provider: input.provider,
        encryptedKey: encrypted ?? null,
        keyHint: keyHint ?? null,
        baseUrl: input.baseUrl ?? null,
        model: input.model ?? null,
      },
    });
    return this.getConfig(userId);
  }

  async deleteConfig(userId: string): Promise<void> {
    await this.prisma.aiProviderConfig.deleteMany({ where: { userId } });
  }

  /**
   * Resuelve qué credencial usar para una llamada LLM: la key BYOK del usuario,
   * o la de plataforma dentro del límite del tier gratuito. La key desencriptada
   * vive solo en memoria durante la llamada — jamás viaja al frontend.
   */
  async resolveRuntime(userId: string): Promise<RuntimeLlm> {
    const config = await this.prisma.aiProviderConfig.findUnique({ where: { userId } });
    if (config?.encryptedKey) {
      return {
        provider: config.provider as AiProvider,
        apiKey: decryptSecret(config.encryptedKey),
        baseUrl: config.baseUrl,
        model: config.model,
        usingPlatformKey: false,
      };
    }
    const platform = this.platformConfig();
    const used = config?.freeTierUsed ?? 0;
    if (platform && used < this.freeTierLimit()) {
      return { ...platform, usingPlatformKey: true };
    }
    throw new HttpException(
      {
        code: 'NO_AI_KEY',
        message: platform
          ? 'Agotaste el tier gratuito. Cargá tu propia API key en Ajustes de IA para seguir.'
          : 'Configurá tu proveedor de IA y cargá tu API key en Ajustes de IA para generar la prep.',
      },
      422,
    );
  }

  async countFreeTierUse(userId: string): Promise<void> {
    await this.prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });
    await this.prisma.aiProviderConfig.upsert({
      where: { userId },
      update: { freeTierUsed: { increment: 1 } },
      create: { userId, provider: 'claude', freeTierUsed: 1 },
    });
  }
}
