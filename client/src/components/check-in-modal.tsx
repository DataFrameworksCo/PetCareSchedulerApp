import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatTime } from "@/lib/utils";
import { AppointmentWithDetails } from "@shared/schema";

interface CheckInModalProps {
  appointment: AppointmentWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CheckInModal({ appointment, open, onOpenChange }: CheckInModalProps) {
  const [checkInNotes, setCheckInNotes] = useState("");
  const [healthNotes, setHealthNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const checkInMutation = useMutation({
    mutationFn: ({ id, notes, healthNotes, emergencyContact }: { 
      id: number; 
      notes?: string; 
      healthNotes?: string; 
      emergencyContact?: string;
    }) => 
      apiRequest("POST", `/api/appointments/${id}/check-in`, { 
        notes, 
        healthNotes, 
        emergencyContact 
      }),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Pet checked in successfully" });
      onOpenChange(false);
      setCheckInNotes("");
      setHealthNotes("");
      setEmergencyContact("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to check in", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!appointment) return;
    
    checkInMutation.mutate({
      id: appointment.id,
      notes: checkInNotes,
      healthNotes: healthNotes,
      emergencyContact: emergencyContact
    });
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Check In Pet</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 max-h-[calc(85vh-120px)] overflow-y-auto pr-1">
          {/* Appointment Details */}
          <div className="bg-slate-50 p-4 rounded-lg">
            <h4 className="font-medium text-slate-900 mb-2">
              {appointment.isWalkIn ? 
                appointment.walkInPetName || 'Walk-in Pet' : 
                appointment.pet?.name || 'Unknown Pet'
              }
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600">
                  Owner: {appointment.isWalkIn ? 
                    'Walk-in Customer' : 
                    appointment.client?.name || 'Unknown Client'
                  }
                </p>
                <p className="text-slate-600">Service: {appointment.type}</p>
              </div>
              <div>
                <p className="text-slate-600">Time: {formatTime(appointment.time)}</p>
                <p className="text-slate-600">Duration: {appointment.duration}</p>
              </div>
            </div>
          </div>

          {/* Service Confirmation */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h5 className="font-medium text-blue-900 mb-2">Service Confirmation</h5>
            <p className="text-sm text-blue-800">
              Please confirm the services to be performed: <strong>{appointment.type}</strong>
            </p>
            {appointment.notes && (
              <p className="text-sm text-blue-700 mt-2">
                Original Notes: {appointment.notes}
              </p>
            )}
          </div>

          {/* Previous Service Notes */}
          <div className="space-y-2">
            <Label htmlFor="check-in-notes">Previous Service Notes (Optional)</Label>
            <Textarea
              id="check-in-notes"
              placeholder="Any observations from previous visits or general notes..."
              value={checkInNotes}
              onChange={(e) => setCheckInNotes(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {/* Current Service Requirements */}
          <div className="space-y-2">
            <Label htmlFor="health-notes">Current Service Requirements</Label>
            <Textarea
              id="health-notes"
              placeholder="Health conditions, medications, behavioral notes, special requirements..."
              value={healthNotes}
              onChange={(e) => setHealthNotes(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {/* Emergency Contact */}
          <div className="space-y-2">
            <Label htmlFor="emergency-contact">Emergency Contact (Optional)</Label>
            <Input
              id="emergency-contact"
              placeholder="Emergency contact name and phone number"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
            />
          </div>
        </div>
        
        <DialogFooter className="flex justify-between">
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={checkInMutation.isPending}
            >
              {checkInMutation.isPending ? "Checking In..." : "Check In"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}