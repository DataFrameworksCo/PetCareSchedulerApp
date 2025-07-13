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
        content: "This system helps you manage your pet grooming business efficiently. You can schedule appointments, manage clients and pets, track payments, and generate reports."
      },
      {
        title: "First Steps",
        content: "1. Set up your business information in Settings\n2. Add your first client in the Clients section\n3. Create appointments in the Calendar or Appointments section\n4. Configure business hours and locations as needed"
      },
      {
        title: "Navigation",
        content: "Use the main navigation bar to access Dashboard, Calendar, Clients, and Appointments. Additional features are available in the 'Other' dropdown menu including Accounting, Reports, User Management, Settings, and Forms Builder."
      }
    ]
  },
  {
    id: "clients",
    title: "Client Management",
    icon: Users,
    content: [
      {
        title: "Adding New Clients",
        content: "Click the 'Add Client' button to create a new client record. Fill in their contact information including name, phone, email, and address. All fields marked with * are required."
      },
      {
        title: "Managing Pet Profiles",
        content: "Each client can have multiple pets. Add pet information including name, breed, age, weight, and any special notes or medical conditions. This information helps provide better care during appointments."
      },
      {
        title: "Client Tags",
        content: "Use tags to categorize clients (VIP, Regular, New, etc.). Tags help you quickly identify client types and provide appropriate service levels. You can create custom tags in the Settings section."
      },
      {
        title: "Client History",
        content: "View a complete history of all appointments and services for each client. This includes past grooming sessions, boarding stays, and payment records."
      }
    ]
  },
  {
    id: "appointments",
    title: "Appointment Management",
    icon: Clock,
    content: [
      {
        title: "Creating Appointments",
        content: "Schedule appointments by selecting a date and time, choosing the client and pet, selecting the service type (grooming or boarding), and adding any special notes or instructions."
      },
      {
        title: "Appointment Status",
        content: "Track appointments through different statuses:\n• Scheduled - Appointment is booked\n• Checked In - Pet has arrived\n• In Progress - Service is being performed\n• Completed - Service finished\n• Cancelled - Appointment cancelled\n• No Show - Client didn't arrive"
      },
      {
        title: "Check-in Process",
        content: "When a client arrives, use the check-in feature to mark their appointment as started. Add any last-minute notes or observations about the pet's condition."
      },
      {
        title: "Check-out Process",
        content: "After completing services, check out the appointment by adding service notes, total amount, payment method, and payment status. This finalizes the appointment record."
      }
    ]
  },
  {
    id: "calendar",
    title: "Calendar System",
    icon: Calendar,
    content: [
      {
        title: "Calendar View",
        content: "The calendar provides a visual overview of all scheduled appointments. You can view appointments by month and easily see your daily schedule at a glance."
      },
      {
        title: "Scheduling Conflicts",
        content: "The system helps prevent double-bookings by showing existing appointments when scheduling new ones. Always check the calendar before confirming appointments."
      },
      {
        title: "Appointment Details",
        content: "Click on any appointment in the calendar to view full details including client information, pet details, service type, and appointment notes."
      },
      {
        title: "Business Hours",
        content: "Set your business hours in Settings to ensure appointments can only be scheduled during operating hours. You can also add closure dates for holidays or vacation days."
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