import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { 
  Calendar, 
  ChartLine, 
  Clock, 
  Users, 
  ChartBar, 
  Settings,
  PawPrint,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Timer,
  Bot
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebar } from "@/App";

type SidebarSettings = {
  dashboard: boolean;
  calendar: boolean;
  clients: boolean;
  appointments: boolean;
  reports: boolean;
  recurringSchedules: boolean;
  timeClock: boolean;
  sparky: boolean;
};

const allNavigationItems = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine, settingKey: "dashboard" },
  { path: "/calendar", label: "Calendar", icon: Calendar, settingKey: "calendar" },
  { path: "/clients", label: "Clients", icon: Users, settingKey: "clients" },
  { path: "/appointments", label: "Appointments", icon: Clock, settingKey: "appointments" },
  { path: "/reports", label: "Reports", icon: ChartBar, settingKey: "reports" },
  { path: "/recurring-schedules", label: "Recurring", icon: RefreshCw, settingKey: "recurringSchedules" },
  { path: "/time-clock", label: "Time Clock", icon: Timer, settingKey: "timeClock" },
  { path: "/sparky", label: "Sparky AI", icon: Bot, settingKey: "sparky" },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { isCollapsed, setIsCollapsed } = useSidebar();

  const { data: sidebarSettings } = useQuery<SidebarSettings>({
    queryKey: ["/api/organization/sidebar-settings"],
  });

  const defaultSettings: SidebarSettings = {
    dashboard: true,
    calendar: true,
    clients: true,
    appointments: true,
    reports: true,
    recurringSchedules: true,
    timeClock: true,
    sparky: true
  };

  const settings = sidebarSettings || defaultSettings;

  // Filter navigation items based on settings
  const navigationItems = allNavigationItems.filter(
    item => settings[item.settingKey as keyof SidebarSettings] !== false
  );

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location === "/" || location === "/dashboard";
    }
    return location === path;
  };

  const NavigationItem = ({ item }: { item: typeof allNavigationItems[0] }) => {
    const Icon = item.icon;
    const isItemActive = isActive(item.path);

    const itemContent = (
      <div
        className={cn(
          "flex items-center px-3 py-3 rounded-xl transition-all duration-200 cursor-pointer group relative",
          isCollapsed ? "justify-center" : "space-x-3",
          isItemActive
            ? "bg-gradient-to-r from-primary to-accent text-white shadow-lg scale-105"
            : "text-muted-foreground hover:text-primary hover:bg-primary/5 hover:scale-105"
        )}
      >
        <Icon 
          size={20} 
          className={cn(
            "transition-transform duration-200",
            isItemActive && "drop-shadow-sm",
            !isCollapsed && "group-hover:scale-110"
          )}
        />
        {!isCollapsed && (
          <span className={cn(
            "font-medium transition-all duration-200",
            isItemActive && "font-semibold"
          )}>
            {item.label}
          </span>
        )}
        {isItemActive && !isCollapsed && (
          <div className="absolute right-2 w-2 h-2 bg-white/80 rounded-full animate-pulse" />
        )}
      </div>
    );

    if (isCollapsed) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href={item.path}>
              {itemContent}
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">
            {item.label}
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <Link href={item.path}>
        {itemContent}
      </Link>
    );
  };

  const SettingsItem = () => {
    const isSettingsActive = isActive("/settings");

    const settingsContent = (
      <div
        className={cn(
          "flex items-center px-3 py-3 rounded-xl transition-all duration-200 cursor-pointer group relative",
          isCollapsed ? "justify-center" : "space-x-3",
          isSettingsActive
            ? "bg-gradient-to-r from-primary to-accent text-white shadow-lg scale-105"
            : "text-muted-foreground hover:text-primary hover:bg-primary/5 hover:scale-105"
        )}
      >
        <Settings 
          size={20} 
          className={cn(
            "transition-transform duration-200",
            isSettingsActive && "drop-shadow-sm",
            !isCollapsed && "group-hover:scale-110"
          )}
        />
        {!isCollapsed && (
          <span className={cn(
            "font-medium transition-all duration-200",
            isSettingsActive && "font-semibold"
          )}>
            Settings
          </span>
        )}
        {isSettingsActive && !isCollapsed && (
          <div className="absolute right-2 w-2 h-2 bg-white/80 rounded-full animate-pulse" />
        )}
      </div>
    );

    if (isCollapsed) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href="/settings">
              {settingsContent}
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">
            Settings
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <Link href="/settings">
        {settingsContent}
      </Link>
    );
  };

  return (
    <aside className={cn(
      "bg-white/80 backdrop-blur-xl border-r border-border/50 fixed h-full z-10 transition-all duration-300 shadow-xl",
      isCollapsed ? "w-16" : "sidebar-width"
    )}>
      {/* Logo/Brand */}
      <div className={cn(
        "border-b border-border/50 flex items-center backdrop-blur-sm",
        isCollapsed ? "p-3 justify-center" : "p-6"
      )}>
        {isCollapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-lg">
                <PawPrint className="text-white" size={20} />
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" className="bg-foreground text-background">
              PetCare Pro
            </TooltipContent>
          </Tooltip>
        ) : (
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-lg">
              <PawPrint className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                PetCare Pro
              </h1>
              <p className="text-sm text-muted-foreground font-medium">Scheduling System</p>
            </div>
          </div>
        )}
      </div>

      {/* Toggle Button */}
      <div className={cn(
        "flex",
        isCollapsed ? "justify-center p-2" : "justify-end p-4"
      )}>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-200 backdrop-blur-sm"
        >
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
      
      {/* Navigation */}
      <nav className={cn("px-3", isCollapsed ? "px-2" : "px-4")}>
        <ul className="space-y-2">
          {navigationItems.map((item) => (
            <li key={item.path}>
              <NavigationItem item={item} />
            </li>
          ))}
        </ul>
        
        {/* Settings at bottom */}
        <div className={cn(
          "border-t border-border/30 pt-4 mt-8",
          isCollapsed && "border-border/50"
        )}>
          <SettingsItem />
        </div>
      </nav>
    </aside>
  );
}
