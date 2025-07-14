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
        content: "Welcome to your comprehensive pet grooming and boarding management system! This guide will help you get started with all the features and capabilities of the system.\n\nKEY FEATURES:\n• Complete client and pet management\n• Appointment scheduling with walk-in support\n• Calendar integration with color coding\n• Payment tracking and invoicing\n• Custom reporting and analytics\n• Staff management with role-based access\n• Mobile-friendly responsive design\n\nGETTING STARTED:\n1. Log in with your credentials\n2. Set up your business profile and hours\n3. Add your first client and pet\n4. Schedule your first appointment\n5. Explore the dashboard and features\n\nThis system is designed to streamline your pet care business operations and provide excellent service to your clients."
      },
      {
        title: "First Time Setup Guide",
        content: "INITIAL SYSTEM SETUP:\n\n1. BUSINESS PROFILE SETUP (15 minutes)\n   • Go to Settings → Business Information\n   • Enter your business name and contact details\n   • Set your address and service area\n   • Upload your business logo if desired\n\n2. BUSINESS HOURS CONFIGURATION (10 minutes)\n   • Navigate to Settings → Business Hours\n   • Set your operating hours for each day\n   • Configure lunch breaks or closed periods\n   • Add any special holiday hours\n\n3. STAFF SETUP (10 minutes)\n   • Visit User Management to add staff\n   • Assign appropriate roles (Admin, Staff)\n   • Set up user permissions\n   • Provide login credentials to team members\n\n4. SERVICE TYPES SETUP (10 minutes)\n   • Define your service categories (Grooming, Boarding, etc.)\n   • Set default durations for each service\n   • Configure pricing if desired\n   • Create service-specific notes templates\n\n5. BASIC TAGS SETUP (5 minutes)\n   • Create common tags for pets (Aggressive, Anxious, VIP, etc.)\n   • Set up color coding for visual identification\n   • Create client-specific tags if needed\n   • Test tag functionality\n\nONCE SETUP IS COMPLETE:\n• Add your first client and pet\n• Schedule a test appointment\n• Explore the dashboard features\n• Review help documentation for advanced features\n\nTIP: Take time to explore each section before going live with clients!"
      },
      {
        title: "Navigation Overview",
        content: "SYSTEM NAVIGATION:\n\n1. MAIN DASHBOARD\n   • Central hub showing today's appointments\n   • Quick stats and important alerts\n   • Customizable widgets for your workflow\n   • Access to all major features\n\n2. PRIMARY NAVIGATION MENU\n   • Dashboard: Overview and quick actions\n   • Calendar: Monthly appointment view\n   • Appointments: List view of all appointments\n   • Clients: Client and pet management\n   • Other Menu: Reports, Accounting, Settings, Help\n\n3. QUICK ACTIONS\n   • '+' buttons for rapid data entry\n   • Search bars for finding records\n   • Status indicators for appointments\n   • Action buttons on each record\n\n4. HELP SYSTEM\n   • Access through Other → Help menu\n   • Searchable documentation\n   • Step-by-step guides for all features\n   • Troubleshooting section\n\nNAVIGATION TIPS:\n• Use the search function to quickly find clients\n• Learn keyboard shortcuts for faster navigation\n• Customize dashboard widgets for your workflow\n• Use the back button to return to previous pages"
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
        content: "HOW TO ADD A NEW CLIENT:\n\n1. NAVIGATE TO CLIENTS\n   • Click 'Clients' in the main navigation\n   • You'll see the client database with search functionality\n\n2. CREATE CLIENT RECORD\n   • Click the blue 'Add Client' button (top right)\n   • Fill in required fields marked with *:\n     - Full Name (required)\n     - Phone Number (required)\n     - Email Address (optional but recommended)\n     - Full Address (optional)\n\n3. ADDITIONAL INFORMATION\n   • Add any special notes about the client\n   • Include preferences or important information\n   • Set up contact preferences if needed\n\n4. SAVE THE CLIENT\n   • Click 'Save' to create the client record\n   • The client will appear in your client list\n   • You can now add pets to this client\n\nTIP: Use the search bar to quickly find existing clients before creating duplicates."
      },
      {
        title: "Managing Pet Profiles",
        content: "HOW TO MANAGE PET PROFILES:\n\n1. ADDING PETS TO A CLIENT\n   • Open the client's profile page\n   • Click the 'Pets' section to expand it\n   • Click the '+' button to add a new pet\n\n2. PET INFORMATION REQUIRED\n   • Pet Name (required)\n   • Breed (searchable dropdown with hundreds of options)\n   • Age or Date of Birth\n   • Gender (Male, Female, Male Neutered, Female Spayed)\n   • Color and markings\n   • Weight and size\n\n3. BEHAVIORAL INFORMATION\n   • Temperament notes\n   • Special handling requirements\n   • Medical conditions or allergies\n   • Behavioral alerts or warnings\n\n4. TAGS AND CATEGORIES\n   • Add relevant tags (Aggressive, Anxious, VIP, etc.)\n   • Tags appear in bright colors for quick identification\n   • Use tags to alert staff of special needs\n   • Create custom tags as needed\n\nTIP: Detailed pet profiles help ensure consistent, quality care and staff safety."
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
        content: "HOW TO SCHEDULE REGULAR APPOINTMENTS:\n\n1. ACCESS APPOINTMENT BOOKING\n   • Click 'Calendar' for monthly view\n   • Or click 'Appointments' for list view\n   • Click '+' or 'New Appointment' button\n\n2. BASIC APPOINTMENT INFORMATION\n   • Select Date: Click desired date on calendar\n   • Set Time: Choose start time from dropdown\n   • Duration: Select appointment length\n   • Location: Choose business location\n\n3. CLIENT AND PET SELECTION\n   • Choose existing client from dropdown\n   • Select pet from client's pet list\n   • System shows pet details and tags\n   • Review any special notes or alerts\n\n4. SERVICE DETAILS\n   • Service Type: Grooming, Boarding, etc.\n   • Specific Services: Nail trim, full groom, etc.\n   • Color Code: Choose appointment color\n   • Status: Usually 'Scheduled' for new appointments\n\n5. ADDITIONAL INFORMATION\n   • Add special instructions or notes\n   • Include client requests\n   • Note any behavioral concerns\n   • Set reminders if needed\n\n6. SAVE AND CONFIRM\n   • Review all details before saving\n   • Click 'Save' to create appointment\n   • Appointment appears on calendar\n   • Client can be notified if system is configured\n\nTIP: Double-check time and date to avoid scheduling conflicts!"
      },
      {
        title: "Walk-in and Phone Appointments",
        content: "HOW TO HANDLE WALK-INS AND PHONE APPOINTMENTS:\n\n1. QUICK BOOKING PROCESS\n   • Click 'New Appointment' button\n   • Select 'Walk in or Phone Appt' tab\n   • This allows faster booking without full client setup\n\n2. MINIMAL REQUIRED INFORMATION\n   • Pet Name (required)\n   • Owner's First Name (required)\n   • Phone Number (required)\n   • Pet Breed (searchable dropdown)\n   • Pet Gender (Male, Female, etc.)\n\n3. APPOINTMENT DETAILS\n   • Date and Time\n   • Service Type\n   • Location\n   • Duration\n   • Special notes\n\n4. CONVERTING TO FULL CLIENT\n   • After appointment, you can convert walk-in to full client\n   • Click 'Convert to Client' in appointment details\n   • This creates complete client and pet profiles\n   • Future appointments will use full client system\n\n5. WALK-IN BEST PRACTICES\n   • Always get contact information\n   • Note any pet behavioral issues\n   • Take payment before service if possible\n   • Follow up for future appointments\n\nWHEN TO USE WALK-IN MODE:\n• Emergency grooming needs\n• First-time customers\n• Quick services (nail trims, etc.)\n• Busy periods when full intake isn't practical"
      }
    ]
  },
  {
    id: "calendar",
    title: "Calendar System",
    icon: Calendar,
    description: "Master the calendar and scheduling features",
    content: [
      {
        title: "Calendar Navigation",
        content: "USING THE CALENDAR EFFECTIVELY:\n\n1. CALENDAR OVERVIEW\n   • Monthly view shows all appointments at a glance\n   • Color-coded appointments for easy identification\n   • Today's date is highlighted for quick reference\n   • Navigation arrows to change months\n\n2. APPOINTMENT DISPLAY\n   • Each appointment shows time and pet name\n   • Color coding indicates appointment type or status\n   • Multiple appointments per day are stacked\n   • Overflow appointments show '+X more' indicator\n\n3. VIEWING APPOINTMENT DETAILS\n   • Click any appointment to see full details\n   • View client information and contact details\n   • See pet profile with tags and special notes\n   • Check service type and duration\n   • Review appointment status and notes\n\n4. QUICK ACTIONS FROM CALENDAR\n   • Click empty date to create new appointment\n   • Right-click appointments for context menu\n   • Drag appointments to reschedule (if enabled)\n   • View weekly or daily schedule details\n\n5. CALENDAR NAVIGATION TIPS\n   • Use arrow keys to navigate between months\n   • Click month/year header to jump to specific date\n   • Today button returns to current date\n   • Print calendar for offline reference\n\nCOLOR CODING SYSTEM:\n• Blue: Regular grooming appointments\n• Green: Completed appointments\n• Yellow: Walk-in or phone appointments\n• Red: Cancelled or no-show appointments\n• Purple: Special services or VIP clients\n• Custom colors can be set per appointment type"
      }
    ]
  },
  {
    id: "reports",
    title: "Reports & Analytics",
    icon: ChartBar,
    description: "Generate reports and analyze your business data",
    content: [
      {
        title: "Custom Reports",
        content: "CREATING CUSTOM REPORTS:\n\n1. ACCESS REPORTS\n   • Go to Other → Reports in the main menu\n   • Select 'Custom Reports' tab\n   • Click 'Create Report' button\n\n2. REPORT CONFIGURATION\n   • Report Name: Give your report a descriptive name\n   • Report Type: Choose from Appointments, Clients, or Revenue\n   • Description: Add details about the report purpose\n   • Date Range: Set start and end dates for data\n\n3. FILTERS AND COLUMNS\n   • Status Filter: Filter appointments by status\n   • Service Type: Filter by grooming, boarding, etc.\n   • Columns: Select which data fields to include\n   • Custom filters based on report type\n\n4. GENERATING REPORTS\n   • Click 'Run Report' to generate data\n   • Results display in a table format\n   • Export options available for CSV format\n   • Save report configuration for future use\n\n5. REPORT MANAGEMENT\n   • View all saved reports\n   • Edit existing report configurations\n   • Delete outdated reports\n   • Share reports with team members\n\nTIP: Create template reports for common business needs like monthly revenue or client lists."
      },
      {
        title: "Daily & Weekly Reports",
        content: "AUTOMATED PERIODIC REPORTS:\n\n1. DAILY REPORTS\n   • Generate end-of-day business summaries\n   • Include appointment counts and statuses\n   • Revenue breakdown by service type\n   • New client acquisition data\n   • Staff performance metrics\n\n2. WEEKLY REPORTS\n   • Comprehensive weekly business analysis\n   • Trend analysis and comparisons\n   • Weekly revenue totals\n   • Client retention metrics\n   • Service popularity data\n\n3. REPORT FINALIZATION\n   • Review generated reports for accuracy\n   • Add notes or corrections if needed\n   • Finalize reports to lock the data\n   • Export finalized reports for records\n\n4. USING REPORT DATA\n   • Identify busy periods and trends\n   • Track revenue growth over time\n   • Monitor client satisfaction patterns\n   • Plan staffing and resource allocation\n   • Make data-driven business decisions\n\nTIP: Generate reports regularly to track business performance and identify areas for improvement."
      }
    ]
  },
  {
    id: "settings",
    title: "Settings & Configuration",
    icon: Settings,
    description: "Configure your system settings and preferences",
    content: [
      {
        title: "Business Settings",
        content: "CONFIGURE YOUR BUSINESS SETTINGS:\n\n1. BUSINESS INFORMATION\n   • Business name and branding\n   • Contact information and address\n   • Business hours and availability\n   • Holiday and closure dates\n\n2. LOCATION MANAGEMENT\n   • Add multiple business locations\n   • Set location-specific settings\n   • Configure service areas\n   • Manage location staff assignments\n\n3. SERVICE CONFIGURATION\n   • Define service types and categories\n   • Set default durations and pricing\n   • Create service-specific forms\n   • Configure color coding for appointments\n\n4. NOTIFICATION SETTINGS\n   • Email notification preferences\n   • SMS reminder configurations\n   • Staff notification settings\n   • Client communication preferences\n\n5. SYSTEM PREFERENCES\n   • Date and time formats\n   • Currency and regional settings\n   • Language preferences\n   • Theme and display options\n\nTIP: Review and update settings regularly to ensure optimal system performance."
      },
      {
        title: "User Management",
        content: "MANAGING USER ACCOUNTS:\n\n1. ADDING STAFF USERS\n   • Go to Other → Users in the main menu\n   • Click 'Add User' button\n   • Enter user information and credentials\n   • Assign appropriate role and permissions\n\n2. USER ROLES\n   • Administrator: Full system access\n   • Staff: Limited access to daily operations\n   • Read-only: View-only access for reports\n   • Custom roles: Define specific permissions\n\n3. PERMISSION MANAGEMENT\n   • Set access levels for each feature\n   • Control data visibility and editing rights\n   • Manage report and financial access\n   • Configure user-specific restrictions\n\n4. ACCOUNT SECURITY\n   • Password requirements and policies\n   • Two-factor authentication setup\n   • Account lockout and security settings\n   • Audit trails and login monitoring\n\n5. USER MAINTENANCE\n   • Deactivate inactive users\n   • Update user information and roles\n   • Reset passwords and security settings\n   • Monitor user activity and usage\n\nTIP: Regularly review user accounts and permissions to maintain security and proper access control."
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
        title: "Common Issues",
        content: "TROUBLESHOOTING COMMON PROBLEMS:\n\n1. LOGIN ISSUES\n   • Check username and password spelling\n   • Verify caps lock is off\n   • Try refreshing the page\n   • Clear browser cache and cookies\n   • Contact administrator for password reset\n\n2. APPOINTMENT SCHEDULING PROBLEMS\n   • Verify business hours are configured\n   • Check for conflicting appointments\n   • Ensure client and pet profiles exist\n   • Review service type availability\n   • Confirm user has scheduling permissions\n\n3. CALENDAR DISPLAY ISSUES\n   • Refresh the calendar page\n   • Check date range settings\n   • Verify appointment status filters\n   • Clear browser cache\n   • Try different browser or device\n\n4. REPORT GENERATION ERRORS\n   • Check date range parameters\n   • Verify data exists for selected period\n   • Ensure proper user permissions\n   • Try smaller date ranges\n   • Contact support if issues persist\n\n5. PERFORMANCE ISSUES\n   • Close unnecessary browser tabs\n   • Check internet connection speed\n   • Clear browser cache and cookies\n   • Restart browser or device\n   • Try incognito/private browsing mode\n\nTIP: Most issues can be resolved by refreshing the page or clearing browser cache."
      },
      {
        title: "Getting Support",
        content: "HOW TO GET HELP:\n\n1. BUILT-IN HELP SYSTEM\n   • Access through Other → Help menu\n   • Search for specific topics\n   • Browse categories for detailed guides\n   • Follow step-by-step instructions\n\n2. CONTACT SUPPORT\n   • Email: support@petschedulerpro.com\n   • Phone: 1-800-PET-HELP\n   • Live chat: Available during business hours\n   • Support ticket system for complex issues\n\n3. SELF-SERVICE RESOURCES\n   • Video tutorials and training materials\n   • Frequently asked questions (FAQ)\n   • User community forums\n   • Knowledge base articles\n\n4. TRAINING AND ONBOARDING\n   • Initial setup assistance\n   • Staff training sessions\n   • Best practices consultation\n   • Regular check-ins and updates\n\n5. EMERGENCY SUPPORT\n   • 24/7 emergency hotline for critical issues\n   • Priority support for business-critical problems\n   • Remote assistance for urgent situations\n   • Escalation procedures for complex issues\n\nTIP: Always provide specific details about your issue when contacting support for faster resolution."
      }
    ]
  }
];

