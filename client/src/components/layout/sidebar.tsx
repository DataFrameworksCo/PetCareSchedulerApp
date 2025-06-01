import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  Calendar, 
  ChartLine, 
  Clock, 
  Users, 
  ChartBar, 
  Settings,
  PawPrint,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebar } from "@/App";

const navigationItems = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine },
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/clients", label: "Clients", icon: Users },
  { path: "/appointments", label: "Appointments", icon: Clock },
  { path: "/reports", label: "Reports", icon: ChartBar },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { isCollapsed, setIsCollapsed } = useSidebar();

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location === "/" || location === "/dashboard";
    }
    return location === path;
  };

  const NavigationItem = ({ item }: { item: typeof navigationItems[0] }) => {
    const Icon = item.icon;
    const isItemActive = isActive(item.path);

    const itemContent = (
      <div
        className={cn(
          "flex items-center px-3 py-2 rounded-lg transition-colors cursor-pointer",
          isCollapsed ? "justify-center" : "space-x-3",
          isItemActive
            ? "bg-primary text-white"
            : "text-slate-600 hover:bg-slate-100"
        )}
      >
        <Icon size={18} />
        {!isCollapsed && <span>{item.label}</span>}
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
          "flex items-center px-3 py-2 rounded-lg transition-colors cursor-pointer",
          isCollapsed ? "justify-center" : "space-x-3",
          isSettingsActive
            ? "bg-primary text-white"
            : "text-slate-600 hover:bg-slate-100"
        )}
      >
        <Settings size={18} />
        {!isCollapsed && <span>Settings</span>}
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
      "bg-white shadow-sm border-r border-slate-200 fixed h-full z-10 transition-all duration-300",
      isCollapsed ? "w-16" : "sidebar-width"
    )}>
      {/* Logo/Brand */}
      <div className={cn(
        "border-b border-slate-200 flex items-center",
        isCollapsed ? "p-3 justify-center" : "p-6"
      )}>
        {isCollapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <PawPrint className="text-white text-lg" size={20} />
              </div>
            </TooltipTrigger>
            <TooltipContent side="right">
              PetCare Pro
            </TooltipContent>
          </Tooltip>
        ) : (
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <PawPrint className="text-white text-lg" size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">PetCare Pro</h1>
              <p className="text-sm text-slate-500">Scheduling System</p>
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
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      
      {/* Navigation */}
      <nav className={cn("px-2", isCollapsed ? "px-2" : "px-4")}>
        <ul className="space-y-2">
          {navigationItems.map((item) => (
            <li key={item.path}>
              <NavigationItem item={item} />
            </li>
          ))}
        </ul>
        
        {/* Settings at bottom */}
        <div className={cn(
          "border-t border-slate-200 pt-4 mt-8",
          isCollapsed && "border-slate-300"
        )}>
          <SettingsItem />
        </div>
      </nav>
    </aside>
  );
}
