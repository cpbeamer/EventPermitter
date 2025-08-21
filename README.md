# Festival & Event Permitting Autopilot

An automated event permitting system that streamlines the process of obtaining permits across multiple jurisdictions.

## Features

- **Event Management**: Create and manage events with detailed information
- **Automated Permit Generation**: Automatically determine required permits based on event characteristics
- **Form Auto-fill**: AI-powered form filling with event data
- **Document Management**: Upload and manage site plans, insurance, and other required documents
- **Submission Tracking**: Submit permits to agencies and track approval status
- **Inspection Scheduling**: Schedule and manage required inspections
- **Immutable Audit Trail**: Complete audit log for compliance
- **Role-Based Access Control**: Multiple user roles with appropriate permissions

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, TailwindCSS
- **Backend**: Node.js, Fastify, TypeScript, Prisma ORM
- **Database**: PostgreSQL
- **Cache/Queue**: Redis with BullMQ
- **File Storage**: MinIO (S3-compatible)
- **Authentication**: JWT with refresh tokens

## Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Git

## Quick Start

### 1. Clone the repository
```bash
cd "C:\Users\Cary\Desktop\AI Projects\EventPermits"
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start infrastructure services
```bash
docker-compose up -d
```

This will start:
- PostgreSQL on port 5432
- Redis on port 6379
- MinIO on ports 9000 (API) and 9001 (Console)

### 4. Set up environment variables

Backend (.env in /backend):
```bash
cp backend/.env.example backend/.env
```

The default values should work for local development.

### 5. Initialize the database
```bash
cd backend
npm run db:migrate
npm run db:seed
```

### 6. Start the development servers

In the root directory:
```bash
npm run dev
```

This will start:
- Backend API on http://localhost:4000
- Frontend on http://localhost:3000

## Test Credentials

After running the seed script, you can login with:

- **Event Coordinator**: coordinator@riverfront.com / password123
- **Compliance Manager**: manager@riverfront.com / password123

## Project Structure

```
event-permits/
├── frontend/                 # Next.js frontend application
│   ├── app/                 # App router pages
│   ├── components/          # Reusable UI components
│   └── lib/                 # Utilities and API client
├── backend/                 # Fastify backend API
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── services/       # Business logic
│   │   └── jobs/           # Background job processors
│   └── prisma/             # Database schema and migrations
├── shared/                  # Shared types and utilities
└── docker-compose.yml       # Local development environment
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout

### Events
- `GET /api/events` - List all events
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create new event
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Permits
- `POST /api/permits/generate` - Generate required permits for event
- `GET /api/permits/:eventId` - List permits for event
- `POST /api/permits/forms/fill` - Auto-fill permit form
- `PUT /api/permits/:id/status` - Update permit status

### Submissions
- `POST /api/submissions/submit` - Submit permit to agency
- `GET /api/submissions/:id/status` - Check submission status

### Inspections
- `POST /api/inspections/schedule` - Schedule inspection
- `GET /api/inspections/event/:eventId` - List inspections for event
- `PUT /api/inspections/:id` - Update inspection

### Attachments
- `POST /api/attachments/upload` - Upload document
- `GET /api/attachments/:eventId` - List attachments for event
- `DELETE /api/attachments/:id` - Delete attachment

### Audit
- `GET /api/audit/:eventId` - Get audit trail for event
- `POST /api/audit/export` - Export audit data

## User Roles

1. **EVENT_COORDINATOR**: Can create and manage events, upload documents
2. **VENDOR**: Limited access to their specific vendor information
3. **COMPLIANCE_MANAGER**: Full access to all events, permits, and audit trails
4. **AUDITOR**: Read-only access to audit trails and compliance data

## Development

### Running tests
```bash
npm test
```

### Building for production
```bash
npm run build
```

### Database management
```bash
cd backend
npm run db:studio  # Open Prisma Studio
npm run db:migrate  # Run migrations
npm run db:seed     # Seed database
```

## Production Deployment

1. Set appropriate environment variables for production
2. Use a proper PostgreSQL instance
3. Configure Redis for production use
4. Set up proper S3 storage (or continue using MinIO)
5. Configure SSL/TLS certificates
6. Set up monitoring and logging
7. Configure backup strategies

## License

MIT

## Support

For issues and questions, please create an issue in the GitHub repository.