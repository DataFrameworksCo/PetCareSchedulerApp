# Purrfectlea Pampered Pets - Pet Grooming Management System

## Overview

This is a full-stack pet grooming management system built with React, Node.js, Express, and PostgreSQL. The application provides comprehensive appointment scheduling, client management, and business operations for pet grooming services.

## User Preferences

Preferred communication style: Simple, everyday language.

**CRITICAL REQUIREMENT**: This is a live application being used by clients. No changes can be made to functionality, UI, or behavior without explicit user consent. All modifications must be approved before implementation.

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
- **Rebranded application to "Pet Scheduler Pro"** - updated branding from single-tenant to multi-tenant SaaS application
- **Implemented complete multi-tenant architecture** - added organizationId to all database tables for complete data isolation
- **Created organizations table** with slug-based authentication system for company portals
- **Migrated existing Purrfectlea Pampered Pets data** to organization system with slug "purrfectlea-pampered-pets"
- **Built comprehensive login page** with dual functionality: login to existing company portal and create new organization
- **Updated authentication system** to support organization-based login with credentials: slug, username, password
- **Enhanced storage layer** with organization filtering for all data operations ensuring complete tenant isolation
- **Dynamic organization branding** - application header now shows organization name instead of generic "Pet Scheduler Pro"
- **Preserved existing data** - all previous Purrfectlea data accessible via admin credentials
- **Implemented walk-in appointment functionality** with terminology "Walk in or Phone Appt" for better clarity
- **Added comprehensive help system** with floating question mark button and searchable documentation modal
- **Enhanced pet management** with gender field options and searchable breed dropdown
- **Improved appointment system** with color coding, walk-in support, and detailed appointment information display
- **Added footer attribution** - "Powered by: The Good Computer Co." footer at bottom of application
- **Fixed authentication loading issues** and null safety problems throughout the application
- **Implemented subscription tier system** - Added Free, Silver ($59.99/month), and Gold ($79.99/month) plans for new organization signup with Square payment integration
- **Enhanced organization creation flow** - Added beautiful plan selection interface with monthly/yearly billing options and payment processing
- **Fixed 2FA settings display** - Resolved issue where Two-Factor Authentication settings were not appearing in Account tab, now properly shows 2FA status and setup options
- **Fixed client and pet creation issues** - Resolved modal form submission problems by implementing inline forms that bypass dialog complications, ensuring reliable client and pet creation functionality
- **Corrected pet gender options** - Updated gender selection to proper format: male, male neutered, female, female spayed, unknown
- **Created dedicated organization creation page** - Moved organization creation from modal to dedicated page with improved UX and better styling
- **Fixed super admin credentials** - Super admin login now works with proper credentials
- **Updated login page** - Simplified Create Organization tab to redirect to dedicated creation page
- **Enhanced password security** - Implemented strong password requirements (12+ characters, uppercase, special character) across all forms with validation
- **Updated test credentials** - Test organization now uses strong passwords to meet security requirements
- **Implemented subdomain-based portal access** - Transitioned from slug-based URLs (/org/slug) to subdomain-based access (subdomain.petschedularpro.app) for improved multi-tenant architecture
- **Updated authentication system** - Login now extracts subdomain from hostname instead of requiring manual slug input, providing seamless organization portal access
- **Migrated database schema** - Updated organizations table to use subdomain field instead of slug, maintaining backward compatibility with existing data
- **Enhanced user experience** - Simplified login form by removing organization slug field requirement, authentication now automatically detects portal from subdomain
- **Active organization portals** - Current subdomains: test.petschedularpro.app, purrfectleapampered.petschedularpro.app, seths.petschedularpro.app, abc-grooming.petschedularpro.app
- **Enhanced security measures** - Removed hardcoded credentials from UI and documentation to prevent security risks
- **Fixed subdomain-based authentication** - Unified login endpoint supporting both automatic subdomain detection and manual input, works in development and production
- **Fixed report generation system** - Corrected authentication middleware and organization filtering for multi-tenant report generation
- **Fixed custom report creation** - Resolved permission issues and session data handling for custom report creation functionality
- **Implemented comprehensive help system** - Added dedicated help page under Other>Help with searchable documentation covering all system features
- **Enhanced user experience** - Created three-tier help navigation (sections → articles → detailed content) with search functionality
- **Added help menu integration** - Help option now available in Other dropdown menu with HelpCircle icon for easy access
- **Maintained comprehensive documentation** covering all system features and workflows
- **Fixed subdomain routing for production deployment** - Enhanced hostname extraction to properly handle both Replit (.replit.app) and custom domain (.petschedularpro.app) patterns
- **Added appointment color coding in appointments table** - Appointments now display with matching colors from calendar view for consistent visual identification
- **Improved debugging** - Added console logging for subdomain extraction to help diagnose routing issues in production
- **Enhanced help documentation system** - Added comprehensive help content with screenshots, covering all major features including client management, appointment scheduling, reports, user management, and troubleshooting
- **Integrated screenshot examples** - Help articles now include actual application screenshots to provide visual guidance for users
- **Expanded help content** - Added detailed step-by-step guides for advanced features like custom report building, role management, and system administration
- **Comprehensive ticket system implemented** - Added complete support ticket functionality with organization-level ticket creation, reply system, and superadmin management
- **Enhanced database schema** - Added tickets, ticketResponses, notifications, helpdeskTickets, helpdeskMessages, and newsletter tables for comprehensive support system
- **Notification system integrated** - Built real-time notification dropdown with unread count badges, multiple notification types, and mark-as-read functionality
- **Support page created** - Added dedicated support center with ticket creation, conversation threading, status tracking, and priority management
- **Superadmin ticket management** - Enhanced superadmin portal with ticket viewing, reply system, status updates, and organization stats dashboard
- **API endpoints completed** - Added full REST API support for tickets, ticket responses, notifications, and superadmin ticket management
- **Multi-tenant support isolation** - All ticket and notification data properly isolated by organizationId for complete tenant separation
- **Fixed appointment details modal display** - Enhanced AppointmentDetailsModal to properly display client and pet information for both regular client appointments and walk-in appointments, ensuring customer details are always visible
- **Enhanced calendar appointment cards** - Added fallback display text and debug logging to troubleshoot missing customer information display on calendar date appointments
- **Fixed boarding appointment creation JSON parsing error** - Corrected boarding modal API endpoint from non-existent /api/appointments/boarding to proper /api/appointments endpoint and aligned data structure with appointment schema requirements
- **Replaced calendar and appointments views with grooming section** - Created comprehensive grooming calendar with station-based layout, grooming appointment modal, and updated navigation to focus on service-specific workflows while maintaining all check-in/check-out functionality
- **Fixed calendar User icon errors** - Resolved "User is not defined" errors by updating all components to use User2 icon import from lucide-react
- **Multi-service appointment system completed** - Added comprehensive multi-service appointment modal with date range selection for boarding, combined service scheduling, and walk-in support
- **Enhanced appointment scheduling** - Implemented date range selection for boarding appointments and ability to combine multiple services in single booking
- **API integration completed** - Added multi-service appointment endpoint with proper organization isolation and parent-child appointment relationship structure
- **Multi-service grooming options verified** - Confirmed Bath Only service is available alongside Full Grooming in multi-service appointment modal
- **Post-checkout reschedule prompt implemented** - Added reschedule confirmation dialog after appointment checkout with options to schedule next appointment or skip
- **Pet deceased status functionality implemented** - Added ability to mark pets as deceased with date tracking, visual indicators, and status management through pet profile dropdown menu
- **Pet ownership transfer functionality implemented** - Added ability to transfer pets between clients while preserving all history, tags, and appointments through pet profile dropdown menu
- **Fixed pet birth date field** - Restored missing birth date field in pet-form-inline component for inline pet creation with proper date input and processing
- **Enhanced deceased pet filtering in appointment scheduling** - Updated both standard appointment modal and multi-service appointment modal to properly filter out deceased pets from selection, preventing new appointments from being scheduled for inactive pets
- **Enhanced client search in appointments** - Implemented searchable client selector in appointment modal using Command component for easy client lookup, similar to breed selection functionality
- **Enhanced appointments tab visibility** - Separated appointments into Today's Appointments, Upcoming Appointments, and Past Appointments sections with improved sorting and visual indicators for better upcoming appointment visibility
- **Fixed pet tagging system** - Enhanced pet modal with comprehensive tag management including create new tag capability, proper tag display, and add/remove functionality with search interface
- **Fixed auto check-in restrictions** - Prevented auto check-in for future scheduled appointments, now only applies to walk-in appointments on current date to avoid premature status changes
- **Fixed check-in sheet unknown tags** - Resolved "unknown tags" display issue by filtering out invalid tag data and proper null checking in print appointment component
- **Enhanced checkout flexibility** - Allow checkout for past appointments and completed status to enable updates to checkout information regardless of date
- **Added delete functionality to daily view** - Added delete appointment button to daily appointments view with confirmation dialog for better appointment management
- **Fixed critical authentication bug** - Resolved login failure issue caused by incorrect subdomain extraction in development environment, now properly handles .kirk.replit.dev domains and defaults to test organization
- **Fixed critical timezone date bug** - Resolved major issue where dates were displaying one day off from user selections throughout the application by implementing timezone-safe date handling utilities and updating all date operations to use formatLocalDate() function instead of direct Date constructors
- **Optimized clients tab performance** - Restructured clients interface from large card layout to compact collapsible list format, eliminating hundreds of individual API calls with new batch client tag fetching endpoint
- **Enhanced clients page with filtering and sorting** - Added comprehensive filtering options (All Clients, Recent Visits, Upcoming, New Clients) and sorting by name, pet count, visit count, and last visit date with ascending/descending order
- **Restored client card layout with improvements** - Changed from list format back to smaller, responsive client cards with quick stats, pet summaries, and improved visual hierarchy in grid layout
- **Fixed late appointment alert persistence** - Resolved issue where late appointment alerts would reappear after acknowledgment by adding local state tracking, immediate modal closure, and forced query refresh to prevent re-triggering
- **Achieved complete calendar parity** - Implemented identical functionality between boarding and grooming calendars including 4 sorting options (time, created, alphabetical, numerical), unified color-coding system, AppointmentDetailsModal with check-in/check-out/edit/delete actions, matching side panel with direct action buttons, and global sorting controls in both calendar and side panel views
- **Comprehensive kennel management system implemented** - Added KennelManagementModal with complete functionality to view current kennel occupants, edit kennel details, create new kennels, and delete existing kennels with full form validation, amenity selection, and pricing configuration
- **Fixed late appointment check-in capability** - Updated check-in button logic across boarding calendar, grooming calendar, appointment details modal, and batch operations to allow appointments with 'late' status to be checked in, ensuring late appointments remain fully functional after acknowledgment
- **Advanced Features Development Phase Complete** - Added comprehensive UI pages and API endpoints for 6 new feature categories: Recurring Schedules, Inventory Management, Business Analytics, Pet Health Tracking, Marketing Tools, and Staff Management
- **Navigation system enhanced** - Updated "Other" dropdown menu to include all new advanced features with proper routing and icon integration using Heart, Package, BarChart3, Mail, and UserCheck icons
- **Database schema preparation complete** - All new feature tables and relationships ready for implementation with proper multi-tenant organization isolation
- **Professional feature interfaces** - Created production-ready UI components with stats cards, data tables, modals, and comprehensive functionality layouts for each advanced feature category
- **Fixed check-in printing system** - Replaced overlay modal with new window approach, eliminating repeated sheets issue and providing proper print-friendly receipt format
- **Enhanced print functionality across all views** - Fixed non-working print buttons by adding comprehensive error handling, debugging logs, popup blocker detection, fallback print buttons, and improved window opening with proper dimensions
- **Fixed time format in print receipts** - Updated all time displays in check-in sheets to use 12-hour AM/PM format instead of military time for better readability
- **Added calendar plus buttons** - Implemented plus buttons on calendar dates in both grooming and boarding calendars for easy appointment creation with pre-selected dates
- **Fixed walk-in appointment submission** - Corrected form validation and schema refinement to properly handle walk-in appointment creation with required fields
- **Fixed appointment edit functionality** - Corrected edit button to properly load existing appointment information instead of creating new appointment scheduler, now supports both create and update modes
- **Enhanced check-in workflow** - Added automatic prompt after successful check-in asking if user wants to schedule additional future appointments for the same client, with pre-populated appointment modal for streamlined booking
- **Comprehensive print receipt enhancement** - Added complete check-in information including pet breed, weight, special notes, emergency contacts, payment breakdown (service fee, tax, tip), checkout times, late status indicators, and multi-service details to printable receipt
- **Added Current Service Requirements and Previous Service Notes fields** - Print receipt now includes dedicated sections for health notes/requirements and appointment notes as requested, ensuring all check-in information is captured on the printable sheet
- **Enhanced check-in modal with proper field labeling** - Updated check-in modal to clearly label fields as "Previous Service Notes" and "Current Service Requirements" matching the print receipt sections, with notes properly saving to appointment.notes and healthNotes respectively
- **Responsive modal design implementation** - Made client and pet editing modals fully responsive, scaling from mobile (95vw) to desktop (max-w-2xl) with responsive grid layouts for optimal field arrangement across all screen sizes
- **Single-page print receipt optimization** - Enhanced print CSS with compressed layouts, reduced margins, and page-break controls to ensure all receipt information fits on one page with proper font sizing for printing
- **Fixed current service requirements display** - Corrected check-in process to use updated appointment data from server response, ensuring healthNotes (Current Service Requirements) properly appear on printed receipts
- **Enhanced dashboard widget layout** - Fixed content overflow issues by adding proper text truncation, overflow controls, and responsive spacing to ensure all content stays within widget boundaries for professional appearance
- **Comprehensive boarding system implementation complete** - Added complete boarding calendar with kennel management, date range selection for boarding stays, and kennel assignment tracking
- **Database schema enhanced for boarding** - Created kennels and kennel_assignments tables with proper relationships for tracking pet boarding assignments with feeding, medication, and exercise schedules
- **Backend storage and API complete** - Implemented full kennel management API with CRUD operations, kennel assignment tracking, and boarding appointment creation with grooming service coordination
- **Boarding calendar navigation integrated** - Added boarding calendar to main navigation with dedicated route and PawPrint icon for easy access to boarding management features
- **Sample kennel data created** - Populated test environment with 5 sample kennels (2 small, 2 large, 1 custom suite) to demonstrate boarding system functionality
- **Batch check-in/check-out functionality implemented** - Added comprehensive batch processing for multiple pets per owner with individual customization options and global settings
- **Client special notes integration complete** - Check-in and checkout notes now automatically append to client's special notes with timestamps for permanent record keeping