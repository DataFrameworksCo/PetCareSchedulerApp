import { Switch, Route, useLocation, Link } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import { LocationProvider } from "@/components/location-context";
import LocationSwitcher from "@/components/location-switcher";
import Dashboard from "@/pages/dashboard";
import GroomingCalendar from "@/pages/grooming-calendar";
import Clients from "@/pages/clients";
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
import CheckInSheetsPage from "@/pages/check-in-sheets";
import TimeClock from "@/pages/time-clock";
import ArchivesPage from "@/pages/archives";
import MyProfilePage from "@/pages/my-profile";
import PetCratePage from "@/pages/pet-crate";
import { SparkyButton } from "@/components/sparky-button";
import NotFound from "@/pages/not-found";
import SuperAdminLogin from "@/pages/super-admin-login";
import SuperAdminPage from "@/pages/super-admin";
import UserProfileDropdown from "@/components/user-profile-dropdown";
import NotificationsDropdown from "@/components/notifications-dropdown";
import HelpSystem from "@/components/help-system";
import { HelpdeskButton } from "@/components/helpdesk-modal";
import { ClockInWarning } from "@/components/clock-in-warning";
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
  UserCheck,
  Scissors,
  ChevronLeft,
  ChevronRight,
  Archive,
  User,
  Truck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useState, createContext, useContext } from "react";

// Main navigation items for sidebar
const mainNavigationItems = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine },
  { path: "/grooming", label: "Grooming", icon: Scissors },
  { path: "/boarding-calendar", label: "Boarding", icon: PawPrint },
  { path: "/clients", label: "Clients", icon: Users },
  { path: "/check-in-sheets", label: "Check-In Sheets", icon: FileText },
  { path: "/time-clock", label: "Time Clock", icon: Clock },
  { path: "/recurring-schedules", label: "Recurring", icon: Repeat },
  { path: "/archives", label: "Archives", icon: Archive },
  { path: "/my-profile", label: "My Profile", icon: User },
  { path: "/pet-crate", label: "Pet Crate", icon: Truck },
];

