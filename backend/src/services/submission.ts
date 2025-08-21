import { Permit, Submission } from '@prisma/client';
import { addJob } from '../jobs/queue';

export async function submitPermitToAgency(permit: Permit & { forms: any[] }, submission: Submission) {
  // Add to background job queue
  await addJob('submitPermit', {
    permitId: permit.id,
    submissionId: submission.id,
    permitType: permit.type,
    forms: permit.forms
  });
  
  // In production, this would make actual API calls to government agencies
  // For MVP, we'll simulate the submission process
  return simulateAgencySubmission(permit, submission);
}

async function simulateAgencySubmission(permit: Permit, submission: Submission) {
  // Simulate processing delay
  setTimeout(async () => {
    const mockResponses = [
      { status: 'IN_REVIEW', message: 'Application received and under review' },
      { status: 'APPROVED', message: 'Permit approved', approvalNumber: `APR-${Date.now()}` },
      { status: 'REJECTED', message: 'Missing required documentation' },
      { status: 'PENDING', message: 'Additional information required' }
    ];
    
    const response = mockResponses[Math.floor(Math.random() * mockResponses.length)];
    
    // Update submission status
    await updateSubmissionStatus(submission.id, response);
  }, Math.random() * 5000 + 2000);
}

async function updateSubmissionStatus(submissionId: string, response: any) {
  // This would be called by the background job processor
  console.log(`Updating submission ${submissionId} with response:`, response);
}