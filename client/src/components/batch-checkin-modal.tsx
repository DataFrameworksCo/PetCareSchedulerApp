import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatTime, formatDate } from "@/lib/utils";
import { AppointmentWithDetails } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface BatchCheckInModalProps {
  appointments: AppointmentWithDetails[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'checkin' | 'checkout';
}

interface AppointmentFormData {
  id: number;
  selected: boolean;
  notes?: string;
  healthNotes?: string;
  emergencyContact?: string;
  serviceNotes?: string;
  serviceFee?: string;
  taxAmount?: string;
  tipAmount?: string;
  otherFees?: string;
  totalAmount?: string;
  paymentMethod?: string;
  paymentStatus?: string;
}

export default function BatchCheckInModal({ appointments, open, onOpenChange, mode }: BatchCheckInModalProps) {
  const [appointmentData, setAppointmentData] = useState<Record<number, AppointmentFormData>>({});
  const [globalNotes, setGlobalNotes] = useState("");
  const [globalHealthNotes, setGlobalHealthNotes] = useState("");
  const [globalEmergencyContact, setGlobalEmergencyContact] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Initialize appointment data when modal opens
  React.useEffect(() => {
    if (open && appointments.length > 0) {
      const initialData: Record<number, AppointmentFormData> = {};
      appointments.forEach(apt => {
        initialData[apt.id] = {
          id: apt.id,
          selected: true,
          notes: "",
          healthNotes: "",
          emergencyContact: "",
          serviceNotes: "",
          serviceFee: "0.00",
          taxAmount: "0.00",
          tipAmount: "0.00",
          otherFees: "0.00",
          totalAmount: "0.00",
          paymentMethod: "cash",
          paymentStatus: "paid"
        };
      });
      setAppointmentData(initialData);
    }
  }, [open, appointments]);

  const batchMutation = useMutation({
    mutationFn: async (selectedAppointments: AppointmentFormData[]) => {
      const endpoint = mode === 'checkin' ? 'batch-check-in' : 'batch-check-out';
      
      return apiRequest("POST", `/api/appointments/${endpoint}`, {
        appointments: selectedAppointments.map(apt => ({
          id: apt.id,
          notes: apt.notes,
          healthNotes: apt.healthNotes,
          emergencyContact: apt.emergencyContact,
          serviceNotes: apt.serviceNotes,
          serviceFee: apt.serviceFee,
          taxAmount: apt.taxAmount,
          tipAmount: apt.tipAmount,
          otherFees: apt.otherFees,
          totalAmount: apt.totalAmount,
          paymentMethod: apt.paymentMethod,
          paymentStatus: apt.paymentStatus,
        }))
      });
    },
    onSuccess: (response, selectedAppointments) => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      const action = mode === 'checkin' ? 'checked in' : 'checked out';
      const selectedCount = Object.values(appointmentData).filter(apt => apt.selected).length;
      toast({ 
        title: "Success", 
        description: `${selectedCount} appointment${selectedCount > 1 ? 's' : ''} ${action} successfully` 
      });
      
      // Print check-in sheets for check-in mode
      if (mode === 'checkin') {
        const checkedInAppointments = appointments.filter(apt => 
          selectedAppointments.some(selectedApt => selectedApt.id === apt.id)
        );
        setTimeout(() => handlePrintBatchCheckIn(checkedInAppointments), 500);
      }
      
      onOpenChange(false);
      resetForm();
      
      // Ask if user wants to schedule another appointment for any of the clients
      if (appointments.length > 0) {
        setTimeout(() => {
          const action = mode === 'checkin' ? 'checked in' : 'checked out';
          const clientName = appointments[0]?.isWalkIn ? 'Walk-in Customer' : appointments[0]?.client?.name;
          const shouldSchedule = window.confirm(
            `Pets have been successfully ${action}!\n\nWould you like to schedule another appointment for ${clientName}?`
          );
          
          if (shouldSchedule) {
            // Open appointment modal with pre-filled client data - allows multi-pet selection
            const event = new CustomEvent('schedule-appointment', {
              detail: {
                clientId: appointments[0].clientId,
                allowMultiPet: true,
                suggestedPets: Array.from(new Set(appointments.map(apt => apt.petId).filter(Boolean)))
              }
            });
            window.dispatchEvent(event);
          }
        }, 1000);
      }
    },
    onError: () => {
      const action = mode === 'checkin' ? 'check in' : 'check out';
      toast({ 
        title: "Error", 
        description: `Failed to ${action} appointments`, 
        variant: "destructive" 
      });
    },
  });

  const resetForm = () => {
    setAppointmentData({});
    setGlobalNotes("");
    setGlobalHealthNotes("");
    setGlobalEmergencyContact("");
  };

  const updateAppointmentData = (id: number, field: keyof AppointmentFormData, value: any) => {
    setAppointmentData(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

  const handleSubmit = () => {
    const selectedAppointments = Object.values(appointmentData).filter(apt => apt.selected);
    if (selectedAppointments.length === 0) {
      toast({ 
        title: "Error", 
        description: "Please select at least one appointment", 
        variant: "destructive" 
      });
      return;
    }
    
    batchMutation.mutate(selectedAppointments);
  };

  const generatePrintContent = (appointment: AppointmentWithDetails, appointmentNotes?: string, healthNotes?: string, emergencyContact?: string) => {
    return `
      <div class="header">
        <h1>Purrfectlea Pampered Pets</h1>
        <h2>Pet Check-In Sheet</h2>
        <div style="font-size: 10px; margin-top: 5px;">
          Check-in Date: ${new Date().toLocaleDateString()} | Time: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
        </div>
      </div>

      <div class="section">
        <div class="section-title">Appointment Information</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Date:</span> ${formatDate(appointment.date)}
          </div>
          <div class="info-item">
            <span class="label">Time:</span> ${formatTime(appointment.time)}
          </div>
          <div class="info-item">
            <span class="label">Service:</span> ${appointment.type}
          </div>
          <div class="info-item">
            <span class="label">Duration:</span> ${appointment.duration || 'Not specified'}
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
            <span class="label">Emergency Contact:</span> ${emergencyContact || appointment.emergencyContact || 'Not provided'}
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Service Details</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Service Fee:</span> $${appointment.serviceFee || appointment.price || '0.00'}
          </div>
          <div class="info-item">
            <span class="label">Tax Amount:</span> $${appointment.taxAmount || '0.00'}
          </div>
          <div class="info-item">
            <span class="label">Total Amount:</span> $${appointment.totalAmount || appointment.price || '0.00'}
          </div>
          <div class="info-item">
            <span class="label">Payment Method:</span> ${appointment.paymentMethod || 'Not specified'}
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Previous Service Notes</div>
        <div class="notes-section">
          ${appointmentNotes || appointment.notes || 'No previous service notes provided'}
        </div>
      </div>

      <div class="section">
        <div class="section-title">Current Service Requirements</div>
        <div class="notes-section">
          ${healthNotes || appointment.healthNotes || 'No current service requirements noted'}
        </div>
      </div>
    `;
  };

  const handlePrintBatchCheckIn = (appointmentsToPrint: AppointmentWithDetails[]) => {
    try {
      appointmentsToPrint.forEach((appointment, index) => {
        const aptData = appointmentData[appointment.id];
        const printContent = generatePrintContent(
          appointment,
          aptData?.notes || globalNotes,
          aptData?.healthNotes || globalHealthNotes,
          aptData?.emergencyContact || globalEmergencyContact
        );
        
        setTimeout(() => {
          const newWindow = window.open('', '_blank', 'width=800,height=600');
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
                    .notes-section { min-height: 50px; border: 2px solid #333; padding: 10px; margin-top: 8px; background: white; }
                    .signature-section { margin-top: 25px; border-top: 3px solid #000; padding-top: 15px; background: #f9f9f9; padding: 15px; margin-left: -15px; margin-right: -15px; }
                    .signature-line { border-bottom: 2px solid #000; margin: 15px 0; height: 40px; }
                  </style>
                </head>
                <body>
                  ${printContent}
                  <div class="no-print" style="margin-top: 20px; text-align: center;">
                    <button onclick="window.print()" style="padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">Print</button>
                    <button onclick="window.close()" style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; margin-left: 10px;">Close</button>
                  </div>
                </body>
              </html>
            `);
            newWindow.document.close();
            
            // Auto-print after a short delay to ensure content is loaded
            setTimeout(() => {
              newWindow.print();
            }, 500);
          }
        }, index * 500); // Stagger window openings
      });
    } catch (error) {
      console.error('Error opening print windows:', error);
      toast({
        title: "Print Error",
        description: "Error opening print windows. Please try again.",
        variant: "destructive"
      });
    }
  };

  const clientName = appointments[0]?.isWalkIn ? 'Walk-in Customer' : appointments[0]?.client?.name || 'Unknown Client';
  const selectedCount = Object.values(appointmentData).filter(apt => apt.selected).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Batch {mode === 'checkin' ? 'Check In' : 'Check Out'} - {clientName}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 max-h-[calc(90vh-160px)] overflow-y-auto pr-1">
          {/* Global Settings for Check-in */}
          {mode === 'checkin' && (
            <Card>
              <CardContent className="pt-6">
                <h4 className="font-medium mb-4">Apply to All Selected Appointments</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="global-notes">Previous Service Notes</Label>
                    <Textarea
                      id="global-notes"
                      placeholder="Apply to all selected..."
                      value={globalNotes}
                      onChange={(e) => setGlobalNotes(e.target.value)}
                      className="h-20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="global-health-notes">Current Service Requirements</Label>
                    <Textarea
                      id="global-health-notes"
                      placeholder="Apply to all selected..."
                      value={globalHealthNotes}
                      onChange={(e) => setGlobalHealthNotes(e.target.value)}
                      className="h-20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="global-emergency">Emergency Contact</Label>
                    <Input
                      id="global-emergency"
                      placeholder="Apply to all selected..."
                      value={globalEmergencyContact}
                      onChange={(e) => setGlobalEmergencyContact(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Individual Appointments */}
          <div className="space-y-4">
            <h4 className="font-medium">
              Select Appointments ({selectedCount} of {appointments.length} selected)
            </h4>
            
            {appointments.map((appointment) => {
              const data = appointmentData[appointment.id];
              if (!data) return null;
              
              return (
                <Card key={appointment.id} className={`${data.selected ? 'ring-2 ring-blue-500' : ''}`}>
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-4">
                      <Checkbox
                        checked={data.selected}
                        onCheckedChange={(checked) => 
                          updateAppointmentData(appointment.id, 'selected', checked)
                        }
                        className="mt-1"
                      />
                      
                      <div className="flex-1 space-y-3">
                        {/* Appointment Header */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <h5 className="font-medium">
                              {appointment.isWalkIn ? 
                                appointment.walkInPetName || 'Walk-in Pet' : 
                                appointment.pet?.name || 'Unknown Pet'
                              }
                            </h5>
                            <Badge variant="outline">{appointment.type}</Badge>
                            <Badge 
                              style={{ backgroundColor: appointment.color || '#3b82f6' }}
                              className="text-white"
                            >
                              {formatTime(appointment.time)}
                            </Badge>
                          </div>
                        </div>

                        {/* Individual Fields */}
                        {data.selected && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                            {mode === 'checkin' ? (
                              <>
                                <div className="space-y-2">
                                  <Label>Individual Notes (Optional)</Label>
                                  <Textarea
                                    placeholder="Pet-specific notes..."
                                    value={data.notes || ""}
                                    onChange={(e) => updateAppointmentData(appointment.id, 'notes', e.target.value)}
                                    className="h-16"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Individual Health Notes (Optional)</Label>
                                  <Textarea
                                    placeholder="Pet-specific health requirements..."
                                    value={data.healthNotes || ""}
                                    onChange={(e) => updateAppointmentData(appointment.id, 'healthNotes', e.target.value)}
                                    className="h-16"
                                  />
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="space-y-2">
                                  <Label>Service Notes</Label>
                                  <Textarea
                                    placeholder="Service performed notes..."
                                    value={data.serviceNotes || ""}
                                    onChange={(e) => updateAppointmentData(appointment.id, 'serviceNotes', e.target.value)}
                                    className="h-16"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div className="space-y-2">
                                    <Label>Service Fee</Label>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={data.serviceFee || "0.00"}
                                      onChange={(e) => updateAppointmentData(appointment.id, 'serviceFee', e.target.value)}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Tax</Label>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={data.taxAmount || "0.00"}
                                      onChange={(e) => updateAppointmentData(appointment.id, 'taxAmount', e.target.value)}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Tip</Label>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={data.tipAmount || "0.00"}
                                      onChange={(e) => updateAppointmentData(appointment.id, 'tipAmount', e.target.value)}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Other Fees</Label>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={data.otherFees || "0.00"}
                                      onChange={(e) => updateAppointmentData(appointment.id, 'otherFees', e.target.value)}
                                    />
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
        
        <DialogFooter className="flex justify-between">
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={batchMutation.isPending || selectedCount === 0}
            >
              {batchMutation.isPending ? 
                `${mode === 'checkin' ? 'Checking In' : 'Checking Out'}...` : 
                `${mode === 'checkin' ? 'Check In' : 'Check Out'} ${selectedCount} Pet${selectedCount > 1 ? 's' : ''}`
              }
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}