import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import archiver from 'archiver';
import { Readable } from 'stream';

const exportAuditSchema = z.object({
  eventId: z.string(),
  format: z.enum(['json', 'zip']).default('json')
});

export const auditRoutes: FastifyPluginAsync = async (server) => {
  server.addHook('onRequest', authenticate);
  
  server.get('/:eventId', async (request: AuthenticatedRequest) => {
    const { eventId } = request.params as { eventId: string };
    const { limit = 100, offset = 0 } = request.query as any;
    
    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: request.user.organizationId
      }
    });
    
    if (!event) {
      return server.httpErrors.notFound('Event not found');
    }
    
    if (![UserRole.COMPLIANCE_MANAGER, UserRole.AUDITOR].includes(request.user.role)) {
      return server.httpErrors.forbidden('Insufficient permissions to view audit logs');
    }
    
    const logs = await prisma.auditLog.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { timestamp: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset)
    });
    
    const total = await prisma.auditLog.count({
      where: { eventId }
    });
    
    return {
      logs,
      total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    };
  });
  
  server.post('/export', async (request: AuthenticatedRequest, reply) => {
    const data = exportAuditSchema.parse(request.body);
    
    const event = await prisma.event.findFirst({
      where: {
        id: data.eventId,
        organizationId: request.user.organizationId
      },
      include: {
        permits: {
          include: {
            forms: true,
            submissions: true,
            inspections: true
          }
        },
        attachments: true,
        auditLogs: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { timestamp: 'desc' }
        }
      }
    });
    
    if (!event) {
      return server.httpErrors.notFound('Event not found');
    }
    
    if (![UserRole.COMPLIANCE_MANAGER, UserRole.AUDITOR].includes(request.user.role)) {
      return server.httpErrors.forbidden('Insufficient permissions to export audit logs');
    }
    
    if (data.format === 'json') {
      return {
        event: {
          id: event.id,
          name: event.name,
          startDate: event.startDate,
          endDate: event.endDate,
          location: event.location,
          expectedAttendance: event.expectedAttendance
        },
        permits: event.permits,
        attachments: event.attachments.map(a => ({
          id: a.id,
          type: a.type,
          fileName: a.fileName,
          createdAt: a.createdAt
        })),
        auditTrail: event.auditLogs,
        exportedAt: new Date(),
        exportedBy: request.user.email
      };
    }
    
    // Create ZIP archive
    const archive = archiver('zip', {
      zlib: { level: 9 }
    });
    
    // Add event summary
    archive.append(
      JSON.stringify({
        event,
        exportedAt: new Date(),
        exportedBy: request.user.email
      }, null, 2),
      { name: 'event-summary.json' }
    );
    
    // Add audit logs
    archive.append(
      JSON.stringify(event.auditLogs, null, 2),
      { name: 'audit-logs.json' }
    );
    
    // Add permits
    for (const permit of event.permits) {
      archive.append(
        JSON.stringify(permit, null, 2),
        { name: `permits/${permit.type}-${permit.id}.json` }
      );
    }
    
    // Add attachment metadata
    archive.append(
      JSON.stringify(event.attachments, null, 2),
      { name: 'attachments-metadata.json' }
    );
    
    archive.finalize();
    
    reply.type('application/zip');
    reply.header('Content-Disposition', `attachment; filename="audit-export-${event.id}.zip"`);
    
    return archive;
  });
};