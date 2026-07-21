import { BadRequestException } from '@nestjs/common';
import { ZodType, ZodTypeDef } from 'zod';

export function parseOrThrow<T>(schema: ZodType<T, ZodTypeDef, unknown>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`);
    throw new BadRequestException({ message: 'Datos inválidos', issues });
  }
  return result.data;
}
