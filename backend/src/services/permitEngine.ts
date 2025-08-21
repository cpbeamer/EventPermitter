import { Event, PermitType } from '@prisma/client';
import { PERMIT_PROCESSING_TIMES } from '@event-permits/shared';

interface PermitRequirement {
  type: PermitType;
  required: boolean;
  reason: string;
  estimatedCost?: number;
  processingTime?: number;
  dependencies?: PermitType[];
}

export async function generateRequiredPermits(event: Event): Promise<PermitRequirement[]> {
  const permits: PermitRequirement[] = [];
  
  // Liquor License
  if (event.hasAlcohol) {
    permits.push({
      type: PermitType.LIQUOR_LICENSE,
      required: true,
      reason: 'Alcohol service requires a liquor license from the state ABC board',
      estimatedCost: 500,
      processingTime: PERMIT_PROCESSING_TIMES.LIQUOR_LICENSE
    });
  }
  
  // Fire Safety Permit
  if (event.expectedAttendance > 200) {
    permits.push({
      type: PermitType.FIRE_SAFETY,
      required: true,
      reason: 'Events with over 200 attendees require fire safety inspection and permit',
      estimatedCost: 200,
      processingTime: PERMIT_PROCESSING_TIMES.FIRE_SAFETY
    });
  }
  
  // Street Closure Permit
  if (event.requiresStreetClosure) {
    permits.push({
      type: PermitType.STREET_CLOSURE,
      required: true,
      reason: 'Street closure requires DOT permit and traffic control plan',
      estimatedCost: 750,
      processingTime: PERMIT_PROCESSING_TIMES.STREET_CLOSURE,
      dependencies: [PermitType.FIRE_SAFETY]
    });
  }
  
  // Food Vendor Permits
  const vendors = event.vendors as any[];
  if (event.hasFood || (vendors && vendors.some(v => v.type === 'FOOD'))) {
    permits.push({
      type: PermitType.FOOD_VENDOR,
      required: true,
      reason: 'Food vendors require health department permits',
      estimatedCost: 150,
      processingTime: PERMIT_PROCESSING_TIMES.FOOD_VENDOR
    });
    
    permits.push({
      type: PermitType.HEALTH_PERMIT,
      required: true,
      reason: 'Food preparation and service requires health department approval',
      estimatedCost: 200,
      processingTime: PERMIT_PROCESSING_TIMES.HEALTH_PERMIT
    });
  }
  
  // Pyrotechnics Permit
  if (event.hasPyrotechnics) {
    permits.push({
      type: PermitType.PYROTECHNICS,
      required: true,
      reason: 'Pyrotechnics require special fire marshal approval and licensed operator',
      estimatedCost: 1000,
      processingTime: PERMIT_PROCESSING_TIMES.PYROTECHNICS,
      dependencies: [PermitType.FIRE_SAFETY]
    });
  }
  
  // Noise Permit (for events ending after 10 PM)
  const endDate = event.endDate || event.startDate;
  const endHour = new Date(endDate).getHours();
  if (endHour >= 22 || endHour <= 6) {
    permits.push({
      type: PermitType.NOISE_PERMIT,
      required: true,
      reason: 'Events with amplified sound after 10 PM require noise permit',
      estimatedCost: 100,
      processingTime: PERMIT_PROCESSING_TIMES.NOISE_PERMIT
    });
  }
  
  return permits;
}

export function validatePermitDependencies(permits: PermitRequirement[]): boolean {
  const permitTypes = new Set(permits.map(p => p.type));
  
  for (const permit of permits) {
    if (permit.dependencies) {
      for (const dep of permit.dependencies) {
        if (!permitTypes.has(dep)) {
          return false;
        }
      }
    }
  }
  
  return true;
}

export function calculateTotalProcessingTime(permits: PermitRequirement[]): number {
  let maxTime = 0;
  
  for (const permit of permits) {
    if (permit.processingTime && permit.processingTime > maxTime) {
      maxTime = permit.processingTime;
    }
  }
  
  return maxTime;
}

export function calculateTotalCost(permits: PermitRequirement[]): number {
  return permits.reduce((total, permit) => {
    return total + (permit.estimatedCost || 0);
  }, 0);
}