export default function HelpPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<{sectionId: string, articleIndex: number} | null>(null);

  // Filter sections based on search
  const filteredSections = helpSections.filter(section => 
    section.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    section.content.some(article => 
      article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      article.content.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const handleSectionClick = (sectionId: string) => {
    setSelectedSection(sectionId);
    setSelectedArticle(null);
  };

  const handleArticleClick = (sectionId: string, articleIndex: number) => {
    setSelectedArticle({sectionId, articleIndex});
  };

  const handleBackToSections = () => {
    setSelectedSection(null);
    setSelectedArticle(null);
  };

  const handleBackToArticles = () => {
    setSelectedArticle(null);
  };

  const getCurrentSection = () => {
    return helpSections.find(section => section.id === selectedSection);
  };

  const getCurrentArticle = () => {
    if (!selectedArticle) return null;
    const section = helpSections.find(section => section.id === selectedArticle.sectionId);
    return section?.content[selectedArticle.articleIndex] || null;
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <HelpCircle className="h-8 w-8 text-blue-600" />
        <h1 className="text-3xl font-bold">Help & Documentation</h1>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search help articles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Main Content */}
      {selectedArticle ? (
        // Article View
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleBackToArticles}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <h2 className="text-2xl font-bold">{getCurrentArticle()?.title}</h2>
                  <p className="text-sm text-gray-600">{getCurrentSection()?.title}</p>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="prose prose-blue max-w-none">
              <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans">
                {getCurrentArticle()?.content}
              </pre>
            </div>
          </CardContent>
        </Card>
      ) : selectedSection ? (
        // Section Articles View
        <div>
          <div className="flex items-center gap-2 mb-6">
            <Button variant="ghost" size="sm" onClick={handleBackToSections}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h2 className="text-2xl font-bold">{getCurrentSection()?.title}</h2>
              <p className="text-gray-600">{getCurrentSection()?.description}</p>
            </div>
          </div>
          
          <div className="space-y-4">
            {getCurrentSection()?.content.map((article, index) => (
              <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold mb-2">{article.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2">
                        {article.content.substring(0, 150)}...
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
            )).map((card, index) => (
              <div key={index} onClick={() => handleArticleClick(selectedSection, index)}>
                {card}
              </div>
            ))}
          </div>
        </div>
      ) : (
        // Sections Grid View
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSections.map((section) => {
              const IconComponent = section.icon;
              return (
                <Card 
                  key={section.id} 
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleSectionClick(section.id)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <IconComponent className="h-6 w-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="text-lg">{section.title}</CardTitle>
                        <p className="text-sm text-gray-600 mt-1">{section.description}</p>
                      </div>
                    </div>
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