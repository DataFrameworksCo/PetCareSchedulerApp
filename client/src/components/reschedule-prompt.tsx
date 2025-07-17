import { useState } from "react";
import { Calendar, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppointmentWithDetails } from "@shared/schema";

interface ReschedulePromptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: AppointmentWithDetails | null;
  onScheduleNext: () => void;
}

export default function ReschedulePrompt({ 
  open, 
  onOpenChange, 
  appointment, 
  onScheduleNext 
}: ReschedulePromptProps) {
  const [isScheduling, setIsScheduling] = useState(false);

  const handleScheduleNext = () => {
    setIsScheduling(true);
    onScheduleNext();
    onOpenChange(false);
  };

  const handleSkip = () => {
    onOpenChange(false);
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            Schedule Next Appointment
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <p className="font-medium text-green-800">Checkout Complete!</p>
            </div>
            <p className="text-sm text-green-700">
              {appointment.isWalkIn ? "Walk-in customer" : appointment.client?.name}'s appointment has been successfully checked out.
            </p>
          </div>

          <div className="text-center py-4">
            <Clock className="h-12 w-12 text-blue-500 mx-auto mb-3" />
            <h3 className="font-medium text-gray-900 mb-2">
              Would you like to schedule their next appointment?
            </h3>
            <p className="text-sm text-gray-600">
              Keep their grooming schedule on track by booking their next visit now.
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleSkip}
              className="flex-1"
            >
              <X className="h-4 w-4 mr-2" />
              Skip for Now
            </Button>
            
            <Button
              onClick={handleScheduleNext}
              disabled={isScheduling}
              className="flex-1"
            >
              <Calendar className="h-4 w-4 mr-2" />
              {isScheduling ? "Opening..." : "Schedule Next"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}