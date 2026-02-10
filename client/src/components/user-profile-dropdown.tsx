import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut, Settings, PlayCircle, PauseCircle, Coffee, User } from "lucide-react";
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
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const BUILD_NUMBER = "20260119";

interface TimeClockEntry {
  id: number;
  userId: number;
  clockInTime: string;
  clockOutTime?: string | null;
  isOnBreak?: boolean;
  breakStartTime?: string | null;
  breakMinutes?: number;
}

export default function UserProfileDropdown() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [elapsedTime, setElapsedTime] = useState("");

  const { data: clockStatus } = useQuery<{ isClockedIn: boolean; activeEntry: TimeClockEntry | null }>({
    queryKey: ["/api/time-clock/status"],
    enabled: !!user,
    refetchInterval: 10000,
  });

  const activeTimeEntry = clockStatus?.activeEntry;
  const isOnBreak = activeTimeEntry?.isOnBreak;

  useEffect(() => {
    if (!activeTimeEntry?.clockInTime) {
      setElapsedTime("");
      return;
    }

    const updateElapsedTime = () => {
      const clockInTime = new Date(activeTimeEntry.clockInTime).getTime();
      const now = Date.now();
      let diff = now - clockInTime;
      
      // Subtract break time
      const breakMs = (activeTimeEntry.breakMinutes || 0) * 60 * 1000;
      diff -= breakMs;
      
      // If on break, subtract current break duration
      if (activeTimeEntry.isOnBreak && activeTimeEntry.breakStartTime) {
        const breakStart = new Date(activeTimeEntry.breakStartTime).getTime();
        diff -= (now - breakStart);
      }
      
      if (diff < 0) diff = 0;
      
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
  }, [activeTimeEntry?.clockInTime, activeTimeEntry?.isOnBreak, activeTimeEntry?.breakStartTime, activeTimeEntry?.breakMinutes]);

  const clockInMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/clock-in");
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
        throw new Error(errorData.message || "Failed to clock in");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/status"] });
      toast({ title: "Clocked In", description: "You have successfully clocked in." });
    },
    onError: (error: Error) => {
      console.error("Clock-in error:", error);
      toast({ title: "Error", description: error.message || "Failed to clock in.", variant: "destructive" });
    }
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/clock-out");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/status"] });
      toast({ title: "Clocked Out", description: "You have successfully clocked out." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to clock out.", variant: "destructive" });
    }
  });

  const startBreakMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/start-break");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/status"] });
      toast({ title: "Break Started", description: "Your break has started. Time is paused." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to start break.", variant: "destructive" });
    }
  });

  const endBreakMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/end-break");
      return response.json();
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["/api/time-clock/status"] });
      const previousData = queryClient.getQueryData<{ isClockedIn: boolean; activeEntry: TimeClockEntry | null }>(["/api/time-clock/status"]);
      
      if (previousData?.activeEntry?.breakStartTime) {
        const breakStart = new Date(previousData.activeEntry.breakStartTime).getTime();
        const breakDurationMinutes = Math.floor((Date.now() - breakStart) / (1000 * 60));
        const newBreakMinutes = (previousData.activeEntry.breakMinutes || 0) + breakDurationMinutes;
        
        queryClient.setQueryData(["/api/time-clock/status"], {
          ...previousData,
          activeEntry: {
            ...previousData.activeEntry,
            isOnBreak: false,
            breakStartTime: null,
            breakMinutes: newBreakMinutes,
          },
        });
      }
      return { previousData };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["/api/time-clock/status"], context.previousData);
      }
      toast({ title: "Error", description: "Failed to end break.", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/status"] });
    },
    onSuccess: () => {
      toast({ title: "Break Ended", description: "Welcome back! Time resumed." });
    },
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

  const handleClockIn = () => clockInMutation.mutate();
  const handleClockOut = () => clockOutMutation.mutate();
  const handleStartBreak = () => startBreakMutation.mutate();
  const handleEndBreak = () => endBreakMutation.mutate();

  const isClockedIn = !!activeTimeEntry;
  const isPending = clockInMutation.isPending || clockOutMutation.isPending || startBreakMutation.isPending || endBreakMutation.isPending;

  return (
    <div className="flex items-center gap-2">
      {isClockedIn ? (
        <>
          {isOnBreak ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleEndBreak}
              disabled={isPending}
              className="bg-amber-100 border-amber-300 text-amber-700 hover:bg-amber-200"
            >
              <Coffee className="h-4 w-4 mr-1" />
              On Break - Resume
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleStartBreak}
                disabled={isPending}
                className="text-amber-600 border-amber-300 hover:bg-amber-50"
                title="Take a break"
              >
                <Coffee className="h-4 w-4" />
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleClockOut}
                disabled={isPending}
              >
                <PauseCircle className="h-4 w-4 mr-1" />
                Clocked In {elapsedTime}
              </Button>
            </>
          )}
        </>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={handleClockIn}
          disabled={isPending}
        >
          <PlayCircle className="h-4 w-4 mr-1" />
          Clock In
        </Button>
      )}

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

          <DropdownMenuItem onClick={() => setLocation("/my-profile")}>
            <User className="mr-2 h-4 w-4" />
            <span>My Profile</span>
          </DropdownMenuItem>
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
