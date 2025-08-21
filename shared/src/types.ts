export enum UserRole {
  EVENT_COORDINATOR = 'EVENT_COORDINATOR',
  VENDOR = 'VENDOR',
  COMPLIANCE_MANAGER = 'COMPLIANCE_MANAGER',
  AUDITOR = 'AUDITOR'
}

export enum PermitType {
  LIQUOR_LICENSE = 'LIQUOR_LICENSE',
  FIRE_SAFETY = 'FIRE_SAFETY',
  STREET_CLOSURE = 'STREET_CLOSURE',
  FOOD_VENDOR = 'FOOD_VENDOR',
  HEALTH_PERMIT = 'HEALTH_PERMIT',
  NOISE_PERMIT = 'NOISE_PERMIT',
  PYROTECHNICS = 'PYROTECHNICS'
}

export enum PermitStatus {
  PENDING = 'PENDING',
  FILED = 'FILED',
  IN_REVIEW = 'IN_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED'
}

export enum AttachmentType {
  SITE_PLAN = 'SITE_PLAN',
  INSURANCE = 'INSURANCE',
  SECURITY_PLAN = 'SECURITY_PLAN',
  TRAFFIC_PLAN = 'TRAFFIC_PLAN',
  VENDOR_LICENSE = 'VENDOR_LICENSE',
  OTHER = 'OTHER'
}

export enum InspectionType {
  FIRE_MARSHAL = 'FIRE_MARSHAL',
  HEALTH_DEPARTMENT = 'HEALTH_DEPARTMENT',
  BUILDING_INSPECTOR = 'BUILDING_INSPECTOR',
  POLICE = 'POLICE'
}

export interface EventDetails {
  eventName: string;
  date: Date;
  endDate?: Date;
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  expectedAttendance: number;
  hasAlcohol: boolean;
  hasFood: boolean;
  hasPyrotechnics: boolean;
  requiresStreetClosure: boolean;
  vendors: VendorInfo[];
  description?: string;
}

export interface VendorInfo {
  name: string;
  type: 'FOOD' | 'BEVERAGE' | 'MERCHANDISE' | 'SERVICE' | 'OTHER';
  licenseNumber?: string;
  contactEmail: string;
  contactPhone: string;
}

export interface PermitRequirement {
  type: PermitType;
  required: boolean;
  reason: string;
  estimatedCost?: number;
  processingTime?: number;
  dependencies?: PermitType[];
}

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'checkbox' | 'textarea' | 'file';
  required: boolean;
  value?: any;
  options?: { label: string; value: string }[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
}

export interface AuditLogEntry {
  id: string;
  eventId: string;
  userId: string;
  action: string;
  details: Record<string, any>;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}