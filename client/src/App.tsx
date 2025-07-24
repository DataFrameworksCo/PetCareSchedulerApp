import { Switch, Route, useLocation, Link } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import Dashboard from "@/pages/dashboard";
import Calendar from "@/pages/calendar";
import Clients from "@/pages/clients";
import Appointments from "@/pages/appointments";
import Settings from "@/pages/settings";
import Reports from "@/pages/reports";
import Accounting from "@/pages/accounting";
import LoginPage from "@/pages/login-page";
import CreateOrganization from "@/pages/create-organization";
import UserManagement from "@/pages/user-management";
import FormsBuilder from "@/pages/forms-builder";
import ServiceTemplatesPage from "@/pages/service-templates-page";
import HelpPage from "@/pages/help-page";
import SupportPage from "@/pages/support-page";
import RecurringSchedules from "@/pages/recurring-schedules";
import InventoryManagement from "@/pages/inventory-management";
import BusinessAnalytics from "@/pages/business-analytics";
import PetHealthTracking from "@/pages/pet-health-tracking";
import MarketingTools from "@/pages/marketing-tools";
import StaffManagement from "@/pages/staff-management";
import BoardingCalendar from "@/pages/boarding-calendar";
import NotFound from "@/pages/not-found";
import SuperAdminLogin from "@/pages/super-admin-login";
import SuperAdminPage from "@/pages/super-admin";
import UserProfileDropdown from "@/components/user-profile-dropdown";
import NotificationsDropdown from "@/components/notifications-dropdown";
import HelpSystem from "@/components/help-system";
import { HelpdeskButton } from "@/components/helpdesk-modal";
import { cn } from "@/lib/utils";
import { 
  Calendar as CalendarIcon, 
  ChartLine, 
  Clock, 
  Users, 
  ChartBar, 
  Settings as SettingsIcon,
  PawPrint,
  Search,
  Menu,
  X,
  DollarSign,
  FileText,
  ChevronDown,
  FormInput,
  MoreHorizontal,
  HelpCircle,
  Repeat,
  Package,
  BarChart3,
  Heart,
  Mail,
  UserCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useState } from "react";

// Main navigation items for mobile bottom bar and desktop top bar
const mainNavigationItems = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine },
  { path: "/calendar", label: "Calendar", icon: CalendarIcon },
  { path: "/boarding-calendar", label: "Boarding", icon: PawPrint },
  { path: "/clients", label: "Clients", icon: Users },
  { path: "/appointments", label: "Appointments", icon: Clock },
];

// Additional items for dropdown menu
const otherNavigationItems = [
  { path: "/accounting", label: "Accounting", icon: DollarSign },
  { path: "/reports", label: "Reports", icon: ChartBar },
  { path: "/user-management", label: "Users", icon: Users },
  { path: "/settings", label: "Settings", icon: SettingsIcon },
  { path: "/forms-builder", label: "Forms Builder", icon: FormInput },
  { path: "/service-templates", label: "Service Templates", icon: FileText },
  { path: "/recurring-schedules", label: "Recurring Schedules", icon: Repeat },
  { path: "/inventory", label: "Inventory", icon: Package },
  { path: "/analytics", label: "Business Analytics", icon: BarChart3 },
  { path: "/pet-health", label: "Pet Health", icon: Heart },
  { path: "/marketing", label: "Marketing", icon: Mail },
  { path: "/staff", label: "Staff Management", icon: UserCheck },
  { path: "/support", label: "Support", icon: HelpCircle },
  { path: "/help", label: "Help", icon: HelpCircle },
];

