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
import { formatLocalDate } from "@/lib/date-utils";
import { AppointmentWithDetails } from "@shared/schema";
import PrintCheckInSheet from "./print-checkin-sheet";

interface CheckInModalProps {
  appointment: AppointmentWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const generatePrintContent = (appointment: AppointmentWithDetails, notes?: string, healthNotes?: string, emergencyContact?: string) => {
  const formatDateTime = (date: string, time: string) => {
    try {
      const dateObj = new Date(date + 'T' + time);
      return dateObj.toLocaleString();
    } catch {
      return `${date} ${time}`;
    }
  };

  return `
    <div class="header">
      <h1>Purrfectlea Pampered Pets</h1>
      <h2>Pet Check-In Sheet</h2>
      <div style="font-size: 10px; margin-top: 5px;">
        Check-in Date: ${new Date().toLocaleDateString()} | Time: ${new Date().toLocaleTimeString()}
      </div>
    </div>

    <div class="section">
      <div class="section-title">Appointment Information</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">Date:</span> ${formatLocalDate(appointment.date)}
        </div>
        <div class="info-item">
          <span class="label">Time:</span> ${formatTime(appointment.time)}
        </div>
        <div class="info-item">
          <span class="label">Service:</span> ${appointment.type}
        </div>
        <div class="info-item">
          <span class="label">Duration:</span> ${appointment.duration}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Pet Information</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">Pet Name:</span> ${appointment.isWalkIn ? appointment.walkInPetName || 'Walk-in Pet' : appointment.pet?.name || 'Unknown Pet'}
        </div>
        <div class="info-item">
          <span class="label">Breed:</span> ${appointment.isWalkIn ? appointment.walkInPetBreed || 'Unknown' : appointment.pet?.breed || 'Unknown'}
        </div>
        <div class="info-item">
          <span class="label">Weight:</span> ${appointment.pet?.weight || 'Not specified'}
        </div>
        <div class="info-item">
          <span class="label">Age:</span> ${appointment.pet?.age || 'Unknown'}
        </div>
      </div>
      ${appointment.pet?.specialNotes ? `
        <div class="info-item" style="margin-top: 8px;">
          <span class="label">Pet Special Notes:</span>
          <div class="notes-section">${appointment.pet.specialNotes}</div>
        </div>
      ` : ''}
    </div>

    <div class="section">
      <div class="section-title">Client Information</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">Owner:</span> ${appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
        </div>
        <div class="info-item">
          <span class="label">Phone:</span> ${appointment.client?.phone || 'Not provided'}
        </div>
        <div class="info-item">
          <span class="label">Email:</span> ${appointment.client?.email || 'Not provided'}
        </div>
        <div class="info-item">
          <span class="label">Emergency Contact:</span> ${emergencyContact || 'Not provided'}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Previous Service Notes</div>
      <div class="notes-section">
        ${notes || 'No previous service notes provided'}
      </div>
    </div>

    <div class="section">
      <div class="section-title">Current Service Requirements</div>
      <div class="notes-section">
        ${healthNotes || 'No current service requirements noted'}
      </div>
    </div>

    <div class="section">
      <div class="section-title">Service Details</div>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">Service Fee:</span> $____.__</div>
        <div class="info-item">
          <span class="label">Tax:</span> $____.__</div>
        <div class="info-item">
          <span class="label">Tip:</span> $____.__</div>
        <div class="info-item">
          <span class="label">Total:</span> $____.__</div>
      </div>
      <div class="info-item" style="margin-top: 10px;">
        <span class="label">Payment Method:</span> ________________
      </div>
    </div>

    <div class="signature-section">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        <div>
          <div class="label">Staff Signature:</div>
          <div class="signature-line"></div>
          <div style="font-size: 10px;">Print Name: _________________</div>
        </div>
        <div>
          <div class="label">Check-out Time:</div>
          <div class="signature-line"></div>
          <div style="font-size: 10px;">Time: ____:____ AM/PM</div>
        </div>
      </div>
    </div>
  `;
};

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
    }) => {
      console.log('Making check-in API request to:', `/api/appointments/${id}/check-in`);
      console.log('Request body:', { notes, healthNotes, emergencyContact });
      return apiRequest("POST", `/api/appointments/${id}/check-in`, { 
        notes, 
        healthNotes, 
        emergencyContact 
      });
    },
    onSuccess: async (response) => {
      // Get the updated appointment data from the response
      const updatedAppointment = await response.json();
      
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Pet checked in successfully" });
      
      // Automatically print check-in sheet using new window approach
      setTimeout(() => {
        const printContent = generatePrintContent(updatedAppointment, checkInNotes, healthNotes, emergencyContact);
        
        const newWindow = window.open('', '_blank');
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head>
                <title>Check-In Sheet - ${appointment?.isWalkIn ? appointment.walkInPetName : appointment?.pet?.name}</title>
                <style>
                  @media print {
                    @page { margin: 0.5in; }
                    body { font-family: Arial, sans-serif; font-size: 11px; line-height: 1.3; margin: 0; }
                    .no-print { display: none; }
                  }
                  body { font-family: Arial, sans-serif; font-size: 11px; line-height: 1.3; margin: 15px; }
                  .header { text-align: center; border-bottom: 3px solid #000; padding-bottom: 15px; margin-bottom: 20px; }
                  .section { margin-bottom: 12px; border: 2px solid #333; padding: 12px; background: #fafafa; }
                  .section-title { font-weight: bold; font-size: 13px; margin-bottom: 10px; color: #000; background: #e0e0e0; padding: 5px; margin: -12px -12px 10px -12px; }
                  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
                  .info-item { margin-bottom: 6px; }
                  .label { font-weight: bold; color: #333; }
                  .tags { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 5px; }
                  .tag { background: #e0e0e0; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; border: 1px solid #ccc; }
                  .notes-section { min-height: 50px; border: 2px solid #333; padding: 10px; margin-top: 8px; background: white; }
                  .signature-section { margin-top: 25px; border-top: 3px solid #000; padding-top: 15px; background: #f9f9f9; padding: 15px; margin-left: -15px; margin-right: -15px; }
                  .signature-line { border-bottom: 2px solid #000; margin: 15px 0; height: 40px; }
                  .service-details { margin-bottom: 15px; border: 2px solid #333; padding: 12px; background: #fafafa; }
                </style>
              </head>
              <body>
                ${printContent}
              </body>
            </html>
          `);
          newWindow.document.close();
          newWindow.print();
          newWindow.close();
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
    onError: (error) => {
      console.error('Check-in error:', error);
      toast({ title: "Error", description: "Failed to check in", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!appointment) return;
    
    console.log('Check-in button clicked. Appointment ID:', appointment.id);
    console.log('Check-in data:', {
      id: appointment.id,
      notes: checkInNotes,
      healthNotes: healthNotes,
      emergencyContact: emergencyContact
    });
    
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