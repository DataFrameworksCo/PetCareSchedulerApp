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
import PrintCheckInSheet from "./print-checkin-sheet";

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
    onSuccess: async (response) => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Pet checked in successfully" });
      
      // Automatically print check-in sheet
      setTimeout(() => {
        const printContent = document.getElementById('print-checkin-content');
        if (printContent) {
          const newWindow = window.open('', '_blank');
          if (newWindow) {
            newWindow.document.write(`
              <html>
                <head>
                  <title>Check-In Sheet - ${appointment?.isWalkIn ? appointment.walkInPetName : appointment?.pet?.name}</title>
                  <style>
                    @media print {
                      @page { margin: 0.5in; }
                      body { font-family: Arial, sans-serif; font-size: 12px; line-height: 1.4; margin: 0; }
                      .no-print { display: none; }
                    }
                    body { font-family: Arial, sans-serif; font-size: 12px; line-height: 1.4; margin: 20px; }
                    .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
                    .section { margin-bottom: 15px; border: 1px solid #ddd; padding: 10px; }
                    .section-title { font-weight: bold; font-size: 14px; margin-bottom: 8px; color: #333; }
                    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                    .info-item { margin-bottom: 5px; }
                    .label { font-weight: bold; }
                    .tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
                    .tag { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; font-size: 10px; }
                    .notes-section { min-height: 60px; border: 1px solid #ccc; padding: 8px; margin-top: 5px; }
                    .signature-section { margin-top: 20px; border-top: 1px solid #000; padding-top: 10px; }
                    .signature-line { border-bottom: 1px solid #000; margin: 10px 0; height: 30px; }
                  </style>
                </head>
                <body>
                  ${printContent.innerHTML}
                </body>
              </html>
            `);
            newWindow.document.close();
            newWindow.print();
            newWindow.close();
          }
        }
      }, 500);
      
      onOpenChange(false);
      setCheckInNotes("");
      setHealthNotes("");
      setEmergencyContact("");
      
      // Ask if user wants to schedule another appointment
      setTimeout(() => {
        const shouldSchedule = window.confirm(
          `${appointment?.isWalkIn ? appointment.walkInPetName : appointment?.pet?.name} has been successfully checked in!\n\nWould you like to schedule another appointment for this client?`
        );
        
        if (shouldSchedule && appointment) {
          // Open appointment modal with pre-filled client data
          const event = new CustomEvent('schedule-appointment', {
            detail: {
              clientId: appointment.clientId,
              petId: appointment.petId
            }
          });
          window.dispatchEvent(event);
        }
      }, 1000);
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

          {/* Hidden Print Component */}
          <div className="hidden">
            <PrintCheckInSheet
              appointment={appointment}
              notes={checkInNotes}
              healthNotes={healthNotes}
              emergencyContact={emergencyContact}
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