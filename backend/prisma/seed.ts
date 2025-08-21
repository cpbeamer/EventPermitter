import { PrismaClient, UserRole, PermitType, PermitStatus, AttachmentType, InspectionType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  
  // Create organization
  const org = await prisma.organization.create({
    data: {
      name: 'Riverfront Events LLC',
      slug: 'riverfront-events'
    }
  });
  
  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const coordinator = await prisma.user.create({
    data: {
      email: 'coordinator@riverfront.com',
      password: hashedPassword,
      firstName: 'Sarah',
      lastName: 'Johnson',
      role: UserRole.EVENT_COORDINATOR,
      organizationId: org.id
    }
  });
  
  const manager = await prisma.user.create({
    data: {
      email: 'manager@riverfront.com',
      password: hashedPassword,
      firstName: 'Mike',
      lastName: 'Chen',
      role: UserRole.COMPLIANCE_MANAGER,
      organizationId: org.id
    }
  });
  
  // Create Riverfront Jazz Fest event
  const jazzFest = await prisma.event.create({
    data: {
      name: 'Riverfront Jazz Festival',
      slug: 'riverfront-jazz-fest-2024',
      startDate: new Date('2024-07-15T10:00:00Z'),
      endDate: new Date('2024-07-15T23:00:00Z'),
      location: {
        address: '100 Riverfront Plaza',
        city: 'Portland',
        state: 'OR',
        zipCode: '97201',
        coordinates: {
          lat: 45.5152,
          lng: -122.6784
        }
      },
      expectedAttendance: 5000,
      hasAlcohol: true,
      hasFood: true,
      hasPyrotechnics: false,
      requiresStreetClosure: true,
      vendors: [
        {
          name: 'Portland Brew Co',
          type: 'BEVERAGE',
          licenseNumber: 'BEV-2024-001',
          contactEmail: 'contact@portlandbrew.com',
          contactPhone: '503-555-0100'
        },
        {
          name: 'Food Cart Collective',
          type: 'FOOD',
          licenseNumber: 'FOOD-2024-042',
          contactEmail: 'info@foodcarts.com',
          contactPhone: '503-555-0200'
        },
        {
          name: 'Jazz Merch Store',
          type: 'MERCHANDISE',
          contactEmail: 'merch@jazzfest.com',
          contactPhone: '503-555-0300'
        }
      ],
      description: 'Annual jazz festival featuring local and international artists',
      organizationId: org.id,
      createdById: coordinator.id,
      status: 'ACTIVE'
    }
  });
  
  // Create permits
  const permits = await prisma.$transaction([
    prisma.permit.create({
      data: {
        eventId: jazzFest.id,
        type: PermitType.LIQUOR_LICENSE,
        status: PermitStatus.APPROVED,
        requiredReason: 'Alcohol service requires a liquor license',
        estimatedCost: 500,
        processingDays: 14,
        approvalNumber: 'LIQ-2024-0715',
        approvedAt: new Date('2024-06-30'),
        expiresAt: new Date('2024-07-31')
      }
    }),
    prisma.permit.create({
      data: {
        eventId: jazzFest.id,
        type: PermitType.FIRE_SAFETY,
        status: PermitStatus.IN_REVIEW,
        requiredReason: 'Events with over 200 attendees require fire safety permit',
        estimatedCost: 200,
        processingDays: 7
      }
    }),
    prisma.permit.create({
      data: {
        eventId: jazzFest.id,
        type: PermitType.STREET_CLOSURE,
        status: PermitStatus.FILED,
        requiredReason: 'Street closure requires DOT permit',
        estimatedCost: 750,
        processingDays: 10
      }
    }),
    prisma.permit.create({
      data: {
        eventId: jazzFest.id,
        type: PermitType.FOOD_VENDOR,
        status: PermitStatus.APPROVED,
        requiredReason: 'Food vendors require health department permits',
        estimatedCost: 150,
        processingDays: 5,
        approvalNumber: 'FOOD-2024-0715',
        approvedAt: new Date('2024-07-01')
      }
    })
  ]);
  
  // Create attachments
  await prisma.attachment.createMany({
    data: [
      {
        eventId: jazzFest.id,
        type: AttachmentType.SITE_PLAN,
        fileName: 'riverfront-site-plan.pdf',
        fileUrl: '/uploads/riverfront-site-plan.pdf',
        fileSize: 2048000,
        mimeType: 'application/pdf',
        uploadedBy: coordinator.id
      },
      {
        eventId: jazzFest.id,
        type: AttachmentType.INSURANCE,
        fileName: 'liability-insurance.pdf',
        fileUrl: '/uploads/liability-insurance.pdf',
        fileSize: 1024000,
        mimeType: 'application/pdf',
        uploadedBy: coordinator.id
      },
      {
        eventId: jazzFest.id,
        type: AttachmentType.TRAFFIC_PLAN,
        fileName: 'traffic-management.pdf',
        fileUrl: '/uploads/traffic-management.pdf',
        fileSize: 1536000,
        mimeType: 'application/pdf',
        uploadedBy: manager.id
      }
    ]
  });
  
  // Create inspections
  await prisma.inspection.createMany({
    data: [
      {
        eventId: jazzFest.id,
        permitId: permits[1].id, // Fire Safety
        type: InspectionType.FIRE_MARSHAL,
        scheduledDate: new Date('2024-07-10T14:00:00Z'),
        inspectorName: 'Chief Roberts',
        status: 'SCHEDULED'
      },
      {
        eventId: jazzFest.id,
        permitId: permits[3].id, // Food Vendor
        type: InspectionType.HEALTH_DEPARTMENT,
        scheduledDate: new Date('2024-07-12T10:00:00Z'),
        inspectorName: 'Dr. Martinez',
        status: 'SCHEDULED'
      }
    ]
  });
  
  // Create audit logs
  await prisma.auditLog.createMany({
    data: [
      {
        eventId: jazzFest.id,
        userId: coordinator.id,
        action: 'EVENT_CREATED',
        details: { eventName: jazzFest.name },
        timestamp: new Date('2024-06-01T10:00:00Z')
      },
      {
        eventId: jazzFest.id,
        userId: coordinator.id,
        action: 'PERMITS_GENERATED',
        details: { permitCount: 4, permitTypes: ['LIQUOR_LICENSE', 'FIRE_SAFETY', 'STREET_CLOSURE', 'FOOD_VENDOR'] },
        timestamp: new Date('2024-06-01T10:30:00Z')
      },
      {
        eventId: jazzFest.id,
        userId: coordinator.id,
        action: 'ATTACHMENT_UPLOADED',
        details: { fileName: 'riverfront-site-plan.pdf', type: 'SITE_PLAN' },
        timestamp: new Date('2024-06-02T09:00:00Z')
      },
      {
        eventId: jazzFest.id,
        userId: manager.id,
        action: 'PERMIT_SUBMITTED',
        details: { permitType: 'LIQUOR_LICENSE', submissionRef: 'SUB-2024-001' },
        timestamp: new Date('2024-06-05T11:00:00Z')
      },
      {
        eventId: jazzFest.id,
        userId: manager.id,
        action: 'PERMIT_STATUS_UPDATED',
        details: { permitType: 'LIQUOR_LICENSE', oldStatus: 'FILED', newStatus: 'APPROVED' },
        timestamp: new Date('2024-06-30T15:00:00Z')
      }
    ]
  });
  
  console.log('Database seeded successfully!');
  console.log('\nTest credentials:');
  console.log('Event Coordinator: coordinator@riverfront.com / password123');
  console.log('Compliance Manager: manager@riverfront.com / password123');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });