import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  HelpCircle, 
  Search, 
  ChevronRight,
  Users,
  Calendar,
  CalendarDays,
  ChartBar,
  DollarSign,
  Settings,
  FormInput,
  Shield,
  Clock,
  BookOpen,
  FileText,
  Heart,
  Tag,
  MapPin,
  Building,
  ArrowLeft
} from "lucide-react";

// Help sections data
const helpSections = [
  {
    id: "getting-started",
    title: "Getting Started",
    icon: BookOpen,
    description: "Learn the basics of using Pet Scheduler Pro",
    content: [
      {
        title: "Welcome to Pet Scheduler Pro",
        content: "Welcome to your comprehensive pet grooming and boarding management system! This guide will help you get started with all the features and capabilities.\n\nKEY FEATURES:\n• Complete client and pet management\n• Appointment scheduling with walk-in support\n• Calendar integration with color coding\n• Payment tracking and invoicing\n• Custom reporting and analytics\n• Staff management with role-based access\n• Mobile-friendly responsive design\n\nGETTING STARTED:\n1. Log in with your credentials\n2. Set up your business profile and hours\n3. Add your first client and pet\n4. Schedule your first appointment\n5. Explore the dashboard features\n\nThis system streamlines your pet care business operations and provides excellent service to your clients.\n\nGETTING STARTED WITH YOUR ORGANIZATION:\nThe screenshot below shows the login interface where you can access your organization's portal or create a new one. Use your organization's subdomain URL for direct access.",
        screenshot: "image_1752512008884.png"
      },
      {
        title: "First Time Setup Guide",
        content: "INITIAL SYSTEM SETUP:\n\n1. BUSINESS PROFILE (15 minutes)\n   • Go to Settings → Business Information\n   • Enter your business name and contact details\n   • Set your address and service area\n   • Upload your business logo if desired\n\n2. BUSINESS HOURS (10 minutes)\n   • Navigate to Settings → Business Hours\n   • Set your operating hours for each day\n   • Configure lunch breaks or closed periods\n   • Add special holiday hours\n\n3. STAFF SETUP (10 minutes)\n   • Visit User Management to add staff\n   • Assign appropriate roles (Admin, Staff)\n   • Set up user permissions\n   • Provide login credentials to team members\n\n4. SERVICE TYPES (10 minutes)\n   • Define your service categories\n   • Set default durations for each service\n   • Configure pricing if desired\n   • Create service-specific notes templates\n\n5. BASIC TAGS (5 minutes)\n   • Create common tags for pets (Aggressive, Anxious, VIP)\n   • Set up color coding for visual identification\n   • Create client-specific tags if needed\n\nONCE SETUP IS COMPLETE:\n• Add your first client and pet\n• Schedule a test appointment\n• Explore the dashboard features\n• Review help documentation for advanced features"
      },
      {
        title: "Navigation Overview",
        content: "SYSTEM NAVIGATION:\n\n1. MAIN DASHBOARD\n   • Central hub showing today's appointments\n   • Quick stats and important alerts\n   • Customizable widgets for your workflow\n   • Access to all major features\n\n2. PRIMARY NAVIGATION\n   • Dashboard: Overview and quick actions\n   • Calendar: Monthly appointment view\n   • Appointments: List view of all appointments\n   • Clients: Client and pet management\n   • Other Menu: Reports, Accounting, Settings, Help\n\n3. QUICK ACTIONS\n   • '+' buttons for rapid data entry\n   • Search bars for finding records\n   • Status indicators for appointments\n   • Action buttons on each record\n\n4. HELP SYSTEM\n   • Access through Other → Help menu\n   • Searchable documentation\n   • Step-by-step guides for all features\n   • Troubleshooting section\n\nTIPS:\n• Use search to quickly find clients\n• Learn keyboard shortcuts for faster navigation\n• Customize dashboard widgets for your workflow\n• Use the back button to return to previous pages"
      }
    ]
  },
  {
    id: "clients",
    title: "Client Management",
    icon: Users,
    description: "Learn how to manage clients and their pets",
    content: [
      {
        title: "Adding New Clients",
        content: "HOW TO ADD A NEW CLIENT:\n\n1. NAVIGATE TO CLIENTS\n   • Click 'Clients' in the main navigation\n   • You'll see the client database with search functionality\n\n2. CREATE CLIENT RECORD\n   • Click the blue 'Add Client' button (top right)\n   • Fill in required fields marked with *:\n     - Full Name (required)\n     - Phone Number (required)\n     - Email Address (optional but recommended)\n     - Full Address (optional)\n\n3. ADDITIONAL INFORMATION\n   • Add any special notes about the client\n   • Include preferences or important information\n   • Set up contact preferences if needed\n\n4. SAVE THE CLIENT\n   • Click 'Save' to create the client record\n   • The client will appear in your client list\n   • You can now add pets to this client\n\nTIP: Use the search bar to quickly find existing clients before creating duplicates.\n\nEXAMPLE CLIENT PROFILE:\nThe screenshot below shows a sample client profile for Logan Donald with contact information and pet details including an 'Aggressive' tag for safety alerts.",
        screenshot: "image_1752463220275.png"
      },
      {
        title: "Managing Pet Profiles",
        content: "HOW TO MANAGE PET PROFILES:\n\n1. ADDING PETS TO A CLIENT\n   • Open the client's profile page\n   • Click the 'Pets' section to expand it\n   • Click the '+' button to add a new pet\n\n2. PET INFORMATION REQUIRED\n   • Pet Name (required)\n   • Breed (searchable dropdown with hundreds of options)\n   • Age or Date of Birth\n   • Gender (Male, Female, Male Neutered, Female Spayed)\n   • Color and markings\n   • Weight and size\n\n3. BEHAVIORAL INFORMATION\n   • Temperament notes\n   • Special handling requirements\n   • Medical conditions or allergies\n   • Behavioral alerts or warnings\n\n4. TAGS AND CATEGORIES\n   • Add relevant tags (Aggressive, Anxious, VIP, etc.)\n   • Tags appear in bright colors for quick identification\n   • Use tags to alert staff of special needs\n   • Create custom tags as needed\n\nTIP: Detailed pet profiles help ensure consistent, quality care and staff safety.\n\nSCREENSHOT GUIDE:\n[Image shows the pet profile form with breed dropdown and gender selection]"
      },
      {
        title: "Client Search and Filtering",
        content: "HOW TO SEARCH AND FILTER CLIENTS:\n\n1. SEARCH FUNCTIONALITY\n   • Use the search bar at the top of the clients page\n   • Search by client name, phone number, or email\n   • Results appear instantly as you type\n   • Click on any client to view their profile\n\n2. ADVANCED FILTERING\n   • Filter by client status (Active, Inactive)\n   • Filter by date range (New clients, Recent visits)\n   • Filter by service type preferences\n   • Filter by location or area\n\n3. CLIENT LIST MANAGEMENT\n   • Sort by name, date added, or last visit\n   • View client summary information\n   • Quick actions from the client list\n   • Export client lists for marketing\n\n4. BULK OPERATIONS\n   • Select multiple clients for bulk actions\n   • Send group communications\n   • Update multiple records at once\n   • Export selected client data\n\n5. CLIENT ANALYTICS\n   • View client visit frequency\n   • Track client lifetime value\n   • Identify top clients\n   • Monitor client retention rates\n\nTIP: Regular client database maintenance helps with business growth and customer service.\n\nSCREENSHOT GUIDE:\n[Image shows the client search interface with filter options]"
      }
    ]
  },
  {
    id: "appointments",
    title: "Appointment Management",
    icon: CalendarDays,
    description: "Learn to schedule and manage appointments",
    content: [
      {
        title: "Creating Regular Appointments",
        content: "HOW TO CREATE REGULAR APPOINTMENTS:\n\n1. APPOINTMENT CREATION OPTIONS\n   • From Calendar: Click any date to create appointment\n   • From Appointments: Click 'Schedule New Appointment' button\n   • From Client Profile: Click 'Schedule Appointment' in client actions\n\n2. BASIC APPOINTMENT INFORMATION\n   • Select Client: Choose from existing clients or create new\n   • Select Pet: Choose from client's pets\n   • Date and Time: Pick available slot\n   • Duration: Set appointment length (15min, 30min, 1hr, etc.)\n   • Service Type: Grooming, Boarding, Veterinary, etc.\n\n3. ADVANCED APPOINTMENT SETTINGS\n   • Appointment Color: Choose color for calendar display\n   • Special Notes: Add service-specific instructions\n   • Price: Set service cost if applicable\n   • Recurring: Set up weekly/monthly repeat appointments\n\n4. APPOINTMENT CONFIRMATION\n   • Review all details before saving\n   • The appointment appears on calendar immediately\n   • Client receives confirmation if email is set up\n   • Staff can view appointment details\n\n5. APPOINTMENT STATUS TRACKING\n   • Scheduled: Initial appointment state\n   • Checked-in: Client has arrived\n   • In Progress: Service is being performed\n   • Completed: Service finished\n   • Cancelled: Appointment cancelled\n\nTIP: Use appointment colors to quickly identify different service types on the calendar.\n\nSCREENSHOT GUIDE:\n[Image shows the appointment creation form with client selection and time picker]"
      },
      {
        title: "Walk-in Appointments",
        content: "HOW TO HANDLE WALK-IN APPOINTMENTS:\n\n1. WALK-IN CUSTOMER ARRIVES\n   • Click 'Schedule New Appointment' button\n   • Toggle 'Walk-in or Phone Appointment' switch\n   • System will switch to walk-in mode\n\n2. WALK-IN INFORMATION REQUIRED\n   • Customer Name (temporary)\n   • Contact Phone Number\n   • Pet Name\n   • Pet Breed\n   • Pet Gender (optional)\n   • Service Type and Duration\n\n3. WALK-IN ADVANTAGES\n   • No need to create full client profile\n   • Faster check-in process\n   • Still tracked in system\n   • Can be converted to regular client later\n\n4. CONVERTING WALK-IN TO REGULAR CLIENT\n   • After service completion\n   • Click 'Convert to Client' button\n   • Fill in complete client and pet information\n   • Previous walk-in appointments will be linked\n\n5. WALK-IN APPOINTMENT TRACKING\n   • Appears on calendar with 'Walk-in' label\n   • Different color coding for easy identification\n   • Full check-in/check-out process available\n   • Payment tracking works the same\n\nTIP: Walk-ins are perfect for busy days when you need to serve customers quickly.\n\nSCREENSHOT GUIDE:\n[Image shows the walk-in appointment toggle and simplified form]"
      },
      {
        title: "Appointment Check-in Process",
        content: "HOW TO CHECK-IN APPOINTMENTS:\n\n1. APPOINTMENT ARRIVAL\n   • Client arrives for scheduled appointment\n   • Staff locates appointment in system\n   • Appointment status should be 'Scheduled'\n\n2. CHECK-IN PROCEDURE\n   • Click 'Check In' button on appointment\n   • Add any arrival notes or special instructions\n   • System automatically timestamps the check-in\n   • Status changes to 'Checked-in'\n\n3. AUTOMATIC RECEIPT GENERATION\n   • Check-in receipt prints automatically\n   • Contains appointment details and time\n   • Includes pet information and service type\n   • Provides estimated completion time\n\n4. SERVICE PROGRESSION\n   • Click 'Start Service' to begin work\n   • Status changes to 'In Progress'\n   • Staff can add service notes during work\n   • Update progress as needed\n\n5. SERVICE COMPLETION\n   • Click 'Complete Service' when finished\n   • Add final service notes\n   • Status changes to 'Completed'\n   • Ready for checkout process\n\nTIP: Use the check-in notes to communicate special instructions to service staff.\n\nSCREENSHOT GUIDE:\n[Image shows the check-in interface with status progression buttons]"
      },
      {
        title: "Appointment Status Management",
        content: "HOW TO MANAGE APPOINTMENT STATUS:\n\n1. APPOINTMENT STATUS TYPES\n   • Scheduled: Appointment is booked\n   • Confirmed: Client has confirmed attendance\n   • Checked-in: Client has arrived\n   • In Progress: Service is being performed\n   • Completed: Service finished successfully\n   • Cancelled: Appointment was cancelled\n   • No Show: Client didn't show up\n\n2. STATUS CHANGE WORKFLOW\n   • Status changes follow logical progression\n   • Each status has specific actions available\n   • Staff can add notes at each status change\n   • Status history is tracked for reference\n\n3. AUTOMATED STATUS UPDATES\n   • Check-in automatically updates status\n   • Service completion triggers status change\n   • Overdue appointments flagged automatically\n   • No-show detection after grace period\n\n4. MANUAL STATUS OVERRIDES\n   • Staff can manually change status if needed\n   • Requires reason for manual changes\n   • Manager approval for certain changes\n   • Audit trail maintained for all changes\n\n5. STATUS REPORTING\n   • Daily status summaries\n   • No-show rate tracking\n   • Service completion metrics\n   • Staff performance indicators\n\nTIP: Consistent status management helps with scheduling efficiency and customer service.\n\nSCREENSHOT GUIDE:\n[Image shows the appointment status dropdown with all available options]"
      }
    ]
  },
  {
    id: "calendar",
    title: "Calendar Management",
    icon: Calendar,
    description: "Master the calendar view and scheduling",
    content: [
      {
        title: "Calendar Navigation",
        content: "HOW TO USE THE CALENDAR:\n\n1. CALENDAR OVERVIEW\n   • Monthly view showing all appointments\n   • Color-coded appointments for easy identification\n   • Today's date highlighted\n   • Navigation arrows for previous/next months\n\n2. APPOINTMENT VISUALIZATION\n   • Each appointment shows time and pet name\n   • Custom colors for different service types\n   • Walk-in appointments have special indicators\n   • Status indicators show appointment progress\n\n3. CALENDAR INTERACTIONS\n   • Click any date to create new appointment\n   • Click appointment to view details\n   • Drag appointments to reschedule (if enabled)\n   • Right-click for context menu options\n\n4. CALENDAR FILTERING\n   • Filter by service type (Grooming, Boarding)\n   • Filter by appointment status\n   • Filter by specific staff members\n   • Search for specific clients or pets\n\n5. MOBILE CALENDAR VIEW\n   • Responsive design for mobile devices\n   • Touch-friendly appointment creation\n   • Swipe navigation between months\n   • Optimized for tablet use\n\nTIP: Use different colors for different service types to quickly identify appointment types.\n\nSCREENSHOT GUIDE:\n[Image shows the calendar interface with color-coded appointments and navigation]"
      },
      {
        title: "Appointment Color Coding",
        content: "HOW TO USE APPOINTMENT COLORS:\n\n1. COLOR SELECTION\n   • Choose colors when creating appointments\n   • Color picker allows custom colors\n   • Colors appear on calendar and appointment lists\n   • Consistent across all views\n\n2. RECOMMENDED COLOR SCHEME\n   • Blue: Standard grooming appointments\n   • Green: Boarding services\n   • Red: Urgent or emergency appointments\n   • Purple: VIP or special clients\n   • Orange: Walk-in appointments\n   • Yellow: Follow-up appointments\n\n3. COLOR CODING BENEFITS\n   • Quick visual identification\n   • Easier schedule planning\n   • Staff can quickly identify priorities\n   • Reduces scheduling errors\n\n4. CUSTOMIZATION OPTIONS\n   • Each appointment can have unique color\n   • Colors can be changed after creation\n   • Consistent across calendar and lists\n   • Helps with capacity planning\n\n5. TEAM COORDINATION\n   • Establish color standards for your team\n   • Train staff on color meanings\n   • Use colors to indicate special requirements\n   • Create color legend for reference\n\nTIP: Develop a consistent color scheme and train all staff on the meanings.\n\nSCREENSHOT GUIDE:\n[Image shows the color picker interface and calendar with various colored appointments]"
      },
      {
        title: "Calendar Printing and Export",
        content: "HOW TO PRINT AND EXPORT CALENDAR:\n\n1. PRINT CALENDAR\n   • Click 'Print' button on calendar page\n   • Select date range to print\n   • Choose print format (daily, weekly, monthly)\n   • Include or exclude appointment details\n\n2. EXPORT OPTIONS\n   • Export to PDF for sharing\n   • Export to Excel for analysis\n   • Export to Google Calendar\n   • Export to Outlook calendar\n\n3. SHARING CALENDARS\n   • Share with staff members\n   • Send to clients for confirmation\n   • Post on website or social media\n   • Email to business partners\n\n4. CALENDAR BACKUP\n   • Automatic cloud backups\n   • Manual export for local backup\n   • Historical calendar data\n   • Recovery from backups\n\n5. INTEGRATION OPTIONS\n   • Sync with external calendars\n   • API integration for third-party apps\n   • Mobile app synchronization\n   • Real-time updates across devices\n\nTIP: Regular calendar exports provide backup and can be shared with team members.\n\nSCREENSHOT GUIDE:\n[Image shows the print dialog and export options for the calendar]"
      }
    ]
  },
  {
    id: "reports",
    title: "Reports & Analytics",
    icon: ChartBar,
    description: "Generate reports and analyze your business",
    content: [
      {
        title: "Standard Reports",
        content: "AVAILABLE STANDARD REPORTS:\n\n1. DAILY REPORTS\n   • Daily appointment summary\n   • Revenue breakdown by service\n   • Client visit statistics\n   • Staff productivity metrics\n   • No-show and cancellation rates\n\n2. WEEKLY REPORTS\n   • Weekly appointment trends\n   • Service type popularity\n   • Peak hours analysis\n   • Staff scheduling efficiency\n   • Client retention metrics\n\n3. MONTHLY REPORTS\n   • Monthly revenue summary\n   • Client growth statistics\n   • Service performance analysis\n   • Seasonal trend identification\n   • Year-over-year comparisons\n\n4. CLIENT REPORTS\n   • Individual client history\n   • Pet service records\n   • Payment and billing history\n   • Appointment frequency analysis\n   • Special needs documentation\n\n5. FINANCIAL REPORTS\n   • Revenue by service type\n   • Payment method analysis\n   • Outstanding balances\n   • Discount and promotion tracking\n   • Expense categorization\n\nTIP: Run reports regularly to identify trends and make data-driven business decisions.\n\nREPORTS INTERFACE:\nThe screenshot below shows the reports dashboard with options to generate End of Day and End of Week reports, plus filtering options for different report types.",
        screenshot: "image_1752432738924.png"
      },
      {
        title: "Custom Report Builder",
        content: "HOW TO CREATE CUSTOM REPORTS:\n\n1. ACCESSING REPORT BUILDER\n   • Go to Reports → Custom Reports\n   • Click 'Create Custom Report'\n   • Select report type and parameters\n\n2. REPORT PARAMETERS\n   • Date Range: Select specific periods\n   • Clients: Include specific clients or all\n   • Services: Filter by service types\n   • Staff: Include specific staff members\n   • Status: Filter by appointment status\n\n3. DATA FIELDS\n   • Select which data columns to include\n   • Choose sorting and grouping options\n   • Add calculated fields if needed\n   • Configure summary statistics\n\n4. REPORT FORMATTING\n   • Choose report layout (Table, Chart, Summary)\n   • Set column widths and alignment\n   • Add headers and footers\n   • Configure page breaks\n\n5. SAVING AND SHARING\n   • Save report templates for reuse\n   • Export to PDF or Excel\n   • Schedule automated report generation\n   • Share with team members\n\nTIP: Create templates for frequently used reports to save time.\n\nCUSTOM REPORT INTERFACE:\nThe screenshot below shows the custom report builder with options to select data fields, set date ranges, and configure report parameters.",
        screenshot: "image_1752508796476.png"
      }
    ]
  },
  {
    id: "business-management",
    title: "Business Management",
    icon: Building,
    description: "Comprehensive business operations and management",
    content: [
      {
        title: "Client Retention Strategies",
        content: "HOW TO IMPROVE CLIENT RETENTION:\n\n1. CLIENT COMMUNICATION\n   • Send appointment reminders 24-48 hours in advance\n   • Follow up after appointments with satisfaction surveys\n   • Send birthday greetings for pets\n   • Share seasonal care tips and advice\n   • Notify clients of promotions and special offers\n\n2. LOYALTY PROGRAMS\n   • Create punch card systems for frequent visitors\n   • Offer discounts for referrals\n   • Implement service package deals\n   • Reward long-term clients with special pricing\n   • Create VIP client categories with perks\n\n3. SERVICE EXCELLENCE\n   • Maintain detailed pet profiles for personalized care\n   • Track pet preferences and special needs\n   • Document behavioral issues for safety\n   • Provide consistent quality across all services\n   • Train staff in customer service excellence\n\n4. FEEDBACK MANAGEMENT\n   • Collect client feedback after each visit\n   • Address concerns promptly and professionally\n   • Implement suggestions for service improvement\n   • Monitor online reviews and respond appropriately\n   • Use feedback to identify training needs\n\n5. CLIENT ANALYTICS\n   • Track visit frequency and patterns\n   • Identify at-risk clients who haven't visited recently\n   • Analyze service preferences by client\n   • Monitor seasonal trends in client behavior\n   • Measure client lifetime value\n\nTIP: Consistent, personalized service builds strong client relationships and increases retention rates."
      },
      {
        title: "Staff Training & Development",
        content: "HOW TO TRAIN AND DEVELOP STAFF:\n\n1. ONBOARDING PROCESS\n   • Create comprehensive training manuals\n   • Assign experienced staff as mentors\n   • Provide hands-on training with supervision\n   • Review safety protocols and procedures\n   • Ensure understanding of customer service standards\n\n2. ONGOING EDUCATION\n   • Schedule regular training sessions\n   • Attend industry conferences and workshops\n   • Provide access to online learning resources\n   • Encourage professional certifications\n   • Share best practices across the team\n\n3. PERFORMANCE MANAGEMENT\n   • Set clear performance expectations\n   • Conduct regular performance reviews\n   • Provide constructive feedback\n   • Recognize and reward excellent performance\n   • Address performance issues promptly\n\n4. TEAM BUILDING\n   • Organize team meetings and discussions\n   • Encourage collaboration and communication\n   • Plan team-building activities\n   • Foster a positive work environment\n   • Promote work-life balance\n\n5. CAREER DEVELOPMENT\n   • Identify advancement opportunities\n   • Provide leadership training for promising staff\n   • Support professional development goals\n   • Create clear career progression paths\n   • Offer cross-training opportunities\n\nTIP: Well-trained, motivated staff provide better service and have higher job satisfaction."
      },
      {
        title: "Marketing & Promotions",
        content: "HOW TO MARKET YOUR BUSINESS:\n\n1. DIGITAL MARKETING\n   • Create and maintain social media presence\n   • Develop a professional website\n   • Use search engine optimization (SEO)\n   • Implement Google My Business listing\n   • Create email marketing campaigns\n\n2. LOCAL MARKETING\n   • Partner with local veterinarians\n   • Participate in community events\n   • Sponsor local pet shows or events\n   • Distribute flyers in pet-friendly locations\n   • Build relationships with pet stores\n\n3. REFERRAL PROGRAMS\n   • Offer incentives for client referrals\n   • Create referral tracking systems\n   • Reward both referrer and new client\n   • Promote referral program to existing clients\n   • Track referral program effectiveness\n\n4. PROMOTIONAL CAMPAIGNS\n   • Create seasonal promotions\n   • Offer new client discounts\n   • Develop package deals for multiple services\n   • Run limited-time special offers\n   • Create holiday-themed promotions\n\n5. CUSTOMER REVIEWS\n   • Encourage satisfied clients to leave reviews\n   • Respond to all reviews professionally\n   • Address negative reviews constructively\n   • Use reviews in marketing materials\n   • Monitor review platforms regularly\n\nTIP: Consistent marketing efforts help attract new clients and retain existing ones."
      },
      {
        title: "Financial Management",
        content: "HOW TO MANAGE BUSINESS FINANCES:\n\n1. REVENUE TRACKING\n   • Monitor daily, weekly, and monthly revenue\n   • Track revenue by service type\n   • Analyze seasonal revenue patterns\n   • Compare actual vs. projected revenue\n   • Identify revenue growth opportunities\n\n2. EXPENSE MANAGEMENT\n   • Track all business expenses\n   • Categorize expenses for tax purposes\n   • Monitor supply costs and inventory\n   • Analyze expense trends over time\n   • Identify cost-saving opportunities\n\n3. PRICING STRATEGIES\n   • Research competitor pricing\n   • Calculate service costs including overhead\n   • Test different pricing models\n   • Consider value-based pricing\n   • Regularly review and adjust prices\n\n4. CASH FLOW MANAGEMENT\n   • Monitor accounts receivable\n   • Track payment collection rates\n   • Manage seasonal cash flow variations\n   • Plan for major expenses and investments\n   • Maintain appropriate cash reserves\n\n5. FINANCIAL REPORTING\n   • Generate regular financial statements\n   • Create budget vs. actual reports\n   • Analyze profitability by service\n   • Prepare tax documentation\n   • Share financial updates with stakeholders\n\nTIP: Regular financial monitoring helps identify trends and make informed business decisions."
      }
    ]
  },
  {
    id: "user-management",
    title: "User Management & Security",
    icon: Shield,
    description: "Manage staff accounts and permissions",
    content: [
      {
        title: "Adding Staff Members",
        content: "HOW TO ADD STAFF MEMBERS:\n\n1. ACCESSING USER MANAGEMENT\n   • Go to Other → User Management\n   • Click 'Users' tab\n   • View existing staff members\n\n2. CREATING NEW USER\n   • Click 'Create User' button\n   • Enter staff member information:\n     - Username (required)\n     - Email address\n     - First and Last Name\n     - Phone number\n\n3. INITIAL PASSWORD SETUP\n   • Set temporary password\n   • Require password change on first login\n   • Send credentials securely to staff member\n   • Verify login works properly\n\n4. ACCOUNT ACTIVATION\n   • Activate user account\n   • Assign to appropriate roles\n   • Test permissions and access\n   • Provide training on system use\n\n5. ONGOING MANAGEMENT\n   • Monitor user activity\n   • Update permissions as needed\n   • Handle password reset requests\n   • Deactivate accounts when staff leaves\n\nTIP: Use strong passwords and require regular password changes for security.\n\nSCREENSHOT GUIDE:\n[Image shows the user creation form with all required fields]"
      },
      {
        title: "Role-Based Permissions",
        content: "HOW TO MANAGE ROLES AND PERMISSIONS:\n\n1. UNDERSTANDING ROLES\n   • Admin: Full system access\n   • Manager: Most features, limited settings\n   • Staff: Daily operations, limited admin\n   • Read-Only: View access only\n\n2. CREATING CUSTOM ROLES\n   • Go to User Management → Roles tab\n   • Click 'Create Role'\n   • Enter role name and description\n   • Configure specific permissions\n\n3. PERMISSION CATEGORIES\n   • Clients: View, Create, Edit, Delete\n   • Appointments: View, Create, Edit, Delete\n   • Reports: View, Create, Edit, Delete\n   • Users: View, Create, Edit, Delete\n   • Settings: Access to system settings\n\n4. ASSIGNING ROLES\n   • Select user from user list\n   • Edit user permissions\n   • Assign one or more roles\n   • Test permissions thoroughly\n\n5. PERMISSION BEST PRACTICES\n   • Principle of least privilege\n   • Regular permission reviews\n   • Document role responsibilities\n   • Train staff on their permissions\n   • Monitor for unauthorized access\n\nTIP: Regularly review and update permissions to maintain security.\n\nUSER MANAGEMENT INTERFACE:\nThe screenshot below shows the user management interface where you can view staff members, edit their permissions, and manage roles within your organization.",
        screenshot: "image_1752516764318.png"
      }
    ]
  },
  {
    id: "advanced-features",
    title: "Advanced Features",
    icon: Settings,
    description: "Advanced system features and customization",
    content: [
      {
        title: "Dashboard Customization",
        content: "HOW TO CUSTOMIZE YOUR DASHBOARD:\n\n1. DASHBOARD WIDGETS\n   • Drag and drop widgets to reorganize layout\n   • Add/remove widgets based on your needs\n   • Resize widgets for optimal viewing\n   • Create custom dashboard layouts\n\n2. WIDGET TYPES AVAILABLE\n   • Today's Appointments summary\n   • Quick Stats (clients, revenue, etc.)\n   • Recent Activity feed\n   • Upcoming Appointments list\n   • Revenue Charts and graphs\n   • Staff Performance metrics\n\n3. PERSONALIZATION OPTIONS\n   • Set default dashboard view\n   • Choose color schemes\n   • Configure notification preferences\n   • Set up quick action buttons\n\n4. MOBILE DASHBOARD\n   • Responsive design adapts to screen size\n   • Touch-friendly interface\n   • Swipe gestures for navigation\n   • Optimized for tablet use\n\n5. DASHBOARD ANALYTICS\n   • Track most-used features\n   • Monitor system performance\n   • Analyze user behavior patterns\n   • Optimize workflow efficiency\n\nTIP: Customize your dashboard to match your daily workflow for maximum productivity."
      },
      {
        title: "Bulk Operations",
        content: "HOW TO PERFORM BULK OPERATIONS:\n\n1. BULK CLIENT MANAGEMENT\n   • Select multiple clients using checkboxes\n   • Apply tags to multiple clients at once\n   • Send group emails or notifications\n   • Export client data in bulk\n   • Update contact information for multiple clients\n\n2. BULK APPOINTMENT OPERATIONS\n   • Reschedule multiple appointments\n   • Cancel appointments in bulk\n   • Apply status changes to multiple appointments\n   • Generate bulk appointment reports\n   • Send appointment reminders to multiple clients\n\n3. BULK REPORTING\n   • Generate reports for multiple date ranges\n   • Create comparative reports\n   • Export data for multiple clients\n   • Batch process financial reports\n   • Schedule automated report generation\n\n4. BULK COMMUNICATION\n   • Send mass emails to client groups\n   • SMS notifications for appointment reminders\n   • Automated follow-up communications\n   • Holiday and closure notifications\n   • Marketing campaign messages\n\n5. DATA MANAGEMENT\n   • Import client data from spreadsheets\n   • Export system data for backup\n   • Bulk update client information\n   • Mass tag application\n   • Database maintenance operations\n\nTIP: Use bulk operations to save time on repetitive tasks and improve efficiency."
      },
      {
        title: "Integration Options",
        content: "HOW TO INTEGRATE WITH EXTERNAL SYSTEMS:\n\n1. PAYMENT PROCESSING\n   • Square integration for credit card processing\n   • PayPal integration for online payments\n   • Stripe integration for subscription billing\n   • Cash and check payment tracking\n   • Invoice generation and management\n\n2. CALENDAR INTEGRATION\n   • Google Calendar synchronization\n   • Outlook calendar integration\n   • iCal export for external calendars\n   • Two-way sync for appointment updates\n   • Multiple calendar support\n\n3. COMMUNICATION TOOLS\n   • Email marketing platform integration\n   • SMS service provider connections\n   • Social media posting capabilities\n   • Review platform integrations\n   • Customer feedback collection\n\n4. ACCOUNTING SOFTWARE\n   • QuickBooks integration\n   • Xero accounting sync\n   • Financial data export\n   • Tax reporting assistance\n   • Expense tracking integration\n\n5. THIRD-PARTY APIS\n   • Custom API development\n   • Webhook configurations\n   • Real-time data synchronization\n   • External database connections\n   • Business intelligence tools\n\nTIP: Integrations help streamline workflows and reduce manual data entry across systems."
      }
    ]
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    icon: HelpCircle,
    description: "Common issues and solutions",
    content: [
      {
        title: "Login Issues",
        content: "TROUBLESHOOTING LOGIN PROBLEMS:\n\n1. COMMON LOGIN ISSUES\n   • Incorrect username or password\n   • Account locked due to failed attempts\n   • Session timeout\n   • Browser compatibility issues\n\n2. PASSWORD PROBLEMS\n   • Forgotten password recovery\n   • Password doesn't meet requirements\n   • Account locked after multiple attempts\n   • Password reset not working\n\n3. BROWSER ISSUES\n   • Clear browser cache and cookies\n   • Try different browser\n   • Disable browser extensions\n   • Check JavaScript is enabled\n\n4. NETWORK CONNECTIVITY\n   • Check internet connection\n   • Try different network\n   • Disable VPN if using\n   • Check firewall settings\n\n5. GETTING HELP\n   • Contact system administrator\n   • Check system status page\n   • Try incognito/private browsing\n   • Document error messages\n\nTIP: Keep a record of error messages to help with troubleshooting.\n\nLOGIN INTERFACE:\nThe screenshot below shows the main login page with options to access your company portal or create a new organization. Use your organization's subdomain URL for direct access.",
        screenshot: "image_1752506102036.png"
      },
      {
        title: "System Performance Issues",
        content: "TROUBLESHOOTING PERFORMANCE PROBLEMS:\n\n1. SLOW LOADING TIMES\n   • Check internet connection speed\n   • Clear browser cache\n   • Close unnecessary browser tabs\n   • Restart browser\n\n2. TIMEOUT ERRORS\n   • Refresh the page\n   • Check server status\n   • Try again in a few minutes\n   • Contact support if persistent\n\n3. DATA NOT SAVING\n   • Check required fields are filled\n   • Verify internet connection\n   • Try saving again\n   • Check browser console for errors\n\n4. MOBILE PERFORMANCE\n   • Use latest browser version\n   • Ensure stable internet connection\n   • Clear mobile browser cache\n   • Try desktop version if needed\n\n5. SYSTEM MAINTENANCE\n   • Check for scheduled maintenance\n   • Updates may cause temporary issues\n   • Performance typically improves after updates\n   • Contact support for persistent issues\n\nTIP: Regular browser maintenance and updates prevent most performance issues.\n\nSCREENSHOT GUIDE:\n[Image shows performance monitoring dashboard with system metrics]"
      }
    ]
  }
];

