import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatTime } from "@/lib/utils";
import { formatLocalDate } from "@/lib/date-utils";
import { AppointmentWithDetails } from "@shared/schema";
import { History, FileText, AlertTriangle, Calendar, Clock } from "lucide-react";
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

const generateComprehensivePrintContent = (appointment: AppointmentWithDetails, notes?: string, healthNotes?: string, emergencyContact?: string, petHistory: AppointmentWithDetails[] = []) => {
  const formatDate = (date: string) => {
    try {
      return new Date(date).toLocaleDateString();
    } catch {
      return date;
    }
  };

  const formatTime = (time: string) => {
    try {
      const [hours, minutes] = time.split(':');
      const hour24 = parseInt(hours, 10);
      const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
      const ampm = hour24 >= 12 ? 'PM' : 'AM';
      return `${hour12}:${minutes} ${ampm}`;
    } catch {
      return time;
    }
  };

  return `
    <div class="single-page">
      <div class="header">
        <h1>Purrfectlea Pampered Pets</h1>
        <h2>Check-In Sheet</h2>
        <div style="font-size: 7px; margin-top: 2px;">
          ${new Date().toLocaleDateString()} | ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
        </div>
      </div>

      <div class="section compact">
        <div class="section-title">Appointment & Pet Information</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Pet:</span> ${appointment.isWalkIn ? appointment.walkInPetName || 'Walk-in Pet' : appointment.pet?.name || 'Unknown Pet'}
          </div>
          <div class="info-item">
            <span class="label">Owner:</span> ${appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
          </div>
          <div class="info-item">
            <span class="label">Phone:</span> ${appointment.client?.phone || 'Not provided'}
          </div>
          <div class="info-item">
            <span class="label">Service:</span> ${appointment.type}
          </div>
          <div class="info-item">
            <span class="label">Date:</span> ${formatDate(appointment.date)}
          </div>
          <div class="info-item">
            <span class="label">Time:</span> ${formatTime(appointment.time)} (${appointment.duration || '60min'})
          </div>
          <div class="info-item">
            <span class="label">Breed:</span> ${appointment.isWalkIn ? appointment.walkInPetBreed || 'Unknown' : appointment.pet?.breed || 'Unknown'}
          </div>
          <div class="info-item">
            <span class="label">Weight:</span> ${appointment.pet?.weight || 'Not specified'}
          </div>
          <div class="info-item">
            <span class="label">Age:</span> ${appointment.pet?.age ? `${appointment.pet.age} ${appointment.pet.ageUnit || 'years'}` : 'Unknown'}
          </div>
        </div>
        ${appointment.pet?.specialNotes ? `
          <div class="info-item" style="margin-top: 4px;">
            <span class="label">⚠️ ALERTS:</span>
            <div class="notes-section" style="background: #fff3cd; border-color: #ffeaa7; font-weight: bold;">${appointment.pet.specialNotes}</div>
          </div>
        ` : ''}
      </div>

      ${petHistory.length > 0 ? `
        <div class="section compact history-section">
          <div class="section-title">Recent Service History</div>
          ${petHistory.slice(0, 2).map((historyItem: AppointmentWithDetails) => `
            <div class="history-item">
              <strong>${formatDate(historyItem.date)} - ${historyItem.type}:</strong>
              ${historyItem.notes ? ` ${historyItem.notes.substring(0, 80)}${historyItem.notes.length > 80 ? '...' : ''}` : ''}
              ${historyItem.healthNotes ? ` | Health: ${historyItem.healthNotes.substring(0, 60)}${historyItem.healthNotes.length > 60 ? '...' : ''}` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="section compact">
        <div class="section-title">Current Visit Notes</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">General Notes:</span>
            <div class="notes-section">${notes || 'None'}</div>
          </div>
          <div class="info-item">
            <span class="label">Service Requirements:</span>
            <div class="notes-section">${healthNotes || 'Standard service'}</div>
          </div>
          <div class="info-item">
            <span class="label">Emergency Contact:</span>
            <div class="notes-section">${emergencyContact || appointment.emergencyContact || 'Same as owner'}</div>
          </div>
        </div>
      </div>

      <div class="section compact">
        <div class="section-title">Service & Payment</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Service Fee:</span> $_____
          </div>
          <div class="info-item">
            <span class="label">Tax:</span> $_____
          </div>
          <div class="info-item">
            <span class="label">Tip:</span> $_____
          </div>
          <div class="info-item">
            <span class="label">Total:</span> $_____
          </div>
          <div class="info-item">
            <span class="label">Payment:</span> ___________
          </div>
          <div class="info-item">
            <span class="label">Start Time:</span> ______
          </div>
        </div>
      </div>

      <div class="signature-section">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <div class="label">Staff Signature:</div>
            <div class="signature-line"></div>
            <div style="font-size: 6px;">Print Name: _________________</div>
          </div>
          <div>
            <div class="label">Complete Time:</div>
            <div class="signature-line"></div>
            <div style="font-size: 6px;">Time: ____:____ AM/PM</div>
          </div>
        </div>
        <div style="margin-top: 6px; font-size: 6px; text-align: center; color: #666;">
          Thank you for choosing Purrfectlea Pampered Pets!
        </div>
      </div>
    </div>
  `;
};

export default function CheckInModal({ appointment, open, onOpenChange }: CheckInModalProps) {
  const [checkInNotes, setCheckInNotes] = useState("");
  const [healthNotes, setHealthNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [showHistory, setShowHistory] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch pet appointment history
  const { data: petHistory = [], isLoading: historyLoading } = useQuery<AppointmentWithDetails[]>({
    queryKey: [`/api/pets/${appointment?.petId}/history`],
    enabled: !!appointment?.petId && !appointment?.isWalkIn && open
  });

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
      
      // Automatically print check-in sheet with historical notes
      setTimeout(() => {
        const printContent = generateComprehensivePrintContent(updatedAppointment, checkInNotes, healthNotes, emergencyContact, petHistory);
        
        const newWindow = window.open('', '_blank');
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head>
                <title>Check-In Sheet - ${appointment?.isWalkIn ? appointment.walkInPetName : appointment?.pet?.name}</title>
                <style>
                  @media print {
                    @page { margin: 0.3in; size: letter; }
                    body { font-family: Arial, sans-serif; font-size: 8px; line-height: 1.1; margin: 0; }
                    .no-print { display: none; }
                    .page-break { page-break-before: always; }
                    .single-page { max-height: 100vh; overflow: hidden; }
                  }
                  body { font-family: Arial, sans-serif; font-size: 8px; line-height: 1.1; margin: 8px; }
                  .header { text-align: center; border-bottom: 1px solid #000; padding-bottom: 6px; margin-bottom: 8px; }
                  .header h1 { margin: 0; font-size: 14px; font-weight: bold; }
                  .header h2 { margin: 2px 0 0 0; font-size: 10px; }
                  .section { margin-bottom: 6px; border: 1px solid #333; padding: 4px; background: #fafafa; }
                  .section-title { font-weight: bold; font-size: 9px; margin-bottom: 4px; color: #000; background: #e0e0e0; padding: 2px; margin: -4px -4px 4px -4px; }
                  .info-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
                  .info-item { margin-bottom: 2px; }
                  .label { font-weight: bold; color: #333; }
                  .notes-section { min-height: 20px; border: 1px solid #333; padding: 4px; margin-top: 3px; background: white; }
                  .history-item { border-left: 2px solid #007acc; padding-left: 4px; margin-bottom: 4px; font-size: 7px; }
                  .signature-section { margin-top: 8px; border-top: 1px solid #000; padding-top: 6px; background: #f9f9f9; padding: 6px; margin-left: -8px; margin-right: -8px; }
                  .signature-line { border-bottom: 1px solid #000; margin: 6px 0; height: 20px; }
                  .compact { margin-bottom: 3px; }
                  .history-section { max-height: 60px; overflow: hidden; }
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
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Check In: {appointment.isWalkIn ? 
              appointment.walkInPetName || 'Walk-in Pet' : 
              appointment.pet?.name || 'Unknown Pet'
            }
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0 overflow-hidden">
          {/* Left Column - Historical Notes */}
          {!appointment.isWalkIn && (
            <div className="lg:col-span-1 space-y-4 overflow-hidden flex flex-col">
              <Card className="flex-1 overflow-hidden flex flex-col">
                <CardHeader className="pb-3 flex-shrink-0">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Service History
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden">
                  <ScrollArea className="h-full">
                    {historyLoading ? (
                      <div className="text-center text-muted-foreground py-4">Loading history...</div>
                    ) : petHistory.length > 0 ? (
                      <div className="space-y-3">
                        {petHistory.map((historyAppointment: AppointmentWithDetails) => (
                          <div key={historyAppointment.id} className="border-l-2 border-blue-200 pl-3 py-2">
                            <div className="flex items-center gap-2 mb-1">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm font-medium">
                                {formatLocalDate(historyAppointment.date)}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {historyAppointment.type}
                              </Badge>
                            </div>
                            {historyAppointment.notes && (
                              <p className="text-sm text-muted-foreground mb-1">
                                <strong>Notes:</strong> {historyAppointment.notes}
                              </p>
                            )}
                            {historyAppointment.serviceNotes && (
                              <p className="text-sm text-muted-foreground mb-1">
                                <strong>Service:</strong> {historyAppointment.serviceNotes}
                              </p>
                            )}
                            {historyAppointment.healthNotes && (
                              <p className="text-sm text-muted-foreground">
                                <strong>Health:</strong> {historyAppointment.healthNotes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-muted-foreground py-8">
                        <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No previous service history</p>
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
              
              {/* Pet Special Notes */}
              {appointment.pet?.specialNotes && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-orange-500" />
                      Pet Special Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-sm bg-orange-50 p-3 rounded border-l-4 border-orange-300">
                      {appointment.pet.specialNotes}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Right Column - Check-in Form */}
          <div className={`space-y-4 overflow-y-auto pr-2 ${appointment.isWalkIn ? 'lg:col-span-3' : 'lg:col-span-2'} min-h-0`}>
            {/* Appointment Summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Appointment Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="space-y-1">
                    <p><strong>Owner:</strong> {appointment.isWalkIn ? 
                      'Walk-in Customer' : 
                      appointment.client?.name || 'Unknown Client'
                    }</p>
                    <p><strong>Pet:</strong> {appointment.isWalkIn ? 
                      appointment.walkInPetName || 'Walk-in Pet' : 
                      appointment.pet?.name || 'Unknown Pet'
                    }</p>
                    <p><strong>Breed:</strong> {appointment.isWalkIn ? 
                      appointment.walkInPetBreed || 'Unknown' : 
                      appointment.pet?.breed || 'Unknown'
                    }</p>
                  </div>
                  <div className="space-y-1">
                    <p><strong>Service:</strong> {appointment.type}</p>
                    <p><strong>Date:</strong> {formatLocalDate(appointment.date)}</p>
                    <p><strong>Time:</strong> {formatTime(appointment.time)} ({appointment.duration})</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Check-in Notes */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Service Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="check-in-notes">
                    General Notes 
                    <span className="text-muted-foreground text-sm">(will be saved for future reference)</span>
                  </Label>
                  <Textarea
                    id="check-in-notes"
                    placeholder="Any observations, previous visit notes, or general information about this pet..."
                    value={checkInNotes}
                    onChange={(e) => setCheckInNotes(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="health-notes">
                    Current Service Requirements
                    <span className="text-muted-foreground text-sm">(health conditions, special instructions)</span>
                  </Label>
                  <Textarea
                    id="health-notes"
                    placeholder="Health conditions, medications, behavioral notes, special grooming requirements, allergies..."
                    value={healthNotes}
                    onChange={(e) => setHealthNotes(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emergency-contact">Emergency Contact</Label>
                  <Input
                    id="emergency-contact"
                    placeholder="Alternative contact name and phone number"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Service Confirmation */}
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-100 rounded-full">
                    <Clock className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-blue-900 mb-1">Ready for Check-in</h4>
                    <p className="text-sm text-blue-800">
                      Checking in {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name} for <strong>{appointment.type}</strong> service.
                      {appointment.notes && (
                        <>
                          <br />
                          <span className="font-medium">Original booking notes:</span> {appointment.notes}
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        
        <DialogFooter className="flex-shrink-0 flex justify-between pt-6 border-t mt-4">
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