import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { User2, LogOut, Settings, Clock, PlayCircle, StopCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { ThemeSelector } from "@/components/theme-selector";
import { useTheme, themes } from "@/components/theme-provider";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const BUILD_NUMBER = "20260116";

interface TimeClockEntry {
  id: number;
  userId: number;
  clockIn: string;
  clockOut?: string | null;
}

export default function UserProfileDropdown() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [elapsedTime, setElapsedTime] = useState("");

  const { data: activeTimeEntry } = useQuery<TimeClockEntry | null>({
    queryKey: ["/api/time-clock/active"],
    enabled: !!user,
    refetchInterval: 60000,
  });

  useEffect(() => {
    if (!activeTimeEntry?.clockIn) {
      setElapsedTime("");
      return;
    }

    const updateElapsedTime = () => {
      const clockInTime = new Date(activeTimeEntry.clockIn).getTime();
      const now = Date.now();
      const diff = now - clockInTime;
      
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      setElapsedTime(
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      );
    };

    updateElapsedTime();
    const interval = setInterval(updateElapsedTime, 1000);

    return () => clearInterval(interval);
  }, [activeTimeEntry?.clockIn]);

  const clockInMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/clock-in");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/active"] });
      toast({ title: "Clocked In", description: "You have successfully clocked in." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to clock in.", variant: "destructive" });
    }
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/clock-out");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/active"] });
      toast({ title: "Clocked Out", description: "You have successfully clocked out." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to clock out.", variant: "destructive" });
    }
  });

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      window.location.reload();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleNavigateToSettings = () => {
    setLocation("/settings");
  };

  const handleClockToggle = () => {
    if (activeTimeEntry) {
      clockOutMutation.mutate();
    } else {
      clockInMutation.mutate();
    }
  };

  const isClockedIn = !!activeTimeEntry;

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={isClockedIn ? "destructive" : "outline"}
        size="sm"
        onClick={handleClockToggle}
        disabled={clockInMutation.isPending || clockOutMutation.isPending}
      >
        {isClockedIn ? (
          <>
            <StopCircle className="h-4 w-4 mr-1" />
            Clocked In {elapsedTime}
          </>
        ) : (
          <>
            <PlayCircle className="h-4 w-4 mr-1" />
            Clock In
          </>
        )}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={""} alt={user?.username || ""} />
              <AvatarFallback>
                {user?.firstName?.[0] || user?.username?.[0] || "U"}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {user?.firstName && user?.lastName
                  ? `${user.firstName} ${user.lastName}`
                  : user?.username}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {user?.email || "No email"}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <div className="p-1">
            <ThemeSelector />
          </div>

          <DropdownMenuItem onClick={handleNavigateToSettings}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <div className="px-2 py-1.5 text-xs text-muted-foreground text-center">
            Build Number: {BUILD_NUMBER}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