export default function HelpPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<string | null>(null);

  // Filter sections based on search term
  const filteredSections = helpSections.filter(section =>
    section.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    section.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    section.content.some(article => 
      article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      article.content.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  // Get current section
  const currentSection = helpSections.find(s => s.id === selectedSection);
  const currentArticle = currentSection?.content.find(a => a.title === selectedArticle);

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <HelpCircle className="h-10 w-10 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Help Center</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Find answers to common questions and learn how to use Pet Scheduler Pro effectively
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative mb-8">
        <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search help articles..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 py-6 text-lg"
        />
      </div>

      {/* Breadcrumb Navigation */}
      {(selectedSection || selectedArticle) && (
        <div className="mb-6">
          <nav className="flex items-center space-x-2 text-sm text-gray-600">
            <button
              onClick={() => {
                setSelectedSection(null);
                setSelectedArticle(null);
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Help Center
            </button>
            {selectedSection && (
              <>
                <ChevronRight className="h-4 w-4" />
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="hover:text-blue-600 transition-colors"
                >
                  {currentSection?.title}
                </button>
              </>
            )}
            {selectedArticle && (
              <>
                <ChevronRight className="h-4 w-4" />
                <span className="text-gray-900">{selectedArticle}</span>
              </>
            )}
          </nav>
        </div>
      )}

      {/* Article View */}
      {currentArticle && (
        <div className="mb-8">
          <Button
            onClick={() => setSelectedArticle(null)}
            variant="outline"
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to {currentSection?.title}
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{currentArticle.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans">
                  {currentArticle.content}
                </pre>
                
                {/* Screenshot display if available */}
                {(currentArticle as any).screenshot && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold mb-3 text-gray-800">Screenshot Example:</h4>
                    <img 
                      src={`/attached_assets/${(currentArticle as any).screenshot}`}
                      alt="Screenshot example"
                      className="w-full max-w-2xl mx-auto border border-gray-300 rounded-lg shadow-sm"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Section Articles View */}
      {currentSection && !selectedArticle && (
        <div className="mb-8">
          <Button
            onClick={() => setSelectedSection(null)}
            variant="outline"
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to All Sections
          </Button>

          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <currentSection.icon className="h-8 w-8 text-blue-600" />
              <h2 className="text-2xl font-bold">{currentSection.title}</h2>
            </div>
            <p className="text-gray-600">{currentSection.description}</p>
          </div>

          <div className="grid gap-4">
            {currentSection.content.map((article, index) => (
              <Card
                key={index}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedArticle(article.title)}
              >
                <CardHeader>
                  <CardTitle className="text-lg">{article.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {article.content.substring(0, 150)}...
                    </p>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Sections Grid */}
      {!selectedSection && !selectedArticle && (
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSections.map((section) => {
              const Icon = section.icon;
              return (
                <Card
                  key={section.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedSection(section.id)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Icon className="h-6 w-6 text-blue-600" />
                      </div>
                      <CardTitle className="text-lg">{section.title}</CardTitle>
                    </div>
                    <p className="text-sm text-gray-600">{section.description}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">
                        {section.content.length} article{section.content.length !== 1 ? 's' : ''}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-gray-400" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredSections.length === 0 && (
            <div className="text-center py-12">
              <HelpCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No help articles found</h3>
              <p className="text-gray-600">Try adjusting your search terms or browse all categories above.</p>
            </div>
          )}
        </div>
      )}

      {/* Quick Links */}
      {!selectedSection && !selectedArticle && (
        <div className="mt-12">
          <Separator className="my-8" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <Heart className="h-8 w-8 text-red-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Need More Help?</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Contact our support team for personalized assistance
                </p>
                <Button size="sm" variant="outline">
                  Contact Support
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <FileText className="h-8 w-8 text-blue-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Video Tutorials</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Watch step-by-step video guides for common tasks
                </p>
                <Button size="sm" variant="outline">
                  Watch Videos
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <Users className="h-8 w-8 text-green-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Community Forum</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Connect with other users and share best practices
                </p>
                <Button size="sm" variant="outline">
                  Visit Forum
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}