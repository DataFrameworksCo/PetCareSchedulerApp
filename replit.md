# Purrfectlea Pampered Pets - Pet Grooming Management System

## Overview

This is a full-stack pet grooming management system providing comprehensive appointment scheduling, client management, and business operations for pet grooming services. It supports multi-tenant architecture, enabling various organizations to manage their operations with complete data isolation. The system aims to streamline operations, enhance client engagement, and provide robust management tools for pet grooming businesses.

## User Preferences

Preferred communication style: Simple, everyday language.

**CRITICAL REQUIREMENT**: This is a live application being used by clients. No changes can be made to functionality, UI, or behavior without explicit user consent. All modifications must be approved before implementation.

**Recent Changes (Feb 12, 2026)**:
- **HR & PAYROLL SYSTEM**: New comprehensive HR & Payroll page at `/hr-payroll` with searchable employee list and per-employee profile view. Admins can set pay rates (hourly/salary/commission), manage benefits & PTO, view/edit weekly timesheets, and compile weekly payroll with status tracking (Draft → Processed → Paid).
- **PAYROLL COMPILATION**: Weekly payroll compilation from time clock entries with automatic regular/overtime hour calculations (>40h = overtime at 1.5x). Payroll periods can be marked as paid for payroll processing.
- **DATABASE TABLES**: Added `payroll_periods` table for weekly payroll tracking with hours, pay rate, gross pay, and status.

**Previous Changes (Feb 10, 2026)**:
- **PET CRATE DELIVERY APP**: New companion app at `/pet-crate` for mobile delivery/pickup mileage tracking. Employees log trips (pickup/delivery/round-trip), enter miles, pet/client info, and locations. Mobile-first design with amber/orange theme.
- **MILEAGE TRACKING SYSTEM**: New "Mileage" tab under Time Clock showing employee mileage entries, total miles, reimbursement calculations. Admin section for setting per-mile rates per employee and viewing all employee mileage.
- **DATABASE TABLES**: Added `mileage_entries` (trip tracking) and `mileage_rates` (per-employee reimbursement rates with unique org+user constraint).
- **BENEFITS & PTO SYSTEM**: Added employee benefits management with PTO rates, sick days, insurance (health/dental/vision), retirement plans. Admins manage via employee timesheet modal; employees view on My Profile page.
- **MY PROFILE PAGE**: New page at `/my-profile` showing personal info, PTO/sick leave balances with progress bars, benefits details, and time-off request history. Accessible from sidebar and user dropdown.
- **TIME-OFF REQUEST FIX**: Fixed cache invalidation so time-off requests populate correctly in admin views immediately after submission. Fixed `storage.getUser` → `storage.getUserById` bug in approve/deny flow.
- **SEARCH & FILTER ON TIMESHEETS**: Added search and status filter to Manage Requests and All Timesheets admin tabs.

**Previous Changes (Aug 27, 2025)**:
- **NAVIGATION OVERHAUL**: Replaced top navigation bar with collapsible left sidebar navigation for better desktop experience
- **CHECK-IN SHEETS SYSTEM**: Added dedicated "Check-In Sheets" page for searching, filtering, and downloading appointment check-in sheets as PDFs
- **PRINT SYSTEM CHANGE**: Print buttons now download PDF files instead of direct printing - users download the PDF and print it themselves for better control and compatibility
- **SEARCH IMPROVEMENTS**: All search functionality throughout the application now displays results in alphabetical order for better usability
- **FILE UPLOAD ENHANCEMENT**: Pet photo upload limit increased from 5MB to 25MB to support larger image files

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **UI Library**: Radix UI components with shadcn/ui
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query for server state
- **Routing**: Wouter
- **Build Tool**: Vite
- **Design Principles**: Responsive, mobile-first approach with touch-friendly interactions; professional interfaces for advanced features.
- **Navigation**: Collapsible left sidebar for desktop, mobile-friendly top/bottom navigation bars

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **Database**: PostgreSQL with Neon serverless
- **ORM**: Drizzle ORM
- **Authentication**: Session-based authentication with bcrypt password hashing; supports organization-based login and subdomain-based portal access.
- **Session Management**: express-session with PostgreSQL store
- **Architecture**: Multi-tenant design with `organizationId` for data isolation across all tables.

### Key Features & Design Decisions
- **Database Schema**: Relational database with entities for Clients, Pets, Appointments, Users, Business Operations, Organizations, Kennels, Tickets, Notifications, and Newsletter.
- **User Interface**: Customizable widget-based dashboard with drag-and-drop, monthly calendar view with appointment visualization and color-coding, expandable client cards, modal-based appointment creation with conflict detection.
- **Authentication & Authorization**: Secure session management, role-based permissions, bcrypt password hashing. Strong password requirements implemented.
- **Data Flow**: Client requests processed by Express.js, authenticated, permission-checked, database operations via Drizzle ORM, API responses to React frontend, TanStack Query for state management.
- **Appointment System**: Comprehensive scheduling for grooming and boarding, multi-service appointments, walk-in support, check-in/checkout workflows with printing capabilities, reschedule prompts, and status tracking. Includes kennel management for boarding.
- **Client & Pet Management**: Client and pet profiles, pet ownership transfer, pet deceased status tracking, searchable client and breed selectors, comprehensive tag management.
- **Business Operations**: Manages hours, closure dates, locations, and tags.
- **Reporting**: Multi-tenant report generation system.
- **Help System**: Comprehensive, searchable in-app documentation with visual guides.
- **Support System**: Integrated ticket system with organization-level creation, replies, and notifications.
- **Advanced Features**: UI pages and API endpoints designed for Recurring Schedules, Inventory Management, Business Analytics, Pet Health Tracking, Marketing Tools, and Staff Management.
- **Print Functionality**: PDF generation system for check-in sheets/receipts with detailed information, proper time formats, and single-page optimization. Print buttons download PDF files for user printing rather than direct browser printing. Dedicated Check-In Sheets page for searching and PDF generation. All search results display alphabetically across the application.

## External Dependencies

- **Payment Processing**: Square Integration (for subscriptions and optional payments), React Stripe.js (for payment forms).
- **Development Tools**: Vite Plugins (runtime error overlay, cartographer), ESBuild (for production optimization).
- **UI Components**: Radix UI (accessible component primitives), Lucide Icons (consistent icon library), DND Kit (drag and drop functionality).
- **Database**: Neon (serverless PostgreSQL).