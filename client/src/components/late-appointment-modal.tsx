import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, AlertTriangle, UserX } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AppointmentWithDetails } from "@shared/schema";

interface LateAppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: AppointmentWithDetails | null;
  notificationType: 'late' | 'no-show';
  onAcknowledged?: (appointmentId: number) => void;
}

export default function LateAppointmentModal({ 
  open, 
  onOpenChange, 
  appointment, 
  notificationType,
  onAcknowledged 
}: LateAppointmentModalProps) {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const acknowledgeLateMutation = useMutation({
    mutationFn: async ({ id, type }: { id: number; type: 'late' | 'no-show' }) => {
      const response = await apiRequest("POST", `/api/appointments/${id}/acknowledge-late`, { type });
      return response.json();
    },
    onSuccess: async (data, variables) => {
      // Notify parent component immediately
      if (onAcknowledged) {
        onAcknowledged(variables.id);
      }
      
      // Close modal immediately to prevent re-triggering
      onOpenChange(false);
      
      // Force refresh appointments data
      await queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      await queryClient.refetchQueries({ queryKey: ["/api/appointments"] });
      
      toast({
        title: "Acknowledged",
        description: `Appointment marked as ${notificationType === 'late' ? 'late' : 'no-show'} successfully`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAcknowledge = async () => {
    if (!appointment) return;
    
    setIsProcessing(true);
    await acknowledgeLateMutation.mutateAsync({ 
      id: appointment.id, 
      type: notificationType 
    });
    setIsProcessing(false);
  };

  if (!appointment) return null;

  const isLate = notificationType === 'late';
  const icon = isLate ? <Clock className="h-6 w-6 text-orange-500" /> : <UserX className="h-6 w-6 text-red-500" />;
  const title = isLate ? "Late Appointment Alert" : "No Show Appointment Alert";
  const badgeColor = isLate ? "bg-orange-100 text-orange-700" : "bg-red-100 text-red-700";
  const badgeText = isLate ? "LATE" : "NO SHOW";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {icon}
            {title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Alert Banner */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            <div>
              <p className="text-sm font-medium text-yellow-800">
                {isLate ? "This appointment is running late" : "This appointment appears to be a no-show"}
              </p>
              <p className="text-xs text-yellow-700">
                Please acknowledge this notification to continue
              </p>
            </div>
          </div>

          {/* Appointment Details */}
          <div className="bg-slate-50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-slate-900">Appointment Details</h4>
              <Badge className={badgeColor}>{badgeText}</Badge>
            </div>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Client:</span> {appointment.isWalkIn ? "Walk-in Customer" : appointment.client?.name}</p>
              <p><span className="font-medium">Pet:</span> {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}</p>
              <p><span className="font-medium">Service:</span> {appointment.type}</p>
              <p><span className="font-medium">Scheduled Time:</span> {appointment.date} at {appointment.time}</p>
              <p><span className="font-medium">Duration:</span> {appointment.duration}</p>
              {appointment.notes && (
                <p><span className="font-medium">Notes:</span> {appointment.notes}</p>
              )}
            </div>
          </div>

          {/* Action Message */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              {isLate 
                ? "By clicking 'Acknowledge Late', this appointment will be marked as late and you can continue processing it."
                : "By clicking 'Mark as No Show', this appointment will be marked as a no-show and moved to completed status."
              }
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={handleAcknowledge}>
              OK
            </Button>
            <Button 
              onClick={handleAcknowledge}
              disabled={isProcessing || acknowledgeLateMutation.isPending}
              variant={isLate ? "default" : "destructive"}
            >
              {isProcessing || acknowledgeLateMutation.isPending 
                ? "Processing..." 
                : isLate 
                  ? "Acknowledge Late" 
                  : "Mark as No Show"
              }
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}