import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { createAuditLog } from '../services/audit';
import { AttachmentType } from '@prisma/client';
import { uploadFile } from '../services/storage';

const uploadSchema = z.object({
  eventId: z.string(),
  type: z.nativeEnum(AttachmentType),
  metadata: z.record(z.any()).optional()
});

export const attachmentRoutes: FastifyPluginAsync = async (server) => {
  server.addHook('onRequest', authenticate);
  
  server.post('/upload', async (request: AuthenticatedRequest) => {
    const data = await request.file();
    
    if (!data) {
      return server.httpErrors.badRequest('No file uploaded');
    }
    
    const fields = Object.fromEntries(
      Object.entries(data.fields).map(([key, field]: any) => [key, field.value])
    );
    
    const parsed = uploadSchema.parse(fields);
    
    const event = await prisma.event.findFirst({
      where: {
        id: parsed.eventId,
        organizationId: request.user.organizationId
      }
    });
    
    if (!event) {
      return server.httpErrors.notFound('Event not found');
    }
    
    const buffer = await data.file;
    const fileUrl = await uploadFile(
      `attachments/${event.id}/${Date.now()}-${data.filename}`,
      buffer
    );
    
    const attachment = await prisma.attachment.create({
      data: {
        eventId: event.id,
        type: parsed.type,
        fileName: data.filename,
        fileUrl,
        fileSize: buffer.length,
        mimeType: data.mimetype,
        metadata: parsed.metadata,
        uploadedBy: request.user.id
      }
    });
    
    await createAuditLog({
      eventId: event.id,
      userId: request.user.id,
      action: 'ATTACHMENT_UPLOADED',
      details: {
        attachmentId: attachment.id,
        fileName: attachment.fileName,
        type: attachment.type
      }
    });
    
    return attachment;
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
    
    const attachments = await prisma.attachment.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' }
    });
    
    return attachments;
  });
  
  server.delete('/:id', async (request: AuthenticatedRequest) => {
    const { id } = request.params as { id: string };
    
    const attachment = await prisma.attachment.findFirst({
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
    
    if (!attachment || attachment.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Attachment not found');
    }
    
    await createAuditLog({
      eventId: attachment.eventId,
      userId: request.user.id,
      action: 'ATTACHMENT_DELETED',
      details: {
        attachmentId: attachment.id,
        fileName: attachment.fileName
      }
    });
    
    await prisma.attachment.delete({ where: { id } });
    
    return { success: true };
  });
};