import { BadRequestException, createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Identidad anónima sin fricción (req. 1 del MVP): el frontend genera un uuid
 * la primera vez y lo manda en el header x-user-id en cada request.
 */
export const UserId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest<Request>();
  const id = req.header('x-user-id');
  if (!id || !UUID_RE.test(id)) {
    throw new BadRequestException('Falta el header x-user-id (uuid anónimo)');
  }
  return id.toLowerCase();
});
