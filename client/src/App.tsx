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
import Login from "@/pages/login";
import UserManagement from "@/pages/user-management";
import NotFound from "@/pages/not-found";
import UserProfileDropdown from "@/components/user-profile-dropdown";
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
  Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";

// Navigation items for the top bar
const navigationItems = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine },
  { path: "/calendar", label: "Calendar", icon: CalendarIcon },
  { path: "/clients", label: "Clients", icon: Users },
  { path: "/appointments", label: "Appointments", icon: Clock },
  { path: "/reports", label: "Reports", icon: ChartBar },
  { path: "/user-management", label: "Users", icon: Users },
];

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  // Helper function to check if a path is active
  const isActive = (path: string) => {
    return location === path || (path === "/dashboard" && location === "/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/50 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <PawPrint className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">PetCare Pro</h1>
            </div>
          </div>

          {/* Center Navigation */}
          <div className="hidden md:flex items-center space-x-1 bg-slate-100/80 rounded-full p-1">
            {navigationItems.map((item) => {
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
          </div>

          {/* Right Side */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <input 
                placeholder="Search..." 
                className="pl-9 pr-4 py-2 bg-slate-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-48"
              />
            </div>
            <Button variant="ghost" size="icon" className="relative">
              <Bell size={18} />
              <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></div>
            </Button>
            <UserProfileDropdown />
          </div>
        </div>
      </nav>

      {/* Settings in top right corner for easy access */}
      <Link href="/settings">
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn(
            "fixed top-4 right-20 z-40",
            isActive("/settings") && "bg-blue-100 text-blue-600"
          )}
        >
          <SettingsIcon size={18} />
        </Button>
      </Link>

      {/* Main Content */}
      <main className="pt-20 min-h-screen">
        <div className="container mx-auto px-6 py-8">
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/calendar" component={Calendar} />
            <Route path="/clients" component={Clients} />
            <Route path="/appointments" component={Appointments} />
            <Route path="/reports" component={Reports} />
            <Route path="/user-management" component={UserManagement} />
            <Route path="/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </main>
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