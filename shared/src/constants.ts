export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const JWT_EXPIRY = '7d';
export const REFRESH_TOKEN_EXPIRY = '30d';

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

export const PERMIT_PROCESSING_TIMES = {
  LIQUOR_LICENSE: 14,
  FIRE_SAFETY: 7,
  STREET_CLOSURE: 10,
  FOOD_VENDOR: 5,
  HEALTH_PERMIT: 7,
  NOISE_PERMIT: 3,
  PYROTECHNICS: 21
} as const;

export const PERMIT_RULES = {
  LIQUOR_LICENSE: {
    condition: (event: any) => event.hasAlcohol,
    reason: 'Alcohol service requires a liquor license'
  },
  FIRE_SAFETY: {
    condition: (event: any) => event.expectedAttendance > 200,
    reason: 'Events with over 200 attendees require fire safety permit'
  },
  STREET_CLOSURE: {
    condition: (event: any) => event.requiresStreetClosure,
    reason: 'Street closure permit required for blocking public roads'
  },
  FOOD_VENDOR: {
    condition: (event: any) => event.hasFood || event.vendors?.some((v: any) => v.type === 'FOOD'),
    reason: 'Food service requires health department permits'
  },
  HEALTH_PERMIT: {
    condition: (event: any) => event.hasFood,
    reason: 'Food preparation requires health permit'
  },
  PYROTECHNICS: {
    condition: (event: any) => event.hasPyrotechnics,
    reason: 'Pyrotechnics require special fire marshal approval'
  }
};