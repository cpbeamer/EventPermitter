import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { prisma } from '../prisma';

let permitQueue: Queue;
let connection: Redis;

export async function initializeQueues() {
  connection = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: null
  });
  
  permitQueue = new Queue('permits', { connection });
  
  // Create worker to process jobs
  const worker = new Worker(
    'permits',
    async (job) => {
      console.log(`Processing job ${job.id} of type ${job.name}`);
      
      switch (job.name) {
        case 'submitPermit':
          await processPermitSubmission(job.data);
          break;
        case 'checkStatus':
          await checkSubmissionStatus(job.data);
          break;
        case 'sendNotification':
          await sendNotification(job.data);
          break;
        default:
          console.log(`Unknown job type: ${job.name}`);
      }
    },
    { connection }
  );
  
  worker.on('completed', (job) => {
    console.log(`Job ${job.id} completed`);
  });
  
  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err);
  });
  
  console.log('Job queues initialized');
}

export async function addJob(name: string, data: any) {
  if (!permitQueue) {
    throw new Error('Queue not initialized');
  }
  
  return permitQueue.add(name, data);
}

async function processPermitSubmission(data: any) {
  const { permitId, submissionId } = data;
  
  // Simulate API call to government agency
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Update submission status
  const statuses = ['IN_REVIEW', 'APPROVED', 'REJECTED'];
  const status = statuses[Math.floor(Math.random() * statuses.length)];
  
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status,
      lastStatusCheck: new Date(),
      responseData: {
        processedAt: new Date(),
        status,
        message: `Permit ${status.toLowerCase()}`
      }
    }
  });
  
  if (status === 'APPROVED') {
    await prisma.permit.update({
      where: { id: permitId },
      data: {
        status: 'APPROVED',
        approvedAt: new Date(),
        approvalNumber: `APR-${Date.now()}`
      }
    });
  } else if (status === 'REJECTED') {
    await prisma.permit.update({
      where: { id: permitId },
      data: {
        status: 'REJECTED',
        rejectedAt: new Date(),
        rejectionReason: 'Documentation incomplete'
      }
    });
  }
}

async function checkSubmissionStatus(data: any) {
  const { submissionId } = data;
  
  // In production, this would check with external API
  console.log(`Checking status for submission ${submissionId}`);
}

async function sendNotification(data: any) {
  const { type, recipient, message } = data;
  
  // In production, this would send email/SMS
  console.log(`Sending ${type} notification to ${recipient}: ${message}`);
}