import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  Calendar, 
  ChartLine, 
  Clock, 
  Users, 
  ChartBar, 
  Settings,
  PawPrint
} from "lucide-react";

const navigationItems = [
  { path: "/dashboard", label: "Dashboard", icon: ChartLine },
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/clients", label: "Clients", icon: Users },
  { path: "/appointments", label: "Appointments", icon: Clock },
  { path: "/reports", label: "Reports", icon: ChartBar },
];

export default function Sidebar() {
  const [location] = useLocation();

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location === "/" || location === "/dashboard";
    }
    return location === path;
  };

  return (
    <aside className="sidebar-width bg-white shadow-sm border-r border-slate-200 fixed h-full z-10">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <PawPrint className="text-white text-lg" size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">PetCare Pro</h1>
            <p className="text-sm text-slate-500">Scheduling System</p>
          </div>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="p-4">
        <ul className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <Link href={item.path}>
                  <div
                    className={cn(
                      "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors cursor-pointer",
                      isActive(item.path)
                        ? "bg-primary text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        
        {/* Settings at bottom */}
        <div className="border-t border-slate-200 mt-8 pt-4">
          <Link href="/settings">
            <div className="flex items-center space-x-3 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
              <Settings size={18} />
              <span>Settings</span>
            </div>
          </Link>
        </div>
      </nav>
    </aside>
  );
}
