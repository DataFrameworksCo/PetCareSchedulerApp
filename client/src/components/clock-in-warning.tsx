import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Clock, X, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TimeClockEntry } from "@shared/schema";

export function ClockInWarning() {
  const [dismissed, setDismissed] = useState(false);
  const [, setLocation] = useLocation();

  const { data: clockStatus, isLoading } = useQuery<{ isClockedIn: boolean; activeEntry?: TimeClockEntry }>({
    queryKey: ["/api/time-clock/status"],
    refetchInterval: 60000,
  });

  if (isLoading || dismissed || clockStatus?.isClockedIn) {
    return null;
  }

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-amber-800">
              You are not clocked in
            </p>
            <p className="text-xs text-amber-600">
              Remember to clock in before starting work to track your hours.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            className="bg-amber-600 hover:bg-amber-700 text-white"
            onClick={() => setLocation("/time-clock")}
          >
            <LogIn className="h-3 w-3 mr-1" />
            Clock In
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-amber-600 hover:text-amber-800 hover:bg-amber-100"
            onClick={() => setDismissed(true)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
