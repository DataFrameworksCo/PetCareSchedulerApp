import React, { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { 
  HelpCircle, 
  Search, 
  ChevronLeft, 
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
  Building
} from "lucide-react";

// Import the help sections from the original file
const helpSections = [
  {
    id: "getting-started",
    title: "Getting Started",
    icon: BookOpen,
    content: [
      {
        title: "Welcome to Purrfectlea Pampered Pets",
        content: "Welcome to your comprehensive pet grooming and boarding management system! This guide will help you get started with all the features and capabilities of the system.\n\nKEY FEATURES:\n• Complete client and pet management\n• Appointment scheduling with walk-in support\n• Calendar integration with color coding\n• Payment tracking and invoicing\n• Custom reporting and analytics\n• Staff management with role-based access\n• Mobile-friendly responsive design\n\nGETTING STARTED:\n1. Log in with your credentials\n2. Set up your business profile and hours\n3. Add your first client and pet\n4. Schedule your first appointment\n5. Explore the dashboard and features\n\nThis system is designed to streamline your pet care business operations and provide excellent service to your clients."
      },
      {
        title: "First Time Setup Guide",
        content: "INITIAL SYSTEM SETUP:\n\n1. BUSINESS PROFILE SETUP (15 minutes)\n   • Go to Settings → Business Information\n   • Enter your business name and contact details\n   • Set your address and service area\n   • Upload your business logo if desired\n\n2. BUSINESS HOURS CONFIGURATION (10 minutes)\n   • Navigate to Settings → Business Hours\n   • Set your operating hours for each day\n   • Configure lunch breaks or closed periods\n   • Add any special holiday hours\n\n3. LOCATION SETUP (5 minutes)\n   • Go to Settings → Locations\n   • Add your primary business location\n   • Set up any additional service locations\n   • Configure location-specific settings\n\n4. STAFF SETUP (10 minutes)\n   • Visit User Management to add staff\n   • Assign appropriate roles (Admin, Staff)\n   • Set up user permissions\n   • Provide login credentials to team members\n\n5. SERVICE TYPES SETUP (10 minutes)\n   • Define your service categories (Grooming, Boarding, etc.)\n   • Set default durations for each service\n   • Configure pricing if desired\n   • Create service-specific notes templates\n\n6. BASIC TAGS SETUP (5 minutes)\n   • Create common tags for pets (Aggressive, Anxious, VIP, etc.)\n   • Set up color coding for visual identification\n   • Create client-specific tags if needed\n   • Test tag functionality\n\nONCE SETUP IS COMPLETE:\n• Add your first client and pet\n• Schedule a test appointment\n• Explore the dashboard features\n• Review help documentation for advanced features\n\nTIP: Take time to explore each section before going live with clients!"
      },
      {
        title: "Navigation Overview",
        content: "SYSTEM NAVIGATION:\n\n1. MAIN DASHBOARD\n   • Central hub showing today's appointments\n   • Quick stats and important alerts\n   • Customizable widgets for your workflow\n   • Access to all major features\n\n2. PRIMARY NAVIGATION MENU\n   • Dashboard: Overview and quick actions\n   • Calendar: Monthly appointment view\n   • Appointments: List view of all appointments\n   • Clients: Client and pet management\n   • Reports: Analytics and reporting tools\n   • Accounting: Payment and financial tracking\n   • Settings: System configuration\n\n3. QUICK ACTIONS\n   • '+' buttons for rapid data entry\n   • Search bars for finding records\n   • Status indicators for appointments\n   • Action buttons on each record\n\n4. HELP SYSTEM\n   • Blue '?' button (bottom right) for instant help\n   • Searchable documentation\n   • Step-by-step guides for all features\n   • Troubleshooting section\n\nNAVIGATION TIPS:\n• Use the search function to quickly find clients\n• Bookmark frequently used pages\n• Learn keyboard shortcuts for faster navigation\n• Customize dashboard widgets for your workflow\n• Use the back button to return to previous pages"
      }
    ]
  },
  {
    id: "clients",
    title: "Client Management",
    icon: Users,
    content: [
      {
        title: "Adding New Clients - Step by Step",
        content: "HOW TO ADD A NEW CLIENT:\n\n1. NAVIGATE TO CLIENTS\n   • Click 'Clients' in the main navigation\n   • You'll see the client database with search functionality\n\n2. CREATE CLIENT RECORD\n   • Click the blue 'Add Client' button (top right)\n   • Fill in required fields marked with *:\n     - Full Name (required)\n     - Phone Number (required)\n     - Email Address (optional but recommended)\n     - Full Address (optional)\n\n3. ADDITIONAL INFORMATION\n   • Add any special notes about the client\n   • Include preferences or important information\n   • Set up contact preferences if needed\n\n4. SAVE THE CLIENT\n   • Click 'Save' to create the client record\n   • The client will appear in your client list\n   • You can now add pets to this client\n\nTIP: Use the search bar to quickly find existing clients before creating duplicates."
      },
      {
        title: "Managing Pet Profiles - Complete Guide",
        content: "HOW TO MANAGE PET PROFILES:\n\n1. ADDING PETS TO A CLIENT\n   • Open the client's profile page\n   • Click the 'Pets' section to expand it\n   • Click the '+' button to add a new pet\n\n2. PET INFORMATION REQUIRED\n   • Pet Name (required)\n   • Breed (searchable dropdown with hundreds of options)\n   • Age or Date of Birth\n   • Gender (Male, Female, Male Neutered, Female Spayed)\n   • Color and markings\n   • Weight and size\n\n3. BEHAVIORAL INFORMATION\n   • Temperament notes\n   • Special handling requirements\n   • Medical conditions or allergies\n   • Behavioral alerts or warnings\n\n4. TAGS AND CATEGORIES\n   • Add relevant tags (Aggressive, Anxious, VIP, etc.)\n   • Tags appear in bright colors for quick identification\n   • Use tags to alert staff of special needs\n   • Create custom tags as needed\n\n5. SERVICE HISTORY\n   • Previous grooming notes\n   • Preferred services\n   • Any service restrictions\n   • Photos of previous work (if available)\n\n6. EMERGENCY INFORMATION\n   • Veterinarian contact details\n   • Emergency contact person\n   • Medical history and medications\n   • Special care instructions\n\nUPDATING PET PROFILES:\n• Update information after each visit\n• Add new photos and service notes\n• Adjust tags based on behavior changes\n• Keep medical information current\n\nTIP: Detailed pet profiles help ensure consistent, quality care and staff safety."
      },
      {
        title: "Client Communication Best Practices",
        content: "EFFECTIVE CLIENT COMMUNICATION:\n\n1. INITIAL CLIENT CONTACT\n   • Greet clients warmly and professionally\n   • Gather complete contact information\n   • Explain your services and policies clearly\n   • Set expectations for service timing\n\n2. APPOINTMENT CONFIRMATIONS\n   • Call or text clients the day before appointments\n   • Confirm service details and timing\n   • Remind about any special instructions\n   • Verify contact information is current\n\n3. SERVICE UPDATES\n   • Keep clients informed during longer services\n   • Share photos if requested and appropriate\n   • Communicate any concerns immediately\n   • Update on pickup timing if delays occur\n\n4. POST-SERVICE FOLLOW-UP\n   • Provide care instructions after grooming\n   • Schedule next appointment if regular client\n   • Address any questions or concerns\n   • Thank them for their business\n\n5. HANDLING DIFFICULT SITUATIONS\n   • Stay calm and professional\n   • Listen actively to client concerns\n   • Document all interactions\n   • Escalate to management when needed\n\n6. BUILDING LONG-TERM RELATIONSHIPS\n   • Remember client preferences and pet personalities\n   • Send birthday cards or holiday greetings\n   • Offer loyalty programs or referral discounts\n   • Ask for feedback and testimonials\n\nCOMMUNICATION DOCUMENTATION:\n• Record all important client conversations\n• Note special requests or preferences\n• Document any complaints or issues\n• Keep records of policy explanations\n\nPROFESSIONAL TIPS:\n• Always maintain client confidentiality\n• Be honest about service limitations\n• Provide clear pricing upfront\n• Follow up on any promises made\n• Treat every client as a valued customer"
      }
    ]
  },
  {
    id: "appointments",
    title: "Appointment Management",
    icon: CalendarDays,
    content: [
      {
        title: "Creating Regular Appointments - Step by Step",
        content: "HOW TO SCHEDULE REGULAR APPOINTMENTS:\n\n1. ACCESS APPOINTMENT BOOKING\n   • Click 'Calendar' for monthly view\n   • Or click 'Appointments' for list view\n   • Click '+' or 'New Appointment' button\n\n2. BASIC APPOINTMENT INFORMATION\n   • Select Date: Click desired date on calendar\n   • Set Time: Choose start time from dropdown\n   • Duration: Select appointment length\n   • Location: Choose business location\n\n3. CLIENT AND PET SELECTION\n   • Choose existing client from dropdown\n   • Select pet from client's pet list\n   • System shows pet details and tags\n   • Review any special notes or alerts\n\n4. SERVICE DETAILS\n   • Service Type: Grooming, Boarding, etc.\n   • Specific Services: Nail trim, full groom, etc.\n   • Color Code: Choose appointment color\n   • Status: Usually 'Scheduled' for new appointments\n\n5. ADDITIONAL INFORMATION\n   • Add special instructions or notes\n   • Include client requests\n   • Note any behavioral concerns\n   • Set reminders if needed\n\n6. SAVE AND CONFIRM\n   • Review all details before saving\n   • Click 'Save' to create appointment\n   • Appointment appears on calendar\n   • Client can be notified if system is configured\n\nTIP: Double-check time and date to avoid scheduling conflicts!"
      },
      {
        title: "Walk-in and Phone Appointments - Quick Guide",
        content: "HOW TO HANDLE WALK-INS AND PHONE APPOINTMENTS:\n\n1. QUICK BOOKING PROCESS\n   • Click 'New Appointment' button\n   • Select 'Walk in or Phone Appt' tab\n   • This allows faster booking without full client setup\n\n2. MINIMAL REQUIRED INFORMATION\n   • Pet Name (required)\n   • Owner's First Name (required)\n   • Phone Number (required)\n   • Pet Breed (searchable dropdown)\n   • Pet Gender (Male, Female, etc.)\n\n3. APPOINTMENT DETAILS\n   • Date and Time\n   • Service Type\n   • Location\n   • Duration\n   • Special notes\n\n4. CONVERTING TO FULL CLIENT\n   • After appointment, you can convert walk-in to full client\n   • Click 'Convert to Client' in appointment details\n   • This creates complete client and pet profiles\n   • Future appointments will use full client system\n\n5. WALK-IN BEST PRACTICES\n   • Always get contact information\n   • Note any pet behavioral issues\n   • Take payment before service if possible\n   • Follow up for future appointments\n\nWHEN TO USE WALK-IN MODE:\n• Emergency grooming needs\n• First-time customers\n• Quick services (nail trims, etc.)\n• Busy periods when full intake isn't practical"
      },
      {
        title: "Appointment Status Management",
        content: "MANAGING APPOINTMENT STATUSES:\n\n1. APPOINTMENT LIFECYCLE\n   • Scheduled → Confirmed → In Progress → Completed\n   • Can also be: Cancelled, No Show, Rescheduled\n\n2. STATUS DESCRIPTIONS\n   • Scheduled: Initial booking status\n   • Confirmed: Client has confirmed attendance\n   • In Progress: Pet is currently being serviced\n   • Completed: Service finished, ready for pickup\n   • Cancelled: Appointment cancelled by client/staff\n   • No Show: Client didn't arrive for appointment\n   • Rescheduled: Moved to different time/date\n\n3. CHECK-IN PROCESS\n   • When client arrives, mark as 'In Progress'\n   • Note actual arrival time\n   • Check pet condition and behavior\n   • Confirm services requested\n\n4. CHECK-OUT PROCESS\n   • Mark appointment as 'Completed'\n   • Add service notes\n   • Record payment information\n   • Schedule next appointment if needed\n   • Update pet profile with any changes\n\n5. HANDLING CANCELLATIONS\n   • Change status to 'Cancelled'\n   • Note cancellation reason\n   • Apply cancellation policy if applicable\n   • Offer to reschedule\n\n6. NO-SHOW PROCEDURES\n   • Wait appropriate time (usually 15-30 minutes)\n   • Attempt to contact client\n   • Mark as 'No Show' with notes\n   • Apply no-show policy\n   • Document for future reference\n\nCOLOR CODING:\n• Green: Completed appointments\n• Blue: Scheduled appointments\n• Yellow: In Progress\n• Red: Cancelled or No Show\n• Purple: Custom colors for special services"
      }
    ]
  },
  {
    id: "calendar",
    title: "Calendar System",
    icon: Calendar,
    content: [
      {
        title: "Calendar Navigation - Complete Guide",
        content: "USING THE CALENDAR EFFECTIVELY:\n\n1. CALENDAR OVERVIEW\n   • Monthly view shows all appointments at a glance\n   • Color-coded appointments for easy identification\n   • Today's date is highlighted for quick reference\n   • Navigation arrows to change months\n\n2. APPOINTMENT DISPLAY\n   • Each appointment shows time and pet name\n   • Color coding indicates appointment type or status\n   • Multiple appointments per day are stacked\n   • Overflow appointments show '+X more' indicator\n\n3. VIEWING APPOINTMENT DETAILS\n   • Click any appointment to see full details\n   • View client information and contact details\n   • See pet profile with tags and special notes\n   • Check service type and duration\n   • Review appointment status and notes\n\n4. QUICK ACTIONS FROM CALENDAR\n   • Click empty date to create new appointment\n   • Right-click appointments for context menu\n   • Drag appointments to reschedule (if enabled)\n   • View weekly or daily schedule details\n\n5. CALENDAR NAVIGATION TIPS\n   • Use arrow keys to navigate between months\n   • Click month/year header to jump to specific date\n   • Today button returns to current date\n   • Print calendar for offline reference\n\nCOLOR CODING SYSTEM:\n• Blue: Regular grooming appointments\n• Green: Completed appointments\n• Yellow: Walk-in or phone appointments\n• Red: Cancelled or no-show appointments\n• Purple: Special services or VIP clients\n• Custom colors can be set per appointment type"
      },
      {
        title: "Scheduling from Calendar",
        content: "HOW TO SCHEDULE DIRECTLY FROM CALENDAR:\n\n1. QUICK SCHEDULING\n   • Click on any empty date to create appointment\n   • System opens appointment modal with date pre-filled\n   • Time slots show availability\n   • Conflicts are highlighted in red\n\n2. AVOIDING DOUBLE BOOKINGS\n   • System shows existing appointments when scheduling\n   • Conflicting times are blocked or highlighted\n   • Review daily schedule before confirming\n   • Use different time slots for multiple pets\n\n3. RECURRING APPOINTMENTS\n   • Set up regular grooming schedules\n   • System can suggest next appointment dates\n   • Note recurring patterns for frequent clients\n   • Set reminders for regular customers\n\n4. EMERGENCY SCHEDULING\n   • Use walk-in mode for urgent appointments\n   • Check for cancellations to fit emergency bookings\n   • Adjust existing appointments if necessary\n   • Document emergency circumstances\n\nBEST PRACTICES:\n• Check calendar daily for upcoming appointments\n• Review previous day's notes before starting\n• Plan for seasonal busy periods\n• Keep emergency slots available\n• Update appointment status throughout the day"
      }
    ]
  },
  {
    id: "reports",
    title: "Reports & Analytics",
    icon: ChartBar,
    content: [
      {
        title: "Built-in Reports Overview",
        content: "ACCESSING STANDARD REPORTS:\n\n1. APPOINTMENT REPORTS\n   • Daily appointment summaries\n   • Weekly appointment analytics\n   • Monthly appointment trends\n   • Service type breakdowns\n   • Staff performance metrics\n\n2. CLIENT REPORTS\n   • Client list with contact information\n   • New client acquisition reports\n   • Client retention analysis\n   • Service frequency reports\n   • Client lifetime value metrics\n\n3. REVENUE REPORTS\n   • Daily revenue summaries\n   • Weekly and monthly income reports\n   • Service revenue breakdown\n   • Payment method analysis\n   • Outstanding payments report\n\n4. OPERATIONAL REPORTS\n   • Staff productivity reports\n   • Peak hour analysis\n   • Service duration reports\n   • Cancellation and no-show rates\n   • Resource utilization metrics\n\nACCESSING REPORTS:\n• Navigate to Reports section\n• Select desired report type\n• Choose date range and filters\n• Generate and view results\n• Export data if needed\n\nREPORT CUSTOMIZATION:\n• Filter by date ranges\n• Select specific services or staff\n• Choose data columns to display\n• Set up automated report delivery\n• Save frequently used report configurations"
      },
      {
        title: "Custom Report Builder",
        content: "CREATING CUSTOM REPORTS:\n\n1. ACCESSING THE REPORT BUILDER\n   • Go to Reports → Custom Reports\n   • Click 'Create New Report'\n   • Choose base data source (appointments, clients, etc.)\n   • Select report type and format\n\n2. SELECTING DATA FIELDS\n   • Choose which information to include\n   • Select from available data columns\n   • Add calculated fields if needed\n   • Arrange column order\n\n3. APPLYING FILTERS\n   • Set date ranges for data inclusion\n   • Filter by client, pet, or service type\n   • Apply status filters (completed, cancelled, etc.)\n   • Use advanced filter combinations\n\n4. FORMATTING OPTIONS\n   • Choose table or chart format\n   • Set sorting preferences\n   • Apply grouping and subtotals\n   • Configure page layout\n\n5. SAVING AND SHARING\n   • Save report configuration for reuse\n   • Export to PDF, Excel, or CSV\n   • Schedule automated report generation\n   • Share reports with staff or management\n\nADVANCED FEATURES:\n• Create calculated fields for custom metrics\n• Set up drill-down capabilities\n• Configure conditional formatting\n• Create dashboard-style report views\n• Set up automated email delivery\n\nCOMMON CUSTOM REPORTS:\n• Monthly service trends\n• Client visit frequency analysis\n• Staff performance comparisons\n• Peak time utilization reports\n• Seasonal business patterns"
      }
    ]
  },
  {
    id: "accounting",
    title: "Accounting & Payments",
    icon: DollarSign,
    content: [
      {
        title: "Payment Processing Guide",
        content: "HANDLING PAYMENTS EFFECTIVELY:\n\n1. PAYMENT METHODS SUPPORTED\n   • Cash payments\n   • Credit/debit cards\n   • Checks\n   • Digital payments (if configured)\n   • Store credit or gift cards\n\n2. PROCESSING PAYMENTS\n   • Access payment screen during checkout\n   • Enter payment amount\n   • Select payment method\n   • Process card payments through integrated system\n   • Print receipt for client\n\n3. PAYMENT TRACKING\n   • All payments are automatically recorded\n   • Link payments to specific appointments\n   • Track payment status (paid, pending, refunded)\n   • Generate payment confirmations\n\n4. HANDLING REFUNDS\n   • Process refunds through the system\n   • Document refund reason\n   • Update appointment and payment records\n   • Provide refund receipt to client\n\n5. PAYMENT REPORTING\n   • Daily payment summaries\n   • Payment method breakdowns\n   • Outstanding payment reports\n   • Refund and adjustment tracking\n\nBEST PRACTICES:\n• Always provide receipts\n• Verify payment amounts before processing\n• Keep detailed payment records\n• Follow up on outstanding payments\n• Maintain secure payment processing\n\nTROUBLESHOOTING:\n• If card reader fails, use manual entry\n• For declined cards, try different payment method\n• Always verify client identity for large payments\n• Keep backup payment processing method available"
      },
      {
        title: "Financial Reporting",
        content: "MANAGING FINANCIAL REPORTS:\n\n1. DAILY FINANCIAL SUMMARY\n   • Total revenue for the day\n   • Payment method breakdown\n   • Service type revenue\n   • Outstanding payments\n   • Refunds and adjustments\n\n2. WEEKLY AND MONTHLY REPORTS\n   • Revenue trends over time\n   • Comparison to previous periods\n   • Service performance analysis\n   • Client payment patterns\n   • Seasonal revenue variations\n\n3. TAX REPORTING\n   • Generate tax-ready reports\n   • Track deductible expenses\n   • Service tax calculations\n   • Export data for accountant\n   • Maintain audit trail\n\n4. CASH FLOW MANAGEMENT\n   • Monitor daily cash position\n   • Track accounts receivable\n   • Manage payment timing\n   • Plan for seasonal variations\n   • Budget for business expenses\n\n5. FINANCIAL ANALYSIS\n   • Identify most profitable services\n   • Analyze client lifetime value\n   • Track business growth metrics\n   • Monitor expense ratios\n   • Plan for future investments\n\nREPORT SCHEDULING:\n• Set up automated daily summaries\n• Generate weekly reports for management\n• Create monthly reports for accounting\n• Schedule quarterly business reviews\n• Maintain historical data for trends\n\nCOMPLIANCE CONSIDERATIONS:\n• Maintain proper payment records\n• Follow tax reporting requirements\n• Keep transaction audit trails\n• Protect sensitive financial data\n• Regular backup of financial information"
      }
    ]
  },
  {
    id: "settings",
    title: "System Settings",
    icon: Settings,
    content: [
      {
        title: "Business Configuration",
        content: "CONFIGURING YOUR BUSINESS SETTINGS:\n\n1. BUSINESS INFORMATION\n   • Business name and description\n   • Contact information and address\n   • Tax ID and licensing information\n   • Business hours and availability\n\n2. LOCATION MANAGEMENT\n   • Add multiple business locations\n   • Set location-specific settings\n   • Configure travel/mobile services\n   • Manage location-based pricing\n\n3. SERVICE CONFIGURATION\n   • Define service types and categories\n   • Set default service durations\n   • Configure service pricing\n   • Create service-specific templates\n\n4. APPOINTMENT SETTINGS\n   • Default appointment duration\n   • Booking time restrictions\n   • Cancellation policies\n   • Reminder settings\n\n5. PAYMENT CONFIGURATION\n   • Accepted payment methods\n   • Tax rates and calculations\n   • Pricing structures\n   • Discount and promotion rules\n\nACCESSING SETTINGS:\n• Navigate to Settings in main menu\n• Select appropriate configuration section\n• Make changes as needed\n• Save changes and test functionality\n• Update staff on any policy changes\n\nBEST PRACTICES:\n• Review settings regularly\n• Test changes before implementing\n• Document policy changes\n• Train staff on new procedures\n• Backup settings before major changes"
      },
      {
        title: "User Management and Permissions",
        content: "MANAGING STAFF ACCESS:\n\n1. USER ROLES OVERVIEW\n   • Administrator: Full system access\n   • Staff: Limited daily operations access\n   • Manager: Supervisory access with reporting\n   • Custom roles: Tailored permission sets\n\n2. ADDING NEW USERS\n   • Create user account with secure credentials\n   • Assign appropriate role based on responsibilities\n   • Set up user profile information\n   • Configure notification preferences\n\n3. PERMISSION MANAGEMENT\n   • View permissions: What users can see\n   • Edit permissions: What users can modify\n   • Delete permissions: What users can remove\n   • Admin functions: System configuration access\n\n4. SECURITY BEST PRACTICES\n   • Use strong password requirements\n   • Regular password updates\n   • Monitor user activity logs\n   • Remove access for departed staff\n   • Limit administrative privileges\n\n5. ACCESS MONITORING\n   • Track user login activity\n   • Monitor system changes\n   • Review permission usage\n   • Identify security concerns\n   • Maintain audit trails\n\nUSER TRAINING:\n• Provide system training for new users\n• Update training for system changes\n• Create user-specific quick guides\n• Establish support procedures\n• Regular refresher training sessions\n\nCOMPLIANCE CONSIDERATIONS:\n• Maintain user access records\n• Follow data privacy regulations\n• Protect sensitive client information\n• Regular security assessments\n• Document access control procedures"
      }
    ]
  },
  {
    id: "workflows",
    title: "Daily Workflows",
    icon: Clock,
    content: [
      {
        title: "Opening Day Checklist",
        content: "DAILY OPENING ROUTINE:\n\n1. SYSTEM CHECK (First 10 minutes)\n   • Log into the system and verify access\n   • Check today's appointment schedule\n   • Review any overnight messages or notes\n   • Verify all equipment is working\n\n2. SCHEDULE REVIEW (Next 10 minutes)\n   • Print daily schedule for reference\n   • Check for any last-minute changes\n   • Review pet profiles and special notes\n   • Identify any behavioral alerts or tags\n\n3. PREPARATION (Next 15 minutes)\n   • Set up workstations for day's appointments\n   • Prepare supplies for specific services\n   • Review any special equipment needs\n   • Check payment processing systems\n\n4. CLIENT CONFIRMATIONS (Optional)\n   • Call to confirm same-day appointments\n   • Send reminders for new clients\n   • Follow up on any rescheduling requests\n   • Update calendar with any changes\n\n5. FINAL CHECKS\n   • Ensure all forms are available\n   • Check that tags and client notes are visible\n   • Review cancellation and payment policies\n   • Prepare for first appointment\n\nTIPS FOR SUCCESS:\n• Start each day with a clear schedule overview\n• Keep emergency contact info accessible\n• Have backup plans for equipment failures\n• Keep client communication professional and friendly"
      },
      {
        title: "End of Day Procedures",
        content: "CLOSING DAY ROUTINE:\n\n1. APPOINTMENT REVIEW (Last 30 minutes)\n   • Verify all appointments are marked 'Completed'\n   • Check that all payments are recorded\n   • Review any incomplete appointments\n   • Update appointment statuses as needed\n\n2. FINANCIAL RECONCILIATION (20 minutes)\n   • Review daily payment totals\n   • Check cash drawer against records\n   • Record any discrepancies\n   • Prepare deposit if needed\n\n3. CLIENT FOLLOW-UP (15 minutes)\n   • Send thank you messages to clients\n   • Schedule any requested follow-up appointments\n   • Address any client concerns from the day\n   • Update client notes with feedback\n\n4. SYSTEM MAINTENANCE (10 minutes)\n   • Back up important data\n   • Clear temporary files\n   • Log out of all systems\n   • Shut down equipment properly\n\n5. PREPARATION FOR TOMORROW (15 minutes)\n   • Review tomorrow's schedule\n   • Prepare any special equipment needed\n   • Check inventory for supplies\n   • Set up workstations for next day\n\n6. FINAL SECURITY CHECK (5 minutes)\n   • Secure all client records\n   • Lock all doors and windows\n   • Set alarm system\n   • Turn off lights and equipment\n\nWEEKLY TASKS:\n• Generate weekly reports\n• Review client feedback\n• Update inventory\n• Schedule staff meetings\n• Plan for upcoming busy periods\n\nMONTHLY TASKS:\n• Archive old appointment data\n• Review financial reports\n• Update business hours if needed\n• Plan for seasonal changes\n• Review and update help documentation"
      }
    ]
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    icon: Settings,
    content: [
      {
        title: "Common Issues and Solutions",
        content: "FREQUENT PROBLEMS AND FIXES:\n\n1. CANNOT LOG IN\n   • Check username and password spelling\n   • Verify Caps Lock is off\n   • Try clearing browser cache\n   • Contact administrator for password reset\n\n2. APPOINTMENTS NOT SHOWING\n   • Refresh the page (F5 or Ctrl+R)\n   • Check date filter settings\n   • Verify you're in the correct view\n   • Check if appointments are in different status\n\n3. SLOW SYSTEM PERFORMANCE\n   • Close other browser tabs\n   • Clear browser cache and cookies\n   • Check internet connection\n   • Try using a different browser\n\n4. CANNOT SAVE CHANGES\n   • Check all required fields are filled\n   • Verify data format (dates, phone numbers)\n   • Check internet connection\n   • Try refreshing and re-entering data\n\n5. CALENDAR NOT UPDATING\n   • Refresh the page\n   • Check browser compatibility\n   • Clear browser cache\n   • Log out and log back in\n\n6. PAYMENT PROCESSING ISSUES\n   • Verify payment method is accepted\n   • Check card reader connection\n   • Confirm payment amounts\n   • Try manual entry if card won't read\n\n7. PRINTING PROBLEMS\n   • Check printer connection\n   • Verify printer has paper/ink\n   • Try printing from different browser\n   • Check print settings and orientation\n\n8. CLIENT SEARCH NOT WORKING\n   • Try different search terms\n   • Use partial names or phone numbers\n   • Check spelling of search terms\n   • Clear search and try again\n\n9. TAGS NOT DISPLAYING\n   • Refresh the page\n   • Check if tags are properly assigned\n   • Verify tag colors are set\n   • Try re-assigning tags\n\n10. MOBILE ACCESS ISSUES\n    • Use supported browsers (Chrome, Safari)\n    • Check mobile data connection\n    • Try rotating screen orientation\n    • Clear mobile browser cache"
      }
    ]
  }
];

export default function HelpSystem() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSection, setActiveSection] = useState("getting-started");
  const [activePage, setActivePage] = useState(0);

  const filteredSections = helpSections.map(section => ({
    ...section,
    content: section.content
      .filter(item => 
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.content.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => a.title.localeCompare(b.title))
  })).filter(section => section.content.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title));

  const currentSection = filteredSections.find(s => s.id === activeSection);
  const currentContent = currentSection?.content[activePage];
  const totalPages = currentSection?.content.length || 0;

  const handleSectionChange = (sectionId: string) => {
    setActiveSection(sectionId);
    setActivePage(0);
  };

  const nextPage = () => {
    if (activePage < totalPages - 1) {
      setActivePage(activePage + 1);
    }
  };

  const prevPage = () => {
    if (activePage > 0) {
      setActivePage(activePage - 1);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 h-12 w-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
      >
        <HelpCircle className="h-6 w-6" />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-5xl h-[500px] p-0 fixed left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <DialogHeader className="p-4 pb-0 flex-shrink-0">
            <DialogTitle className="text-xl font-bold text-center">
              Help & Documentation
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3 py-2 border-b flex-shrink-0">
              <div className="relative">
                <Search className="absolute left-2 top-2 h-3 w-3 text-gray-400" />
                <Input
                  placeholder="Search help topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-7 text-xs"
                />
              </div>
            </div>

            <div className="flex-1 flex min-h-0">
              {/* Sidebar */}
              <div className="w-48 bg-slate-50 border-r overflow-y-auto flex-shrink-0">
                <div className="p-2 space-y-1">
                  {filteredSections.map((section) => {
                    const Icon = section.icon;
                    return (
                      <Button
                        key={section.id}
                        variant={activeSection === section.id ? "default" : "ghost"}
                        className="w-full justify-start text-left p-2 h-8 text-xs"
                        onClick={() => handleSectionChange(section.id)}
                      >
                        <Icon className="h-3 w-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{section.title}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 flex flex-col min-h-0">
                {currentContent && (
                  <>
                    {/* Content Header */}
                    <div className="px-3 py-2 border-b bg-white flex-shrink-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center min-w-0">
                          {currentSection && <currentSection.icon className="h-4 w-4 mr-2 text-blue-600 flex-shrink-0" />}
                          <div className="min-w-0">
                            <h2 className="text-sm font-bold text-slate-800 truncate">{currentSection?.title}</h2>
                            <p className="text-xs text-slate-500 truncate">
                              Page {activePage + 1} of {totalPages}: {currentContent.title}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={prevPage}
                            disabled={activePage === 0}
                            className="h-7 px-2 text-xs"
                          >
                            <ChevronLeft className="h-3 w-3" />
                            Prev
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={nextPage}
                            disabled={activePage === totalPages - 1}
                            className="h-7 px-2 text-xs"
                          >
                            Next
                            <ChevronRight className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Content Body */}
                    <div className="flex-1 overflow-y-auto px-3 py-2 min-h-0">
                      <div className="max-w-none">
                        <h3 className="text-base font-bold text-slate-800 mb-2">{currentContent.title}</h3>
                        <Card>
                          <CardContent className="p-3">
                            <div className="prose prose-slate max-w-none">
                              <div className="text-slate-700 leading-relaxed whitespace-pre-line text-xs">
                                {currentContent.content}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>

                    {/* Content Footer */}
                    <div className="px-3 py-2 border-t bg-slate-50 flex-shrink-0">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-slate-500 truncate">
                          Page {activePage + 1} of {totalPages} in {currentSection?.title}
                        </div>
                        <div className="flex items-center space-x-1 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={prevPage}
                            disabled={activePage === 0}
                            className="h-7 px-2 text-xs"
                          >
                            <ChevronLeft className="h-3 w-3" />
                            Prev
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={nextPage}
                            disabled={activePage === totalPages - 1}
                            className="h-7 px-2 text-xs"
                          >
                            Next
                            <ChevronRight className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}