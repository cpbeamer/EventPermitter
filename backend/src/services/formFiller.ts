import { Event, Permit } from '@prisma/client';

interface FormTemplate {
  fields: Array<{
    name: string;
    label: string;
    type: string;
    required: boolean;
  }>;
}

interface FilledForm {
  template: FormTemplate;
  filled: Record<string, any>;
}

export async function fillPermitForm(event: Event, permit: Permit): Promise<FilledForm> {
  const location = event.location as any;
  const vendors = event.vendors as any[] || [];
  
  switch (permit.type) {
    case 'LIQUOR_LICENSE':
      return fillLiquorLicenseForm(event, location);
    
    case 'FIRE_SAFETY':
      return fillFireSafetyForm(event, location);
    
    case 'STREET_CLOSURE':
      return fillStreetClosureForm(event, location);
    
    case 'FOOD_VENDOR':
      return fillFoodVendorForm(event, location, vendors);
    
    case 'HEALTH_PERMIT':
      return fillHealthPermitForm(event, location, vendors);
    
    case 'PYROTECHNICS':
      return fillPyrotechnicsForm(event, location);
    
    default:
      return fillGenericForm(event, location);
  }
}

function fillLiquorLicenseForm(event: Event, location: any): FilledForm {
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'eventDate', label: 'Event Date', type: 'date', required: true },
        { name: 'venue', label: 'Venue Address', type: 'text', required: true },
        { name: 'expectedAttendance', label: 'Expected Attendance', type: 'number', required: true },
        { name: 'servingHours', label: 'Alcohol Service Hours', type: 'text', required: true },
        { name: 'vendorLicense', label: 'Vendor License Number', type: 'text', required: false },
        { name: 'securityPlan', label: 'Security Plan', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      eventDate: event.startDate,
      venue: `${location.address}, ${location.city}, ${location.state} ${location.zipCode}`,
      expectedAttendance: event.expectedAttendance,
      servingHours: '5:00 PM - 11:00 PM',
      vendorLicense: '',
      securityPlan: 'Licensed security personnel will be stationed at all alcohol service points. ID verification required for all attendees. Wristband system for age verification.'
    }
  };
}

function fillFireSafetyForm(event: Event, location: any): FilledForm {
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'eventDate', label: 'Event Date', type: 'date', required: true },
        { name: 'venue', label: 'Venue Address', type: 'text', required: true },
        { name: 'expectedAttendance', label: 'Expected Attendance', type: 'number', required: true },
        { name: 'exitRoutes', label: 'Number of Exit Routes', type: 'number', required: true },
        { name: 'fireExtinguishers', label: 'Fire Extinguisher Locations', type: 'textarea', required: true },
        { name: 'emergencyPlan', label: 'Emergency Evacuation Plan', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      eventDate: event.startDate,
      venue: `${location.address}, ${location.city}, ${location.state} ${location.zipCode}`,
      expectedAttendance: event.expectedAttendance,
      exitRoutes: 4,
      fireExtinguishers: 'Main stage - 2 units\nFood vendor area - 3 units\nEach exit point - 1 unit',
      emergencyPlan: 'Clear evacuation routes marked with illuminated signs. Emergency assembly point at parking lot A. Staff trained in evacuation procedures.'
    }
  };
}

function fillStreetClosureForm(event: Event, location: any): FilledForm {
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'closureDate', label: 'Closure Date', type: 'date', required: true },
        { name: 'closureTime', label: 'Closure Time Range', type: 'text', required: true },
        { name: 'streets', label: 'Streets to Close', type: 'textarea', required: true },
        { name: 'detourRoute', label: 'Detour Route', type: 'textarea', required: true },
        { name: 'trafficControl', label: 'Traffic Control Plan', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      closureDate: event.startDate,
      closureTime: '6:00 AM - 12:00 AM',
      streets: location.address,
      detourRoute: 'Traffic will be rerouted via Main Street to 2nd Avenue',
      trafficControl: 'Professional traffic control personnel at all intersections. Barricades and signage placed 48 hours before event.'
    }
  };
}

function fillFoodVendorForm(event: Event, location: any, vendors: any[]): FilledForm {
  const foodVendors = vendors.filter(v => v.type === 'FOOD');
  
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'eventDate', label: 'Event Date', type: 'date', required: true },
        { name: 'venue', label: 'Venue Address', type: 'text', required: true },
        { name: 'vendorCount', label: 'Number of Food Vendors', type: 'number', required: true },
        { name: 'vendorList', label: 'Vendor Names and Licenses', type: 'textarea', required: true },
        { name: 'wasteManagement', label: 'Waste Management Plan', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      eventDate: event.startDate,
      venue: `${location.address}, ${location.city}, ${location.state} ${location.zipCode}`,
      vendorCount: foodVendors.length || 5,
      vendorList: foodVendors.map(v => `${v.name} - License: ${v.licenseNumber || 'Pending'}`).join('\n') || 'Vendor list to be finalized',
      wasteManagement: 'Dedicated waste stations every 50 feet. Grease disposal containers for food vendors. Hourly waste collection during event.'
    }
  };
}

function fillHealthPermitForm(event: Event, location: any, vendors: any[]): FilledForm {
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'eventDate', label: 'Event Date', type: 'date', required: true },
        { name: 'venue', label: 'Venue Address', type: 'text', required: true },
        { name: 'foodService', label: 'Food Service Type', type: 'text', required: true },
        { name: 'handwashStations', label: 'Handwashing Stations', type: 'number', required: true },
        { name: 'refrigeration', label: 'Refrigeration Plan', type: 'textarea', required: true },
        { name: 'sanitization', label: 'Sanitization Procedures', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      eventDate: event.startDate,
      venue: `${location.address}, ${location.city}, ${location.state} ${location.zipCode}`,
      foodService: 'Multiple food vendors and beverage stations',
      handwashStations: 10,
      refrigeration: 'Each vendor equipped with commercial refrigeration units. Central cold storage available.',
      sanitization: 'All food contact surfaces sanitized hourly. Health department approved sanitizers used. Temperature logs maintained.'
    }
  };
}

function fillPyrotechnicsForm(event: Event, location: any): FilledForm {
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'displayDate', label: 'Display Date', type: 'date', required: true },
        { name: 'displayTime', label: 'Display Time', type: 'text', required: true },
        { name: 'operatorLicense', label: 'Operator License Number', type: 'text', required: true },
        { name: 'safetyZone', label: 'Safety Zone Radius', type: 'text', required: true },
        { name: 'fireSupression', label: 'Fire Suppression Equipment', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      displayDate: event.endDate || event.startDate,
      displayTime: '9:00 PM',
      operatorLicense: 'PYR-2024-12345',
      safetyZone: '300 feet minimum clearance',
      fireSupression: 'Fire truck on standby. 10 fire extinguishers at launch site. Water supply available.'
    }
  };
}

function fillGenericForm(event: Event, location: any): FilledForm {
  return {
    template: {
      fields: [
        { name: 'eventName', label: 'Event Name', type: 'text', required: true },
        { name: 'eventDate', label: 'Event Date', type: 'date', required: true },
        { name: 'venue', label: 'Venue Address', type: 'text', required: true },
        { name: 'expectedAttendance', label: 'Expected Attendance', type: 'number', required: true },
        { name: 'description', label: 'Event Description', type: 'textarea', required: true }
      ]
    },
    filled: {
      eventName: event.name,
      eventDate: event.startDate,
      venue: `${location.address}, ${location.city}, ${location.state} ${location.zipCode}`,
      expectedAttendance: event.expectedAttendance,
      description: event.description || 'Community event'
    }
  };
}