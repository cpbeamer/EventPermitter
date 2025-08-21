import PDFDocument from 'pdfkit';

export async function generatePDF(formData: Record<string, any>): Promise<Buffer> {
  return new Promise((resolve) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    
    // Header
    doc.fontSize(20).text('Permit Application', { align: 'center' });
    doc.moveDown();
    
    // Form fields
    Object.entries(formData).forEach(([key, value]) => {
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      doc.fontSize(12).font('Helvetica-Bold').text(`${label}:`, { continued: true });
      doc.font('Helvetica').text(` ${value}`);
      doc.moveDown(0.5);
    });
    
    // Footer
    doc.moveDown(2);
    doc.fontSize(10).text(`Generated on ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.text('This is an auto-generated document', { align: 'center' });
    
    doc.end();
  });
}

export async function generateTrafficPlan(event: any): Promise<Buffer> {
  return new Promise((resolve) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    
    const location = event.location as any;
    
    // Title
    doc.fontSize(24).text('Traffic Management Plan', { align: 'center' });
    doc.moveDown();
    doc.fontSize(16).text(event.name, { align: 'center' });
    doc.moveDown();
    
    // Event Details
    doc.fontSize(14).text('Event Details', { underline: true });
    doc.fontSize(12);
    doc.text(`Date: ${new Date(event.startDate).toLocaleDateString()}`);
    doc.text(`Location: ${location.address}, ${location.city}, ${location.state}`);
    doc.text(`Expected Attendance: ${event.expectedAttendance}`);
    doc.moveDown();
    
    // Traffic Control Measures
    doc.fontSize(14).text('Traffic Control Measures', { underline: true });
    doc.fontSize(12);
    doc.list([
      'Street closure from 6:00 AM to 12:00 AM',
      'Detour signs placed 48 hours before event',
      'Traffic control personnel at all major intersections',
      'Emergency vehicle access maintained at all times',
      'Parking restrictions in effect'
    ]);
    doc.moveDown();
    
    // Detour Routes
    doc.fontSize(14).text('Detour Routes', { underline: true });
    doc.fontSize(12);
    doc.text('Northbound traffic: Rerouted via Main Street to 2nd Avenue');
    doc.text('Southbound traffic: Rerouted via 3rd Street to Central Avenue');
    doc.text('Local access maintained for residents with valid ID');
    doc.moveDown();
    
    // Emergency Access
    doc.fontSize(14).text('Emergency Access', { underline: true });
    doc.fontSize(12);
    doc.text('Emergency lanes: 20 feet minimum clearance maintained');
    doc.text('Fire department notified and on standby');
    doc.text('Ambulance staging area at northeast corner');
    doc.moveDown();
    
    // Contact Information
    doc.fontSize(14).text('Contact Information', { underline: true });
    doc.fontSize(12);
    doc.text('Event Coordinator: (555) 123-4567');
    doc.text('Traffic Control Supervisor: (555) 234-5678');
    doc.text('Emergency: 911');
    
    doc.end();
  });
}