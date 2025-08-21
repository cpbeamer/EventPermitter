import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import { config } from './config';
import { errorHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/auth';
import { eventRoutes } from './routes/events';
import { permitRoutes } from './routes/permits';
import { attachmentRoutes } from './routes/attachments';
import { submissionRoutes } from './routes/submissions';
import { inspectionRoutes } from './routes/inspections';
import { auditRoutes } from './routes/audit';
import { initializeQueues } from './jobs/queue';
import { initializeStorage } from './services/storage';

const server = Fastify({
  logger: {
    level: config.NODE_ENV === 'development' ? 'debug' : 'info',
    transport: config.NODE_ENV === 'development' 
      ? { target: 'pino-pretty' }
      : undefined
  }
});

async function start() {
  try {
    await server.register(helmet, {
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    });
    
    await server.register(cors, {
      origin: config.FRONTEND_URL,
      credentials: true
    });
    
    await server.register(jwt, {
      secret: config.JWT_SECRET,
      sign: { expiresIn: config.JWT_EXPIRY }
    });
    
    await server.register(multipart, {
      limits: {
        fileSize: 10 * 1024 * 1024 // 10MB
      }
    });
    
    await server.register(rateLimit, {
      max: 100,
      timeWindow: '1 minute'
    });
    
    server.setErrorHandler(errorHandler);
    
    server.decorate('authenticate', async function(request: any, reply: any) {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    });
    
    await server.register(authRoutes, { prefix: '/api/auth' });
    await server.register(eventRoutes, { prefix: '/api/events' });
    await server.register(permitRoutes, { prefix: '/api/permits' });
    await server.register(attachmentRoutes, { prefix: '/api/attachments' });
    await server.register(submissionRoutes, { prefix: '/api/submissions' });
    await server.register(inspectionRoutes, { prefix: '/api/inspections' });
    await server.register(auditRoutes, { prefix: '/api/audit' });
    
    server.get('/health', async () => ({ status: 'ok', timestamp: new Date() }));
    
    await initializeQueues();
    await initializeStorage();
    
    await server.listen({ port: config.PORT, host: '0.0.0.0' });
    console.log(`Server running at http://localhost:${config.PORT}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

start();