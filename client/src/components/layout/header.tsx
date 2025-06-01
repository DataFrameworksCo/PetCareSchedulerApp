import UserProfileDropdown from "@/components/user-profile-dropdown";
import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Header() {
  return (
    <header className="bg-white/70 backdrop-blur-xl border-b border-border/50 px-6 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Search clients, pets, appointments..." 
              className="pl-10 w-80 bg-muted/50 border-0 focus:bg-white transition-colors"
            />
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" className="relative">
            <Bell size={20} />
            <div className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full"></div>
          </Button>
          <UserProfileDropdown />
        </div>
      </div>
    </header>
  );
}