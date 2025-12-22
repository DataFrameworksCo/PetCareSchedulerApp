# Pet Grooming Management System - Design Guidelines

## Design Approach

**Selected Approach**: Design System - Material Design + Linear-inspired aesthetics

**Justification**: As an information-dense admin dashboard prioritizing efficiency and business operations, this project requires systematic component patterns, clear data hierarchy, and consistent interaction models. Drawing from Material Design's robust component library combined with Linear's clean, modern aesthetic creates a professional foundation for productivity tools.

**Key Design Principles**:
- Data clarity over decoration
- Predictable interaction patterns
- Scannable information architecture
- Professional business aesthetic

---

## Typography System

**Font Stack**: Inter (via Google Fonts CDN)
- Primary UI: Inter 400 (Regular), 500 (Medium), 600 (Semibold)

**Type Scale**:
- Page Headers: text-2xl font-semibold (24px)
- Section Headers: text-lg font-semibold (18px)
- Card Titles: text-base font-medium (16px)
- Body Text: text-sm (14px)
- Captions/Labels: text-xs (12px)
- Data Tables: text-sm font-medium for headers, text-sm regular for content

---

## Layout System

**Sidebar Navigation**: Fixed left sidebar, 256px width (w-64)
- Logo/branding area at top
- Navigation items with icons (Heroicons library)
- User profile section at bottom

**Main Content Area**: Full remaining viewport width
- Top bar: h-16, contains page title, search, notifications, user avatar
- Content wrapper: max-w-7xl with px-6 py-8 spacing

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8
- Card padding: p-6
- Section gaps: space-y-6
- Grid gaps: gap-4 or gap-6
- Button padding: px-4 py-2

**Grid Patterns**:
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Data tables: full-width single column
- Client/pet listings: grid-cols-1 md:grid-cols-2 xl:grid-cols-3

---

## Component Library

### Navigation Components
- **Sidebar Menu Items**: Icon + label, full width, subtle hover state
- **Top Bar**: Breadcrumbs, global search, notification bell, user dropdown

### Data Display
- **Stats Cards**: Clean white backgrounds, large numbers with labels, optional trend indicators
- **Data Tables**: Sticky headers, row hover states, sortable columns, pagination
- **Calendar Views**: Month/week/day toggle, color-coded appointments, time slots
- **Profile Cards**: Pet/client cards with thumbnail, name, key details, action menu

### Forms & Inputs
- **Input Fields**: Consistent height (h-10), subtle borders, clear labels above
- **Dropdowns**: Native select styling with custom arrow icon
- **Date/Time Pickers**: Calendar popup for scheduling
- **File Upload**: Drag-drop zone for pet photos

### Action Elements
- **Primary Buttons**: Medium size, rounded corners (rounded-md)
- **Secondary Buttons**: Outlined style
- **Icon Buttons**: For quick actions in tables/cards
- **Floating Action Button**: For primary action like "New Appointment"

### Overlays
- **Modals**: Centered, max-w-2xl, overlay backdrop with blur
- **Slide-out Panels**: Right-side drawer for detailed views (appointment details, pet profiles)
- **Tooltips**: Small, contextual help text

---

## Page-Specific Layouts

### Dashboard Home
- Top row: 4 stat cards (total clients, appointments today, revenue, pending bookings)
- Middle: Today's appointment calendar + upcoming appointments list (2-column)
- Bottom: Recent activity feed

### Calendar View
- Full-width calendar component
- Sidebar filters: staff member, service type, status
- Appointment cards show: pet name, owner, service, time, staff assigned

### Client/Pet Management
- Search/filter bar at top
- Grid of client cards with pet count indicator
- Each card: client name, contact info, number of pets, last visit date
- Click opens slide-out with full client details + pet roster

### Appointment Scheduling
- Split view: calendar on left (60%), booking form on right (40%)
- Form sections: client selection, pet selection, service, staff, date/time, notes
- Service duration auto-blocks calendar time

---

## Icons & Assets

**Icon Library**: Heroicons (outline style for navigation, solid for actions)

**Images**: No hero images required - this is an admin dashboard
- Pet profile thumbnails in cards (small, rounded)
- User avatars in top bar and staff lists
- Placeholder image component for pets without photos

---

## Animations

Minimal, functional animations only:
- Sidebar collapse/expand transition
- Modal fade-in
- Table row hover state
- Loading spinners for data fetch operations