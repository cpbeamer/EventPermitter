import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { createAuditLog } from '../services/audit';
import { generateRequiredPermits } from '../services/permitEngine';
import { fillPermitForm } from '../services/formFiller';
import { generatePDF } from '../services/pdfGenerator';
import { PermitStatus } from '@prisma/client';

const generatePermitsSchema = z.object({
  eventId: z.string()
});

const fillFormSchema = z.object({
  eventId: z.string(),
  permitType: z.string()
});

const updateStatusSchema = z.object({
  status: z.nativeEnum(PermitStatus),
  approvalNumber: z.string().optional(),
  rejectionReason: z.string().optional()
});

export const permitRoutes: FastifyPluginAsync = async (server) => {
  server.addHook('onRequest', authenticate);
  
  server.post('/generate', async (request: AuthenticatedRequest) => {
    const { eventId } = generatePermitsSchema.parse(request.body);
    
    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: request.user.organizationId
      }
    });
    
    if (!event) {
      return server.httpErrors.notFound('Event not found');
    }
    
    const requiredPermits = await generateRequiredPermits(event);
    
    const permits = await prisma.$transaction(
      requiredPermits.map(permit => 
        prisma.permit.create({
          data: {
            eventId: event.id,
            type: permit.type,
            status: PermitStatus.PENDING,
            requiredReason: permit.reason,
            estimatedCost: permit.estimatedCost,
            processingDays: permit.processingTime
          }
        })
      )
    );
    
    await createAuditLog({
      eventId: event.id,
      userId: request.user.id,
      action: 'PERMITS_GENERATED',
      details: { 
        permitCount: permits.length,
        permitTypes: permits.map(p => p.type)
      }
    });
    
    return permits;
  });
  
  server.get('/:eventId', async (request: AuthenticatedRequest) => {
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
    
    const permits = await prisma.permit.findMany({
      where: { eventId },
      include: {
        forms: true,
        submissions: {
          orderBy: { submittedAt: 'desc' },
          take: 1
        },
        inspections: true
      }
    });
    
    return permits;
  });
  
  server.post('/forms/fill', async (request: AuthenticatedRequest) => {
    const data = fillFormSchema.parse(request.body);
    
    const event = await prisma.event.findFirst({
      where: {
        id: data.eventId,
        organizationId: request.user.organizationId
      },
      include: {
        permits: {
          where: { type: data.permitType as any }
        }
      }
    });
    
    if (!event || !event.permits[0]) {
      return server.httpErrors.notFound('Event or permit not found');
    }
    
    const permit = event.permits[0];
    const formData = await fillPermitForm(event, permit);
    
    const form = await prisma.form.create({
      data: {
        permitId: permit.id,
        templateType: permit.type,
        formData: formData.template,
        filledData: formData.filled,
        isComplete: true
      }
    });
    
    const pdfBuffer = await generatePDF(formData.filled);
    const pdfUrl = await server.storage.uploadFile(
      `forms/${event.id}/${permit.id}/${form.id}.pdf`,
      pdfBuffer
    );
    
    const updatedForm = await prisma.form.update({
      where: { id: form.id },
      data: { pdfUrl }
    });
    
    await createAuditLog({
      eventId: event.id,
      userId: request.user.id,
      action: 'FORM_FILLED',
      details: { 
        permitType: permit.type,
        formId: form.id
      }
    });
    
    return updatedForm;
  });
  
  server.put('/:id/status', async (request: AuthenticatedRequest) => {
    const { id } = request.params as { id: string };
    const data = updateStatusSchema.parse(request.body);
    
    const permit = await prisma.permit.findFirst({
      where: { id },
      include: {
        event: {
          select: {
            id: true,
            organizationId: true
          }
        }
      }
    });
    
    if (!permit || permit.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Permit not found');
    }
    
    const updateData: any = { status: data.status };
    
    if (data.status === PermitStatus.APPROVED) {
      updateData.approvedAt = new Date();
      updateData.approvalNumber = data.approvalNumber;
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      updateData.expiresAt = expiryDate;
    } else if (data.status === PermitStatus.REJECTED) {
      updateData.rejectedAt = new Date();
      updateData.rejectionReason = data.rejectionReason;
    }
    
    const updated = await prisma.permit.update({
      where: { id },
      data: updateData
    });
    
    await createAuditLog({
      eventId: permit.event.id,
      userId: request.user.id,
      action: 'PERMIT_STATUS_UPDATED',
      details: { 
        permitId: id,
        permitType: permit.type,
        oldStatus: permit.status,
        newStatus: data.status
      }
    });
    
    return updated;
  });
};