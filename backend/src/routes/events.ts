import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { createAuditLog } from '../services/audit';
import { UserRole } from '@prisma/client';

const createEventSchema = z.object({
  name: z.string().min(1),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  location: z.object({
    address: z.string(),
    city: z.string(),
    state: z.string(),
    zipCode: z.string(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number()
    }).optional()
  }),
  expectedAttendance: z.number().positive(),
  hasAlcohol: z.boolean(),
  hasFood: z.boolean(),
  hasPyrotechnics: z.boolean(),
  requiresStreetClosure: z.boolean(),
  vendors: z.array(z.object({
    name: z.string(),
    type: z.enum(['FOOD', 'BEVERAGE', 'MERCHANDISE', 'SERVICE', 'OTHER']),
    licenseNumber: z.string().optional(),
    contactEmail: z.string().email(),
    contactPhone: z.string()
  })).optional(),
  description: z.string().optional()
});

export const eventRoutes: FastifyPluginAsync = async (server) => {
  server.addHook('onRequest', authenticate);
  
  server.get('/', async (request: AuthenticatedRequest) => {
    const events = await prisma.event.findMany({
      where: { organizationId: request.user.organizationId },
      include: {
        permits: {
          select: {
            id: true,
            type: true,
            status: true
          }
        },
        _count: {
          select: {
            attachments: true,
            inspections: true
          }
        }
      },
      orderBy: { startDate: 'asc' }
    });
    
    return events;
  });
  
  server.get('/:id', async (request: AuthenticatedRequest) => {
    const { id } = request.params as { id: string };
    
    const event = await prisma.event.findFirst({
      where: {
        id,
        organizationId: request.user.organizationId
      },
      include: {
        permits: {
          include: {
            forms: true,
            submissions: {
              orderBy: { submittedAt: 'desc' },
              take: 1
            },
            inspections: true
          }
        },
        attachments: {
          orderBy: { createdAt: 'desc' }
        },
        inspections: {
          orderBy: { scheduledDate: 'asc' }
        },
        auditLogs: {
          orderBy: { timestamp: 'desc' },
          take: 50,
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });
    
    if (!event) {
      return server.httpErrors.notFound('Event not found');
    }
    
    return event;
  });
  
  server.post('/', async (request: AuthenticatedRequest, reply) => {
    const data = createEventSchema.parse(request.body);
    
    if (![UserRole.EVENT_COORDINATOR, UserRole.COMPLIANCE_MANAGER].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
    
    const slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + '-' + Date.now();
    
    const event = await prisma.event.create({
      data: {
        ...data,
        slug,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        organizationId: request.user.organizationId,
        createdById: request.user.id,
        status: 'DRAFT'
      }
    });
    
    await createAuditLog({
      eventId: event.id,
      userId: request.user.id,
      action: 'EVENT_CREATED',
      details: { eventName: event.name }
    });
    
    return event;
  });
  
  server.put('/:id', async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const data = createEventSchema.partial().parse(request.body);
    
    if (![UserRole.EVENT_COORDINATOR, UserRole.COMPLIANCE_MANAGER].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
    
    const existing = await prisma.event.findFirst({
      where: {
        id,
        organizationId: request.user.organizationId
      }
    });
    
    if (!existing) {
      return server.httpErrors.notFound('Event not found');
    }
    
    const event = await prisma.event.update({
      where: { id },
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined
      }
    });
    
    await createAuditLog({
      eventId: event.id,
      userId: request.user.id,
      action: 'EVENT_UPDATED',
      details: { changes: data }
    });
    
    return event;
  });
  
  server.delete('/:id', async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    
    if (request.user.role !== UserRole.COMPLIANCE_MANAGER) {
      return reply.status(403).send({ error: 'Insufficient permissions' });
    }
    
    const existing = await prisma.event.findFirst({
      where: {
        id,
        organizationId: request.user.organizationId
      }
    });
    
    if (!existing) {
      return server.httpErrors.notFound('Event not found');
    }
    
    await createAuditLog({
      eventId: id,
      userId: request.user.id,
      action: 'EVENT_DELETED',
      details: { eventName: existing.name }
    });
    
    await prisma.event.delete({ where: { id } });
    
    return { success: true };
  });
};