import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  HelpCircle, 
  Search, 
  Calendar, 
  Users, 
  Clock, 
  ChartBar, 
  Settings, 
  FileText, 
  DollarSign,
  Shield,
  Tag,
  MapPin,
  FormInput
} from "lucide-react";

const helpSections = [
  {
    id: "getting-started",
    title: "Getting Started",
    icon: HelpCircle,
    content: [
      {
        title: "Welcome to Purrfectlea Pampered Pets",
        content: "This comprehensive pet grooming management system helps you efficiently run your business with features for appointment scheduling, client management, payment tracking, and detailed reporting.\n\nKey Features:\n• Complete client and pet profile management\n• Appointment scheduling with walk-in support\n• Payment tracking and invoicing\n• Custom reporting and analytics\n• Role-based staff access\n• Mobile-optimized interface"
      },
      {
        title: "System Overview",
        content: "The system is organized into main sections:\n\n📊 Dashboard - Quick overview of today's activities\n📅 Calendar - Monthly view of all appointments\n👥 Clients - Client and pet management\n⏰ Appointments - List view of all bookings\n\nAdditional features in 'Other' menu:\n💰 Accounting - Financial tracking\n📈 Reports - Business analytics\n👤 User Management - Staff accounts\n⚙️ Settings - System configuration\n📋 Forms Builder - Custom forms"
      },
      {
        title: "First Time Setup Guide",
        content: "Follow these steps to get started:\n\n1. BUSINESS SETUP\n   • Go to Settings → Business Information\n   • Enter your business name and contact details\n   • Set up locations if you have multiple shops\n\n2. STAFF ACCOUNTS\n   • Visit User Management to create staff accounts\n   • Assign appropriate roles (Admin or Staff)\n   • Set up permissions for each user\n\n3. BUSINESS HOURS\n   • Configure your operating hours in Settings\n   • Set closure dates for holidays/vacations\n   • This helps with appointment scheduling\n\n4. SERVICES & TAGS\n   • Create service categories (grooming, boarding, etc.)\n   • Set up tags for important pet notifications\n   • Configure pricing if using payment features\n\n5. FIRST CLIENT\n   • Add your first client in the Clients section\n   • Create pet profiles with detailed information\n   • Test the appointment booking process"
      },
      {
        title: "Navigation Tips",
        content: "Efficient navigation shortcuts:\n\n• Use the top navigation bar for main sections\n• Click the '?' help button anytime for context help\n• Use keyboard shortcuts where available\n• The search function helps find clients quickly\n• Mobile users can swipe between sections\n\nBreadcrumbs show your current location in the system."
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
        content: "HOW TO MANAGE PET PROFILES:\n\n1. ADDING PETS TO A CLIENT\n   • Open the client's profile page\n   • Click the 'Pets' section to expand it\n   • Click the '+' button to add a new pet\n\n2. PET INFORMATION FORM\n   • Pet Name (required)\n   • Breed (searchable dropdown with 60+ breeds)\n   • Gender (Male, Female, Male Neutered, Female Spayed)\n   • Age (in years)\n   • Weight (with units)\n   • Special Notes (medical conditions, behaviors, etc.)\n\n3. BREED SELECTION\n   • Type to search from common dog breeds\n   • Select 'Custom' if breed not listed\n   • This helps with grooming requirements\n\n4. SPECIAL NOTES - IMPORTANT!\n   • Include medical conditions\n   • Note behavioral issues (aggressive, anxious, etc.)\n   • Grooming preferences or restrictions\n   • Allergies or sensitivities\n   • Previous injury history\n\n5. PET TAGS FOR QUICK IDENTIFICATION\n   • Add colored tags for important alerts\n   • Examples: 'Aggressive', 'Anxious', 'Medical Alert'\n   • Tags appear prominently during appointments\n   • Create custom tags in Settings\n\nEDITING PETS:\n• Click the menu (⋮) on any pet card\n• Select 'Edit' to modify information\n• Use 'Delete' to remove pets (with confirmation)"
      },
      {
        title: "Client Tags and Organization",
        content: "ORGANIZING CLIENTS WITH TAGS:\n\n1. CREATING TAGS\n   • Go to Settings → Tags\n   • Click 'Add Tag' to create new categories\n   • Choose colors for visual identification\n   • Examples: VIP, Regular, New Client, Problem Customer\n\n2. ASSIGNING TAGS TO CLIENTS\n   • Open client profile\n   • Find the 'Tags' section\n   • Select from available tags\n   • Tags appear as colored badges\n\n3. USING TAGS EFFECTIVELY\n   • VIP - Premium service customers\n   • Regular - Frequent customers\n   • New - First-time clients\n   • Special Care - Clients needing extra attention\n   • Payment Issues - Customers with payment history\n\n4. SEARCHING BY TAGS\n   • Use the search function to filter by tags\n   • Quickly identify client types\n   • Provide appropriate service levels\n\nBEST PRACTICES:\n• Keep tag names short and clear\n• Use consistent color coding\n• Review and update tags regularly\n• Train staff on tag meanings"
      },
      {
        title: "Client History and Tracking",
        content: "VIEWING CLIENT HISTORY:\n\n1. APPOINTMENT HISTORY\n   • Each client card shows 'total visits'\n   • Click to expand full appointment history\n   • See dates, services, and payments\n\n2. TRACKING INFORMATION\n   • Last visit date\n   • Favorite services\n   • Payment history\n   • Special requests or notes\n\n3. USING HISTORY FOR BETTER SERVICE\n   • Reference previous services\n   • Note client preferences\n   • Identify patterns in visits\n   • Prepare for recurring appointments\n\n4. NOTES AND COMMUNICATION\n   • Add notes after each visit\n   • Record client feedback\n   • Note any issues or concerns\n   • Share information with staff\n\nPROFESSIONAL TIPS:\n• Review client history before appointments\n• Note any changes in pet behavior/health\n• Keep detailed service records\n• Update contact information regularly"
      }
    ]
  },
  {
    id: "appointments",
    title: "Appointment Management",
    icon: Clock,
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
      },
      {
        title: "Appointment Scheduling Best Practices",
        content: "SCHEDULING EFFICIENCY TIPS:\n\n1. TIME MANAGEMENT\n   • Block appropriate time for each service\n   • Allow buffer time between appointments\n   • Consider travel time for mobile services\n   • Account for cleanup time\n\n2. PREVENTING DOUBLE BOOKINGS\n   • Check calendar before scheduling\n   • Use different colors for different services\n   • Set up time blocks for specific services\n   • Review daily schedule each morning\n\n3. HANDLING SPECIAL REQUESTS\n   • Note specific grooming instructions\n   • Flag behavioral concerns prominently\n   • Accommodate client preferences\n   • Prepare necessary equipment in advance\n\n4. REMINDER SYSTEMS\n   • Set up automatic reminders if available\n   • Call clients day before appointment\n   • Send text reminders for tech-savvy clients\n   • Confirm unusual or first-time appointments\n\n5. CANCELLATION POLICIES\n   • Establish clear cancellation timeframes\n   • Document policy in client notes\n   • Be consistent with policy enforcement\n   • Offer rescheduling options when possible\n\n6. SEASONAL CONSIDERATIONS\n   • Book holiday grooming well in advance\n   • Adjust schedule for seasonal demands\n   • Plan for vacation closures\n   • Consider weather impact on appointments\n\nPROFESSIONAL TIPS:\n• Review pet tags before each appointment\n• Keep emergency contact information handy\n• Update client information regularly\n• Document any incidents or concerns\n• Follow up after services for feedback"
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
      },
      {
        title: "Calendar Maintenance and Settings",
        content: "MAINTAINING YOUR CALENDAR:\n\n1. BUSINESS HOURS SETUP\n   • Go to Settings → Business Hours\n   • Set operating hours for each day\n   • Configure lunch breaks or closed periods\n   • Set different hours for different days\n\n2. CLOSURE DATES\n   • Add holidays and vacation days\n   • Set closure dates to prevent booking\n   • Notify clients of upcoming closures\n   • Plan ahead for seasonal closures\n\n3. APPOINTMENT DEFAULTS\n   • Set default appointment duration\n   • Configure default service types\n   • Set up appointment color coding\n   • Establish cancellation policies\n\n4. CALENDAR BACKUP\n   • Regular system backups protect appointment data\n   • Export calendar data for external backup\n   • Keep printed schedules for emergency reference\n   • Document important client information\n\n5. TROUBLESHOOTING\n   • If appointments don't appear, refresh the page\n   • Check date filters and view settings\n   • Verify business hours are set correctly\n   • Contact support for persistent issues\n\nMAINTENANCE SCHEDULE:\n• Weekly: Review upcoming appointments\n• Monthly: Update business hours if needed\n• Quarterly: Review closure dates and holidays\n• Annually: Archive old appointment data"
      }
    ]
  },
  {
    id: "reports",
    title: "Reports & Analytics",
    icon: ChartBar,
    content: [
      {
        title: "Built-in Reports",
        content: "Access pre-built reports for appointments, clients, and revenue. These reports help you understand your business performance and make data-driven decisions."
      },
      {
        title: "Custom Reports",
        content: "Create custom reports using the report builder. Select data fields, apply filters, and generate reports tailored to your specific needs."
      },
      {
        title: "Periodic Reports",
        content: "Generate end-of-day and end-of-week reports to track daily performance, revenue, and client metrics. These reports can be finalized and archived for record-keeping."
      },
      {
        title: "Export Options",
        content: "Most reports can be exported for external use or record-keeping. Use the export buttons to download report data in various formats."
      }
    ]
  },
  {
    id: "accounting",
    title: "Accounting & Payments",
    icon: DollarSign,
    content: [
      {
        title: "Payment Tracking",
        content: "Track payments for each appointment including payment method (cash, card, check), payment status (pending, paid, refunded), and total amounts."
      },
      {
        title: "Revenue Reports",
        content: "Generate revenue reports to see your income by day, week, or month. Track different service types to understand which services are most profitable."
      },
      {
        title: "Payment Methods",
        content: "The system supports multiple payment methods. Configure your preferred payment options in the Settings section."
      },
      {
        title: "Financial Summaries",
        content: "View financial summaries in the dashboard and accounting section to get quick insights into your business financial health."
      }
    ]
  },
  {
    id: "settings",
    title: "System Settings",
    icon: Settings,
    content: [
      {
        title: "Business Information",
        content: "Update your business details including name, address, phone number, and email. This information appears on reports and communications."
      },
      {
        title: "Business Hours",
        content: "Set your operating hours for each day of the week. This ensures appointments can only be scheduled during your business hours."
      },
      {
        title: "Locations",
        content: "If you have multiple locations, set them up here. Each appointment can be assigned to a specific location for better organization."
      },
      {
        title: "Tags Management",
        content: "Create and manage custom tags for clients, pets, and appointments. Tags help organize and categorize your data for better workflow management."
      },
      {
        title: "User Management",
        content: "Add staff members, assign roles, and manage user permissions. Control who can access different features of the system."
      }
    ]
  },
  {
    id: "forms",
    title: "Forms Builder",
    icon: FormInput,
    content: [
      {
        title: "Creating Custom Forms",
        content: "Use the drag-and-drop forms builder to create custom forms for client intake, service agreements, or any other business needs."
      },
      {
        title: "Form Fields",
        content: "Add various field types including text inputs, dropdowns, checkboxes, radio buttons, date pickers, and file uploads. Each field can be customized with labels and validation rules."
      },
      {
        title: "Form Management",
        content: "Save, edit, and organize your forms. Forms can be used for data collection or printed for physical completion."
      },
      {
        title: "Field Properties",
        content: "Customize field properties including labels, placeholders, required status, and validation rules to ensure you collect the right information."
      }
    ]
  },
  {
    id: "users",
    title: "User Management",
    icon: Shield,
    content: [
      {
        title: "User Roles",
        content: "The system supports different user roles with varying permissions:\n• Administrator - Full system access\n• Staff - Limited access to daily operations\n• Custom roles can be created as needed"
      },
      {
        title: "Adding Users",
        content: "Create user accounts for your staff members. Assign appropriate roles and permissions based on their responsibilities."
      },
      {
        title: "Permissions",
        content: "Control what each user can access including viewing, creating, editing, and deleting records in different sections of the system."
      },
      {
        title: "User Activity",
        content: "Monitor user activity and track who made changes to important records for accountability and security."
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
        title: "Appointment Processing Workflow",
        content: "COMPLETE APPOINTMENT WORKFLOW:\n\n1. CLIENT ARRIVAL (0-5 minutes)\n   • Greet client warmly and check them in\n   • Mark appointment as 'In Progress'\n   • Confirm pet's name and service type\n   • Check for any last-minute requests\n\n2. PET ASSESSMENT (5-10 minutes)\n   • Review pet profile and tags\n   • Check for behavioral alerts\n   • Assess pet's current condition\n   • Discuss any concerns with client\n\n3. SERVICE CONFIRMATION (10-15 minutes)\n   • Confirm exact services requested\n   • Discuss timing and pickup\n   • Review pricing and payment method\n   • Have client sign service agreement\n\n4. DURING SERVICE\n   • Monitor pet's behavior and comfort\n   • Note any issues or concerns\n   • Take photos if requested\n   • Update service notes in real-time\n\n5. SERVICE COMPLETION\n   • Clean and prepare pet for pickup\n   • Document any findings or recommendations\n   • Prepare final invoice\n   • Schedule next appointment if requested\n\n6. CLIENT PICKUP (Check-out)\n   • Present pet to client\n   • Discuss service results\n   • Process payment\n   • Mark appointment as 'Completed'\n   • Provide care instructions if needed\n\n7. POST-SERVICE DOCUMENTATION\n   • Update pet profile with observations\n   • Add any new tags if needed\n   • Record payment details\n   • Clean and prepare for next appointment\n\nIMPORTANT NOTES:\n• Always prioritize pet safety and comfort\n• Document everything for legal protection\n• Maintain professional communication\n• Follow up with clients after service"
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
      },
      {
        title: "Data Recovery and Backup",
        content: "PROTECTING YOUR DATA:\n\n1. REGULAR BACKUPS\n   • System automatically backs up data\n   • Manual exports available for reports\n   • Keep local copies of important documents\n   • Test backup restoration periodically\n\n2. ACCIDENTAL DELETIONS\n   • Most deletions require confirmation\n   • Contact support immediately if data is lost\n   • Check if item was moved to different status\n   • Look for archived or hidden records\n\n3. SYSTEM CRASHES\n   • Refresh browser and try again\n   • Check if other users affected\n   • Contact support with error details\n   • Document what you were doing when crash occurred\n\n4. INTERNET CONNECTIVITY\n   • Check network connection\n   • Try different device or browser\n   • Use mobile hotspot if available\n   • Contact internet service provider\n\n5. BROWSER COMPATIBILITY\n   • Use Chrome, Firefox, Safari, or Edge\n   • Keep browser updated\n   • Enable JavaScript\n   • Disable ad blockers for this site\n\nWHEN TO CONTACT SUPPORT:\n• System-wide outages\n• Data corruption or loss\n• Security concerns\n• Feature requests\n• Training needs\n\nCONTACT INFORMATION:\n• Check with administrator for support contacts\n• Document error messages and steps taken\n• Include screenshots if helpful\n• Be prepared to describe what you were doing"
      }
    ]
  }
];