// Additional items for sidebar (under "More")
const otherNavigationItems = [
  { path: "/accounting", label: "Accounting", icon: DollarSign },
  { path: "/reports", label: "Reports", icon: ChartBar },
  { path: "/user-management", label: "Users", icon: Users },
  { path: "/settings", label: "Settings", icon: SettingsIcon },
  { path: "/forms-builder", label: "Forms Builder", icon: FormInput },
  { path: "/service-templates", label: "Service Templates", icon: FileText },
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
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [moreExpanded, setMoreExpanded] = useState(false);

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
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Left Sidebar - Desktop */}
      <div className={cn(
        "fixed left-0 top-0 z-50 h-full bg-white/95 backdrop-blur-md border-r border-slate-200/50 shadow-lg transition-all duration-300 hidden lg:flex flex-col",
        isSidebarCollapsed ? "w-16" : "w-64"
      )}>
        {/* Sidebar Header */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-200">
          {!isSidebarCollapsed ? (
            <>
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center shrink-0">
                <PawPrint className="text-white" size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-sm font-bold text-slate-800 truncate leading-tight">
                  {organization?.name || "Pet Scheduler Pro"}
                </h1>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="shrink-0 h-8 w-8"
              >
                <ChevronLeft size={14} />
              </Button>
            </>
          ) : (
            <div className="flex flex-col items-center w-full">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center mb-2">
                <PawPrint className="text-white" size={16} />
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="h-8 w-8"
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          )}
        </div>

        {/* Sidebar Navigation */}
        <div className="flex-1 overflow-y-auto py-4">
          <div className="space-y-2 px-3">
            {/* Main Navigation Items */}
            {mainNavigationItems.map((item) => {
              const Icon = item.icon;
              const isItemActive = isActive(item.path);
              return (
                <Link key={item.path} href={item.path}>
                  <div className={cn(
                    "flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200 cursor-pointer group",
                    isItemActive 
                      ? "bg-blue-50 text-blue-600 shadow-sm" 
                      : "text-slate-600 hover:text-blue-600 hover:bg-slate-50"
                  )}>
                    <Icon size={20} className="shrink-0" />
                    {!isSidebarCollapsed && <span className="font-medium">{item.label}</span>}
                  </div>
                </Link>
              );
            })}

            {/* Separator */}
            <div className="my-4 border-t border-slate-200"></div>

            {/* More Section - Collapsible */}
            <div>
              <button
                onClick={() => setMoreExpanded(!moreExpanded)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 cursor-pointer",
                  otherNavigationItems.some(item => isActive(item.path))
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-600 hover:text-blue-600 hover:bg-slate-50"
                )}
              >
                <div className="flex items-center space-x-3">
                  <MoreHorizontal size={20} className="shrink-0" />
                  {!isSidebarCollapsed && <span className="font-medium">More</span>}
                </div>
                {!isSidebarCollapsed && (
                  moreExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
                )}
              </button>
              
              {moreExpanded && !isSidebarCollapsed && (
                <div className="ml-4 mt-1 space-y-1">
                  {otherNavigationItems.map((item) => {
                    const Icon = item.icon;
                    const isItemActive = isActive(item.path);
                    return (
                      <Link key={item.path} href={item.path}>
                        <div className={cn(
                          "flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200 cursor-pointer group text-sm",
                          isItemActive 
                            ? "bg-blue-50 text-blue-600 shadow-sm" 
                            : "text-slate-600 hover:text-blue-600 hover:bg-slate-50"
                        )}>
                          <Icon size={18} className="shrink-0" />
                          <span className="font-medium">{item.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Top Bar - Mobile */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/50 shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <PawPrint className="text-white" size={16} />
            </div>
            <h1 className="text-lg font-bold text-slate-800">
              {organization?.name || "Pet Scheduler Pro"}
            </h1>
          </div>

          {/* Right Side */}
          <div className="flex items-center space-x-3">
            <LocationSwitcher variant="minimal" />
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
            <NotificationsDropdown />
            <UserProfileDropdown />
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="bg-white border-t border-slate-200 shadow-lg">
            <div className="px-4 py-2 space-y-1">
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
      </div>

      {/* Main Content Area */}
      <div className={cn(
        "flex-1 flex flex-col transition-all duration-300",
        "lg:ml-64",
        isSidebarCollapsed ? "lg:ml-16" : "lg:ml-64"
      )}>
        {/* Top Header - Desktop */}
        <div className="hidden lg:flex items-center justify-between px-6 py-4 bg-white/50 backdrop-blur-sm border-b border-slate-200/50">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-slate-800">
              {mainNavigationItems.find(item => isActive(item.path))?.label ||
               otherNavigationItems.find(item => isActive(item.path))?.label ||
               'Dashboard'}
            </h2>
          </div>
          
          <div className="flex items-center space-x-3">
            <LocationSwitcher showLabel={false} variant="minimal" />
            {/* Desktop search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <input 
                placeholder="Search..." 
                className="pl-9 pr-4 py-2 bg-slate-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-64"
              />
            </div>
            <NotificationsDropdown />
            <UserProfileDropdown />
          </div>
        </div>

        {/* Clock-In Warning Banner */}
        <ClockInWarning />

        {/* Main Content */}
        <main className="flex-1 p-6 pt-16 lg:pt-6">
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/grooming" component={GroomingCalendar} />
            <Route path="/boarding-calendar" component={BoardingCalendar} />
            <Route path="/clients" component={Clients} />
            <Route path="/check-in-sheets" component={CheckInSheetsPage} />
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
            <Route path="/time-clock" component={TimeClock} />
            <Route path="/archives" component={ArchivesPage} />
            <Route path="/support" component={SupportPage} />
            <Route path="/help" component={HelpPage} />
            <Route path="/my-profile" component={MyProfilePage} />
            <Route path="/pet-crate" component={PetCratePage} />
            <Route component={NotFound} />
          </Switch>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg">
        <div className="flex items-center justify-around px-1 py-1">
          {mainNavigationItems.slice(0, 4).map((item) => {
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

      {/* Help System */}
      <HelpSystem />
      <HelpdeskButton />
      
      {/* Sparky AI Assistant */}
      <SparkyButton />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <LocationProvider>
            <Router />
            <Toaster />
          </LocationProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;