import { FastifyReply, FastifyRequest } from 'fastify';
import { UserRole } from '@prisma/client';
import { prisma } from '../prisma';

export interface AuthenticatedRequest extends FastifyRequest {
  user: {
    id: string;
    email: string;
    role: UserRole;
    organizationId: string;
  };
}

export async function authenticate(request: AuthenticatedRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
    const user = await prisma.user.findUnique({
      where: { id: (request.user as any).id },
      select: {
        id: true,
        email: true,
        role: true,
        organizationId: true,
        isActive: true
      }
    });

    if (!user || !user.isActive) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    request.user = user;
  } catch (err) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    await authenticate(request, reply);
    
    if (!roles.includes(request.user.role)) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
  };
}

export function requireOrganization() {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    await authenticate(request, reply);
    
    const { organizationId } = request.params as any;
    if (organizationId && organizationId !== request.user.organizationId) {
      return reply.status(403).send({ error: 'Access denied to this organization' });
    }
  };
}