export default function HelpSystem() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSection, setActiveSection] = useState("getting-started");

  const filteredSections = helpSections.map(section => ({
    ...section,
    content: section.content.filter(item => 
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.content.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(section => section.content.length > 0);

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
        <DialogContent className="max-w-4xl h-[80vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-2xl font-bold text-center">
              Help & Documentation
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex flex-col h-full">
            <div className="px-6 py-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search help topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex-1 overflow-hidden">
              <Tabs value={activeSection} onValueChange={setActiveSection} className="h-full">
                <div className="flex h-full">
                  <div className="w-64 border-r">
                    <ScrollArea className="h-full">
                      <TabsList className="flex flex-col h-auto w-full space-y-1 p-4">
                        {filteredSections.map((section) => {
                          const Icon = section.icon;
                          return (
                            <TabsTrigger
                              key={section.id}
                              value={section.id}
                              className="w-full justify-start data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700"
                            >
                              <Icon className="h-4 w-4 mr-2" />
                              {section.title}
                            </TabsTrigger>
                          );
                        })}
                      </TabsList>
                    </ScrollArea>
                  </div>

                  <div className="flex-1">
                    <ScrollArea className="h-full">
                      {filteredSections.map((section) => (
                        <TabsContent key={section.id} value={section.id} className="m-0 p-6">
                          <div className="space-y-6">
                            <div className="flex items-center space-x-3">
                              <section.icon className="h-6 w-6 text-blue-600" />
                              <h2 className="text-xl font-semibold">{section.title}</h2>
                            </div>
                            
                            <div className="space-y-4">
                              {section.content.map((item, index) => (
                                <div key={index} className="bg-gray-50 rounded-lg p-4">
                                  <h3 className="font-medium text-gray-900 mb-2">
                                    {item.title}
                                  </h3>
                                  <div className="text-gray-700 whitespace-pre-line">
                                    {item.content}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </TabsContent>
                      ))}
                    </ScrollArea>
                  </div>
                </div>
              </Tabs>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}