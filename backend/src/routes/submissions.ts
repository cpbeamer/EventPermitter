import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { createAuditLog } from '../services/audit';
import { submitPermitToAgency } from '../services/submission';
import { PermitStatus } from '@prisma/client';

const submitSchema = z.object({
  permitId: z.string()
});

export const submissionRoutes: FastifyPluginAsync = async (server) => {
  server.addHook('onRequest', authenticate);
  
  server.post('/submit', async (request: AuthenticatedRequest) => {
    const { permitId } = submitSchema.parse(request.body);
    
    const permit = await prisma.permit.findFirst({
      where: { id: permitId },
      include: {
        event: {
          select: {
            id: true,
            organizationId: true,
            name: true
          }
        },
        forms: {
          where: { isComplete: true }
        }
      }
    });
    
    if (!permit || permit.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Permit not found');
    }
    
    if (!permit.forms.length) {
      return server.httpErrors.badRequest('No completed forms for this permit');
    }
    
    const submissionRef = `SUB-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const submission = await prisma.submission.create({
      data: {
        permitId: permit.id,
        submissionRef,
        status: 'SUBMITTED'
      }
    });
    
    await prisma.permit.update({
      where: { id: permitId },
      data: { status: PermitStatus.FILED }
    });
    
    // Queue background job for agency submission
    await submitPermitToAgency(permit, submission);
    
    await createAuditLog({
      eventId: permit.event.id,
      userId: request.user.id,
      action: 'PERMIT_SUBMITTED',
      details: {
        permitId: permit.id,
        permitType: permit.type,
        submissionRef
      }
    });
    
    return submission;
  });
  
  server.get('/:id/status', async (request: AuthenticatedRequest) => {
    const { id } = request.params as { id: string };
    
    const submission = await prisma.submission.findFirst({
      where: { id },
      include: {
        permit: {
          include: {
            event: {
              select: {
                organizationId: true
              }
            }
          }
        }
      }
    });
    
    if (!submission || submission.permit.event.organizationId !== request.user.organizationId) {
      return server.httpErrors.notFound('Submission not found');
    }
    
    // Check for status updates (in production, this would poll external API)
    const mockStatuses = ['SUBMITTED', 'IN_REVIEW', 'APPROVED', 'REJECTED'];
    const randomStatus = mockStatuses[Math.floor(Math.random() * mockStatuses.length)];
    
    if (submission.status !== randomStatus) {
      await prisma.submission.update({
        where: { id },
        data: {
          status: randomStatus,
          lastStatusCheck: new Date(),
          statusHistory: {
            ...(submission.statusHistory as any || {}),
            [new Date().toISOString()]: randomStatus
          }
        }
      });
      
      if (randomStatus === 'APPROVED') {
        await prisma.permit.update({
          where: { id: submission.permitId },
          data: {
            status: PermitStatus.APPROVED,
            approvedAt: new Date(),
            approvalNumber: `APR-${Date.now()}`
          }
        });
      } else if (randomStatus === 'REJECTED') {
        await prisma.permit.update({
          where: { id: submission.permitId },
          data: {
            status: PermitStatus.REJECTED,
            rejectedAt: new Date(),
            rejectionReason: 'Missing required documentation'
          }
        });
      }
    }
    
    return submission;
  });
};