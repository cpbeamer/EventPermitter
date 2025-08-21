import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { createAuditLog } from '../services/audit';
import { InspectionType } from '@prisma/client';

const scheduleInspectionSchema = z.object({
  permitId: z.string(),
  type: z.nativeEnum(InspectionType),
  scheduledDate: z.string().datetime(),
  inspectorName: z.string().optional(),
  notes: z.string().optional()
});

const updateInspectionSchema = z.object({
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED']),
  notes: z.string().optional(),
  resultData: z.record(z.any()).optional()
});

export const inspectionRoutes: FastifyPluginAsync = async (server) => {
  server.addHook('onRequest', authenticate);
  
  server.post('/schedule', async (request: AuthenticatedRequest) => {
    const data = scheduleInspectionSchema.parse(request.body);
    
    const permit = await prisma.permit.findFirst({
      where: { id: data.permitId },
      include: {
        event: {
          select: {
            id: true,
            organizationId: true,
            name: true
          }
        }
      }
    });
    
    if (!permit || permit.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Permit not found');
    }
    
    const inspection = await prisma.inspection.create({
      data: {
        eventId: permit.event.id,
        permitId: permit.id,
        type: data.type,
        scheduledDate: new Date(data.scheduledDate),
        inspectorName: data.inspectorName,
        notes: data.notes,
        status: 'SCHEDULED'
      }
    });
    
    await createAuditLog({
      eventId: permit.event.id,
      userId: request.user.id,
      action: 'INSPECTION_SCHEDULED',
      details: {
        inspectionId: inspection.id,
        type: inspection.type,
        scheduledDate: inspection.scheduledDate,
        permitType: permit.type
      }
    });
    
    return inspection;
  });
  
  server.get('/event/:eventId', async (request: AuthenticatedRequest) => {
    const { eventId } = request.params as { eventId: string };
    
    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: request.user.organizationId
      }
    });
    
    if (!event) {
      return server.httpErrors.notFound('Event not found');
    }
    
    const inspections = await prisma.inspection.findMany({
      where: { eventId },
      include: {
        permit: {
          select: {
            id: true,
            type: true,
            status: true
          }
        }
      },
      orderBy: { scheduledDate: 'asc' }
    });
    
    return inspections;
  });
  
  server.put('/:id', async (request: AuthenticatedRequest) => {
    const { id } = request.params as { id: string };
    const data = updateInspectionSchema.parse(request.body);
    
    const inspection = await prisma.inspection.findFirst({
      where: { id },
      include: {
        permit: {
          include: {
            event: {
              select: {
                id: true,
                organizationId: true
              }
            }
          }
        }
      }
    });
    
    if (!inspection || inspection.permit.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Inspection not found');
    }
    
    const updateData: any = {
      status: data.status,
      notes: data.notes,
      resultData: data.resultData
    };
    
    if (data.status === 'COMPLETED') {
      updateData.completedAt = new Date();
    }
    
    const updated = await prisma.inspection.update({
      where: { id },
      data: updateData
    });
    
    await createAuditLog({
      eventId: inspection.permit.event.id,
      userId: request.user.id,
      action: 'INSPECTION_UPDATED',
      details: {
        inspectionId: id,
        type: inspection.type,
        oldStatus: inspection.status,
        newStatus: data.status
      }
    });
    
    return updated;
  });
  
  server.delete('/:id', async (request: AuthenticatedRequest) => {
    const { id } = request.params as { id: string };
    
    const inspection = await prisma.inspection.findFirst({
      where: { id },
      include: {
        permit: {
          include: {
            event: {
              select: {
                id: true,
                organizationId: true
              }
            }
          }
        }
      }
    });
    
    if (!inspection || inspection.permit.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Inspection not found');
    }
    
    await createAuditLog({
      eventId: inspection.permit.event.id,
      userId: request.user.id,
      action: 'INSPECTION_CANCELLED',
      details: {
        inspectionId: id,
        type: inspection.type,
        scheduledDate: inspection.scheduledDate
      }
    });
    
    await prisma.inspection.delete({ where: { id } });
    
    return { success: true };
  });
};