# DataHive - Inventory Management System

## Overview

DataHive is a full-stack inventory management system built with React, Express, and PostgreSQL. It provides functionality for managing inventory items, file storage, user authentication, and analytics. The application uses a modern TypeScript-based architecture with Drizzle ORM for database operations.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **UI Library**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with custom GCP-inspired color scheme
- **State Management**: React Query for server state and React hooks for local state
- **Routing**: Wouter for client-side routing
- **Build Tool**: Vite for fast development and optimized builds

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Session-based authentication with in-memory session storage
- **File Uploads**: Multer for handling multipart/form-data
- **Password Security**: bcrypt for password hashing

### Data Storage Solutions
- **Primary Database**: PostgreSQL for structured data
- **File Storage**: Local filesystem storage in `/uploads` directory
- **Session Storage**: In-memory Map for session management (development-focused)

## Key Components

### Database Schema
The system uses four main tables:
- **users**: User accounts with role-based access (user/admin)
- **inventory_items**: Core inventory management with categories, tags, and metadata
- **files**: File metadata and storage information
- **activity_logs**: Audit trail for user actions

### Authentication & Authorization
- Session-based authentication with Bearer token headers
- Role-based access control (user/admin roles)
- Protected routes requiring authentication
- Admin-only features for user management

### Core Features
1. **Inventory Management**: CRUD operations for inventory items with categorization and tagging
2. **File Management**: Upload, view, and delete files with folder organization
3. **Analytics Dashboard**: Visual charts and statistics using Recharts
4. **User Administration**: Admin panel for user management and system oversight
5. **Activity Logging**: Comprehensive audit trail of user actions

## Data Flow

1. **Client Requests**: React components make API calls through React Query
2. **Authentication**: Express middleware validates session tokens
3. **Database Operations**: Drizzle ORM handles PostgreSQL interactions
4. **File Operations**: Multer processes uploads, files stored locally
5. **Response**: JSON responses sent back to client
6. **State Updates**: React Query automatically updates cached data

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL driver (prepared for cloud deployment)
- **drizzle-orm**: Type-safe ORM for database operations
- **@tanstack/react-query**: Server state management
- **bcrypt**: Password hashing and verification
- **multer**: File upload handling

### UI Dependencies
- **@radix-ui/***: Headless UI components
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library
- **recharts**: Chart library for analytics

## Deployment Strategy

### Development Environment
- **Runtime**: Node.js 20 with Replit configuration
- **Database**: PostgreSQL 16 module in Replit
- **Build Process**: Vite dev server with hot reload
- **File Storage**: Local uploads directory

### Production Build
- **Frontend**: Vite build outputs static files to `dist/public`
- **Backend**: esbuild bundles server code to `dist/index.js`
- **Database**: Drizzle migrations in `/migrations` directory
- **Deployment**: Configured for Replit autoscale deployment

### Environment Configuration
- Database connection via `DATABASE_URL` environment variable
- Session management currently in-memory (suitable for development)
- File upload limits set to 50MB per file

## Changelog

```
Changelog:
- June 26, 2025. Initial setup
- June 26, 2025. Fixed SelectItem component errors and added sample data
  - Fixed empty value props in Select components causing runtime errors
  - Added 10 sample inventory items across different categories (Electronics, Furniture, Office Supplies)
  - Added sample user account (john.doe@example.com / user123)
  - Added sample activity logs for realistic data demonstration
  - Enhanced filtering to handle "all" selections properly
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```