function Router() {
  const { isAuthenticated, isLoading, organization } = useAuth();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Helper function to check if a path is active
  const isActive = (path: string) => {
    return location === path || (path === "/dashboard" && location === "/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <PawPrint className="text-white h-8 w-8" />
            </div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          </div>
          <p className="text-slate-600 mt-4">Loading Pet Scheduler Pro...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/super-admin-login" component={SuperAdminLogin} />
        <Route path="/super-admin" component={SuperAdminPage} />
        <Route path="/create-organization" component={CreateOrganization} />
        <Route component={LoginPage} />
      </Switch>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/50 shadow-sm">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4">
          {/* Logo */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <PawPrint className="text-white" size={16} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-800">
                {organization?.name || "Pet Scheduler Pro"}
              </h1>
            </div>
          </div>

          {/* Desktop Center Navigation */}
          <div className="hidden lg:flex items-center space-x-1 bg-slate-100/80 rounded-full p-1">
            {mainNavigationItems.map((item) => {
              const Icon = item.icon;
              const isItemActive = isActive(item.path);
              return (
                <Link key={item.path} href={item.path}>
                  <div className={cn(
                    "flex items-center space-x-2 px-4 py-2 rounded-full transition-all duration-200 cursor-pointer",
                    isItemActive 
                      ? "bg-white text-blue-600 shadow-sm" 
                      : "text-slate-600 hover:text-blue-600 hover:bg-white/50"
                  )}>
                    <Icon size={18} />
                    <span className="font-medium">{item.label}</span>
                  </div>
                </Link>
              );
            })}
            {/* Other dropdown for additional items */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="flex items-center space-x-2 px-4 py-2 rounded-full transition-all duration-200 text-slate-600 hover:text-blue-600 hover:bg-white/50"
                >
                  <MoreHorizontal size={18} />
                  <span className="font-medium">Other</span>
                  <ChevronDown size={14} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {otherNavigationItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <DropdownMenuItem key={item.path} asChild>
                      <Link href={item.path}>
                        <div className="flex items-center space-x-2 w-full">
                          <Icon size={16} />
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Right Side */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Mobile menu button */}
            <Button 
              variant="ghost" 
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
            
            {/* Desktop search - hidden on mobile */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <input 
                placeholder="Search..." 
                className="pl-9 pr-4 py-2 bg-slate-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-32 lg:w-48"
              />
            </div>
            
            <NotificationsDropdown />
            <UserProfileDropdown />
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 shadow-lg">
            <div className="px-4 py-2 space-y-1">
              {/* Mobile search */}
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  placeholder="Search..." 
                  className="w-full pl-9 pr-4 py-2 bg-slate-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              
              {/* Mobile navigation items */}
              {[...mainNavigationItems, ...otherNavigationItems].map((item) => {
                const Icon = item.icon;
                const isItemActive = isActive(item.path);
                return (
                  <Link key={item.path} href={item.path} onClick={() => setIsMobileMenuOpen(false)}>
                    <div className={cn(
                      "flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer",
                      isItemActive 
                        ? "bg-blue-50 text-blue-600" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}>
                      <Icon size={20} />
                      <span className="font-medium">{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg">
        <div className="flex items-center justify-around px-1 py-1">
          {mainNavigationItems.map((item) => {
            const Icon = item.icon;
            const isItemActive = isActive(item.path);
            return (
              <Link key={item.path} href={item.path}>
                <div className={cn(
                  "flex flex-col items-center justify-center px-2 py-2 rounded-xl transition-all duration-200 cursor-pointer min-w-0 touch-manipulation min-h-[60px] flex-1",
                  isItemActive 
                    ? "text-blue-600 bg-blue-50" 
                    : "text-slate-500 hover:text-slate-700 active:bg-slate-50"
                )}>
                  <Icon size={22} className="mb-1" />
                  <span className="text-[10px] font-medium truncate leading-tight">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-16 sm:pt-20 pb-20 lg:pb-8 min-h-screen">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-8">
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/calendar" component={Calendar} />
            <Route path="/boarding-calendar" component={BoardingCalendar} />
            <Route path="/clients" component={Clients} />
            <Route path="/appointments" component={Appointments} />
            <Route path="/accounting" component={Accounting} />
            <Route path="/reports" component={Reports} />
            <Route path="/user-management" component={UserManagement} />
            <Route path="/settings" component={Settings} />
            <Route path="/forms-builder" component={FormsBuilder} />
            <Route path="/service-templates" component={ServiceTemplatesPage} />
            <Route path="/recurring-schedules" component={RecurringSchedules} />
            <Route path="/inventory" component={InventoryManagement} />
            <Route path="/analytics" component={BusinessAnalytics} />
            <Route path="/pet-health" component={PetHealthTracking} />
            <Route path="/marketing" component={MarketingTools} />
            <Route path="/staff" component={StaffManagement} />
            <Route path="/support" component={SupportPage} />
            <Route path="/help" component={HelpPage} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 sm:px-6 py-4">
          <div className="text-center text-sm text-slate-600">
            Powered by: The Good Computer Co.
          </div>
        </div>
      </footer>
      
      {/* Help System */}
      <HelpSystem />
      <HelpdeskButton />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;