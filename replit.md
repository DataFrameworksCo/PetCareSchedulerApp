# Purrfectlea Pampered Pets - Pet Grooming Management System

## Overview

This is a full-stack pet grooming management system built with React, Node.js, Express, and PostgreSQL. The application provides comprehensive appointment scheduling, client management, and business operations for pet grooming services.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **UI Library**: Radix UI components with shadcn/ui
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query for server state, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized builds

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **Database**: PostgreSQL with Neon serverless
- **ORM**: Drizzle ORM for type-safe database operations
- **Session Management**: express-session with PostgreSQL store
- **Authentication**: Session-based authentication with bcrypt password hashing

## Key Components

### Database Schema
The system uses a relational database with the following main entities:
- **Clients**: Customer information with contact details
- **Pets**: Pet profiles linked to clients with breed, age, and special notes
- **Appointments**: Scheduling system with grooming/boarding types, status tracking
- **Users**: Staff management with role-based permissions
- **Business Operations**: Hours, closure dates, locations, and tags

### User Interface
- **Responsive Design**: Mobile-first approach with touch-friendly interactions
- **Dashboard**: Customizable widget-based dashboard with drag-and-drop functionality
- **Calendar View**: Monthly calendar with appointment visualization
- **Client Management**: Expandable client cards with pet profiles
- **Appointment Scheduling**: Modal-based appointment creation with conflict detection

### Authentication & Authorization
- **Session-based Authentication**: Secure session management with PostgreSQL store
- **Role-based Permissions**: Granular permissions for different user roles
- **Password Security**: bcrypt hashing for password storage

## Data Flow

1. **Client requests** are handled by Express.js server
2. **Authentication middleware** validates user sessions
3. **Permission checks** ensure user has required access
4. **Database operations** performed through Drizzle ORM
5. **API responses** sent back to React frontend
6. **TanStack Query** manages caching and synchronization
7. **UI updates** reflect changes in real-time

## External Dependencies

### Payment Processing
- **Square Integration**: Optional payment processing setup
- **Stripe Integration**: React Stripe.js for payment forms
- **Invoice Generation**: Square-based invoicing system

### Development Tools
- **Vite Plugins**: Runtime error overlay, cartographer for Replit
- **Development Server**: Hot module replacement and fast refresh
- **Build System**: ESBuild for production optimization

### UI Components
- **Radix UI**: Accessible component primitives
- **Lucide Icons**: Consistent icon library
- **DND Kit**: Drag and drop functionality for dashboard customization

## Deployment Strategy

### Development Environment
- **Local Development**: tsx for TypeScript execution
- **Hot Reloading**: Vite development server with HMR
- **Database**: Neon PostgreSQL serverless instance

### Production Build
- **Frontend**: Vite build with optimized assets
- **Backend**: ESBuild bundle for Node.js deployment
- **Static Assets**: Served from dist/public directory

### Environment Configuration
- **Database**: PostgreSQL connection via DATABASE_URL
- **Session Secret**: Configurable session encryption key
- **Payment APIs**: Optional Square/Stripe credentials

### Database Management
- **Migrations**: Drizzle Kit for schema management
- **Schema**: Shared TypeScript definitions between frontend and backend
- **Connection Pooling**: Neon serverless connection management

## Technical Decisions

### Frontend Framework Choice
- **React**: Chosen for component reusability and ecosystem maturity
- **TypeScript**: Provides type safety and better development experience
- **Tailwind CSS**: Utility-first styling for rapid UI development

### Backend Architecture
- **Express.js**: Lightweight and flexible web framework
- **Session-based Auth**: Simpler than JWT for this use case
- **Drizzle ORM**: Type-safe database operations with good TypeScript integration

### Database Design
- **PostgreSQL**: Robust relational database for complex business logic
- **Normalized Schema**: Separate tables for clients, pets, appointments
- **Indexing**: Optimized for common query patterns

### Mobile Experience
- **Touch-first Design**: Optimized for mobile devices
- **Pull-to-refresh**: Native mobile interactions
- **Swipe Navigation**: Gesture-based navigation
- **Responsive Layout**: Adapts to different screen sizes

## Recent Changes
- **Cleared all sample data** and reset database to clean state for customer deployment
- **Created fresh admin account** with credentials: username: `admin`, password: `admin123`
- **Established basic roles** with Administrator (full access) and Staff (limited access) permissions
- **Fixed authentication loading issue** where 404 responses were causing infinite loading screens
- **Implemented comprehensive help system** with floating question mark button that opens searchable documentation modal
- **Created detailed in-application documentation** covering all system features, workflows, and troubleshooting
- **Help system features**: tabbed interface, search functionality, organized by feature areas (Getting Started, Clients, Appointments, Calendar, Reports, Accounting, Settings, Forms Builder, User Management)
- **Implemented walk-in appointment functionality** allowing quick scheduling with minimal information (pet name, breed, gender, contact number)
- **Added gender field to pet profiles** with options: Female, Female (Spayed), Male, Male (Neutered)
- **Enhanced appointment color coding** with custom color picker for visual organization
- **Updated database schema** with walk-in specific fields and gender tracking for both regular and walk-in pets
- **Fixed appointment creation issues** by updating location defaults and database query joins to support walk-in appointments
- **Enhanced calendar appointment details** with comprehensive read-only view showing all appointment information, client/pet details, payment status, notes, and timestamps before editing
- **Implemented appointment details popup modal** with complete appointment information display and convert-to-client functionality for walk-in appointments
- **Enhanced calendar appointment blocks** to display pet name along with appointment time for better visual identification
- **Redesigned appointment modal with tabs** - auto-detects walk-in vs client appointments when editing and shows appropriate interface without manual selection
- **Improved appointment editing workflow** - automatically switches to correct tab (client or walk-in) based on appointment type when editing existing appointments
- **Updated tab terminology** - changed from "Walk-in Appointment" to "Walk in or Phone Appt" for better clarity
- **Added searchable breed dropdown** - implemented comprehensive dog breed selection with search functionality for walk-in appointments and client pet management
- **Added footer attribution** - added "Powered by: The Good Computer Co." footer at the bottom of the application
- **Fixed appointments page null safety** - resolved errors with walk-in appointments by adding proper null checks for client and pet properties
- **Enhanced pet modal with tag management** - added comprehensive tag selection interface to pet creation/editing modal with visual tag display, easy removal, and automatic tag synchronization
- **Fixed "Unknown Tag" issue** - corrected pet tags query URL formatting to properly fetch tag relationship data from API
- **Removed duplicate empty pet record** - cleaned up database by removing empty pet entry that was causing duplicate tags sections
- **Massively expanded help system** - created comprehensive in-app documentation with detailed step-by-step guides, troubleshooting section, daily workflows, and professional best practices covering all system features