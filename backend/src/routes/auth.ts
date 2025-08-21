import { FastifyPluginAsync } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../prisma';
import { UserRole } from '@prisma/client';
import crypto from 'crypto';
import { config } from '../config';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  organizationName: z.string().min(1),
  role: z.nativeEnum(UserRole).default(UserRole.EVENT_COORDINATOR)
});

const refreshSchema = z.object({
  refreshToken: z.string()
});

export const authRoutes: FastifyPluginAsync = async (server) => {
  server.post('/register', async (request, reply) => {
    const data = registerSchema.parse(request.body);
    
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email }
    });
    
    if (existingUser) {
      return reply.status(400).send({ error: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(data.password, 10);
    
    const orgSlug = data.organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role,
        organization: {
          create: {
            name: data.organizationName,
            slug: `${orgSlug}-${Date.now()}`
          }
        }
      },
      include: {
        organization: true
      }
    });
    
    const accessToken = server.jwt.sign({
      id: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId
    });
    
    const refreshToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt
      }
    });
    
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organization: user.organization
      }
    };
  });
  
  server.post('/login', async (request, reply) => {
    const data = loginSchema.parse(request.body);
    
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { organization: true }
    });
    
    if (!user || !await bcrypt.compare(data.password, user.password)) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }
    
    if (!user.isActive) {
      return reply.status(403).send({ error: 'Account deactivated' });
    }
    
    const accessToken = server.jwt.sign({
      id: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId
    });
    
    const refreshToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt
      }
    });
    
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organization: user.organization
      }
    };
  });
  
  server.post('/refresh', async (request, reply) => {
    const data = refreshSchema.parse(request.body);
    
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: data.refreshToken },
      include: {
        user: {
          include: { organization: true }
        }
      }
    });
    
    if (!storedToken || storedToken.expiresAt < new Date()) {
      return reply.status(401).send({ error: 'Invalid or expired refresh token' });
    }
    
    const accessToken = server.jwt.sign({
      id: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
      organizationId: storedToken.user.organizationId
    });
    
    const newRefreshToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    
    await prisma.$transaction([
      prisma.refreshToken.delete({ where: { id: storedToken.id } }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: storedToken.userId,
          expiresAt
        }
      })
    ]);
    
    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: {
        id: storedToken.user.id,
        email: storedToken.user.email,
        firstName: storedToken.user.firstName,
        lastName: storedToken.user.lastName,
        role: storedToken.user.role,
        organization: storedToken.user.organization
      }
    };
  });
  
  server.post('/logout', async (request, reply) => {
    const data = refreshSchema.parse(request.body);
    
    await prisma.refreshToken.deleteMany({
      where: { token: data.refreshToken }
    });
    
    return { success: true };
  });
};