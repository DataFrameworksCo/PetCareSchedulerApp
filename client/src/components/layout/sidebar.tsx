import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { 
  ChartLine, 
  Clock, 
  Users, 
  ChartBar, 
  Settings,
  PawPrint,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Timer,
  Bot,
  Scissors,
  Home,
  FileText,
  Calendar,
  MoreHorizontal
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebar } from "@/App";
import { BUILD_INFO } from "@/lib/build-info";

type NavigationItem = {
  path: string;
  label: string;
  icon: any;
};

const mainNavigationItems: NavigationItem[] = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine },
  { path: "/grooming-calendar", label: "Grooming", icon: Scissors },
  { path: "/boarding", label: "Boarding", icon: Home },
  { path: "/clients", label: "Clients", icon: Users },
  { path: "/check-in-sheets", label: "Check-in Sheets", icon: FileText },
  { path: "/time-clock", label: "Time Clock", icon: Timer },
  { path: "/recurring-schedules", label: "Recurring", icon: RefreshCw },
];

const moreNavigationItems: NavigationItem[] = [
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/appointments", label: "Appointments", icon: Clock },
  { path: "/reports", label: "Reports", icon: ChartBar },
  { path: "/sparky", label: "Sparky AI", icon: Bot },
  { path: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { isCollapsed, setIsCollapsed } = useSidebar();
  const [moreExpanded, setMoreExpanded] = useState(false);

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location === "/" || location === "/dashboard";
    }
    return location === path;
  };

  const isMoreSectionActive = moreNavigationItems.some(item => isActive(item.path));

  const NavigationItem = ({ item }: { item: NavigationItem }) => {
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

  const MoreSection = () => {
    const moreButtonContent = (
      <div
        onClick={() => !isCollapsed && setMoreExpanded(!moreExpanded)}
        className={cn(
          "flex items-center px-3 py-3 rounded-xl transition-all duration-200 cursor-pointer group relative",
          isCollapsed ? "justify-center" : "space-x-3 justify-between",
          isMoreSectionActive && !moreExpanded
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:text-primary hover:bg-primary/5"
        )}
      >
        <div className="flex items-center space-x-3">
          <MoreHorizontal 
            size={20} 
            className="transition-transform duration-200"
          />
          {!isCollapsed && (
            <span className="font-medium">More</span>
          )}
        </div>
        {!isCollapsed && (
          moreExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />
        )}
      </div>
    );

    if (isCollapsed) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <div>{moreButtonContent}</div>
          </TooltipTrigger>
          <TooltipContent side="right" className="p-0">
            <div className="py-2">
              {moreNavigationItems.map((item) => (
                <Link key={item.path} href={item.path}>
                  <div className={cn(
                    "flex items-center px-4 py-2 hover:bg-primary/10 cursor-pointer",
                    isActive(item.path) && "bg-primary/10 text-primary font-medium"
                  )}>
                    <item.icon size={16} className="mr-2" />
                    {item.label}
                  </div>
                </Link>
              ))}
            </div>
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <div>
        {moreButtonContent}
        {moreExpanded && (
          <div className="ml-4 mt-1 space-y-1 border-l-2 border-border/30 pl-2">
            {moreNavigationItems.map((item) => (
              <NavigationItem key={item.path} item={item} />
            ))}
          </div>
        )}
      </div>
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
          {mainNavigationItems.map((item) => (
            <li key={item.path}>
              <NavigationItem item={item} />
            </li>
          ))}
        </ul>
        
        {/* More Section */}
        <div className={cn(
          "border-t border-border/30 pt-4 mt-4",
          isCollapsed && "border-border/50"
        )}>
          <MoreSection />
        </div>
      </nav>

      {/* Build Info Footer */}
      <div className={cn(
        "absolute bottom-0 left-0 right-0 border-t border-border/30 p-3",
        isCollapsed ? "text-center" : "px-4"
      )}>
        {isCollapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="text-xs text-muted-foreground/60 cursor-default">
                #{BUILD_INFO.buildNumber}
              </div>
            </TooltipTrigger>
            <TooltipContent side="right">
              Build #{BUILD_INFO.buildNumber} • v{BUILD_INFO.version}
            </TooltipContent>
          </Tooltip>
        ) : (
          <div className="text-xs text-muted-foreground/60">
            Build #{BUILD_INFO.buildNumber} • v{BUILD_INFO.version}
          </div>
        )}
      </div>
    </aside>
  );
}
