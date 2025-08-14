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
    const organizationName = 'Purrfectlea Pampered Pets';
    const currentTime = new Date().toLocaleDateString() + ' at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    
    const clientName = appointment.isWalkIn 
      ? appointment.walkInClientName || 'Walk-in Customer'
      : appointment.client?.name || 'Unknown Client';
    
    const phoneNumber = appointment.isWalkIn 
      ? appointment.walkInContactNumber || 'Not provided'
      : appointment.client?.phone || 'Not provided';
      
    const petName = appointment.isWalkIn 
      ? appointment.walkInPetName || 'Walk-in Pet'
      : appointment.pet?.name || 'Unknown Pet';
    
    const serviceType = appointment.type || 'grooming';
    const appointmentDate = formatDate(appointment.date);
    const appointmentTime = formatTime(appointment.time);
    
    const checkInTime = appointment.checkedInAt ? new Date(appointment.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '';
    
    return `
      <div class="header">
        <h1>${organizationName}</h1>
        <h2>Pet Check-In Sheet</h2>
        <p>Generated: ${currentTime}</p>
      </div>

      <div class="content">
        <div class="section">
          <h3>Client Information</h3>
          <div class="info-row">
            <span class="label">Name:</span>
            <span class="value">${clientName}</span>
          </div>
          <div class="info-row">
            <span class="label">Phone:</span>
            <span class="value">${phoneNumber}</span>
          </div>
        </div>

        <div class="section">
          <h3>Pet Information</h3>
          <div class="info-row">
            <span class="label">Name:</span>
            <span class="value">${petName}</span>
          </div>
          ${appointment.pet?.breed ? `
          <div class="info-row">
            <span class="label">Breed:</span>
            <span class="value">${appointment.pet.breed}</span>
          </div>
          ` : ''}
          ${appointment.pet?.weight ? `
          <div class="info-row">
            <span class="label">Weight:</span>
            <span class="value">${appointment.pet.weight}</span>
          </div>
          ` : ''}
          ${appointment.pet?.age ? `
          <div class="info-row">
            <span class="label">Age:</span>
            <span class="value">${appointment.pet.age} ${appointment.pet.ageUnit || 'years'}</span>
          </div>
          ` : ''}
          ${appointment.pet?.color ? `
          <div class="info-row">
            <span class="label">Color:</span>
            <span class="value">${appointment.pet.color}</span>
          </div>
          ` : ''}
          ${appointment.pet?.tags && Array.isArray(appointment.pet.tags) && appointment.pet.tags.length > 0 ? `
          <div class="info-row">
            <span class="label">Tags:</span>
            <div class="tags">
              ${appointment.pet.tags.map((tag: string) => `<span class="tag">${tag}</span>`).join('')}
            </div>
          </div>
          ` : ''}
        </div>

        <div class="service-details">
          <div>
            <strong>Service:</strong><br>
            ${serviceType.charAt(0).toUpperCase() + serviceType.slice(1)}
          </div>
          <div>
            <strong>Date:</strong><br>
            ${appointmentDate}
          </div>
          <div>
            <strong>Time:</strong><br>
            ${appointmentTime}
            ${checkInTime ? `<br><small>Checked In: ${checkInTime}</small>` : ''}
          </div>
        </div>

        ${appointmentNotes || appointment.notes ? `
        <div class="notes-section">
          <h3>Previous Service Notes</h3>
          <div class="notes">${appointmentNotes || appointment.notes}</div>
        </div>
        ` : ''}

        ${healthNotes || appointment.healthNotes ? `
        <div class="notes-section">
          <h3>Current Service Requirements</h3>
          <div class="notes">${healthNotes || appointment.healthNotes}</div>
        </div>
        ` : ''}

        ${appointment.pet?.specialNotes ? `
        <div class="notes-section">
          <h3>Pet Special Notes</h3>
          <div class="notes">${appointment.pet.specialNotes}</div>
        </div>
        ` : ''}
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
                    body {
                      font-family: Arial, sans-serif;
                      max-width: 100%;
                      margin: 0;
                      padding: 15px;
                      line-height: 1.2;
                      color: #333;
                      font-size: 11px;
                    }
                    .header {
                      text-align: center;
                      margin-bottom: 12px;
                      border-bottom: 1px solid #333;
                      padding-bottom: 6px;
                    }
                    .header h1 {
                      margin: 0 0 2px 0;
                      font-size: 16px;
                      font-weight: bold;
                    }
                    .header h2 {
                      margin: 0 0 2px 0;
                      font-size: 12px;
                      font-weight: normal;
                    }
                    .header p {
                      margin: 0;
                      font-size: 9px;
                      color: #666;
                    }
                    .content {
                      display: grid;
                      grid-template-columns: 1fr 1fr;
                      gap: 15px;
                      margin-bottom: 10px;
                    }
                    .section {
                      margin-bottom: 8px;
                    }
                    .section h3 {
                      margin: 0 0 4px 0;
                      font-size: 11px;
                      font-weight: bold;
                      text-decoration: underline;
                    }
                    .info-row {
                      display: flex;
                      justify-content: space-between;
                      margin-bottom: 2px;
                      font-size: 10px;
                    }
                    .label {
                      font-weight: bold;
                      min-width: 60px;
                    }
                    .value {
                      flex: 1;
                      text-align: right;
                    }
                    .tags {
                      display: flex;
                      flex-wrap: wrap;
                      gap: 2px;
                      margin-top: 1px;
                    }
                    .tag {
                      background-color: #e5e5e5;
                      color: #333;
                      padding: 1px 3px;
                      border-radius: 2px;
                      font-size: 8px;
                      font-weight: normal;
                    }
                    .notes-section {
                      grid-column: 1 / -1;
                      margin-top: 8px;
                    }
                    .notes {
                      border: 1px solid #ccc;
                      padding: 4px;
                      min-height: 20px;
                      background-color: #f8f8f8;
                      font-size: 9px;
                      line-height: 1.1;
                    }
                    .service-details {
                      grid-column: 1 / -1;
                      display: grid;
                      grid-template-columns: 1fr 1fr 1fr;
                      gap: 10px;
                      margin-top: 6px;
                      padding: 4px;
                      background-color: #f5f5f5;
                      border: 1px solid #ddd;
                    }
                    @media print {
                      @page {
                        margin: 0.3in;
                        size: letter;
                      }
                      body {
                        margin: 0;
                        padding: 8px;
                        font-size: 10px;
                        line-height: 1.1;
                      }
                      .header {
                        margin-bottom: 8px;
                        padding-bottom: 4px;
                      }
                      .header h1 {
                        font-size: 14px;
                        margin-bottom: 1px;
                      }
                      .header h2 {
                        font-size: 11px;
                        margin-bottom: 1px;
                      }
                      .header p {
                        font-size: 8px;
                      }
                      .content {
                        gap: 10px;
                        margin-bottom: 6px;
                      }
                      .section {
                        margin-bottom: 6px;
                      }
                      .section h3 {
                        font-size: 10px;
                        margin-bottom: 3px;
                      }
                      .info-row {
                        margin-bottom: 1px;
                        font-size: 9px;
                      }
                      .tag {
                        font-size: 7px;
                        padding: 0px 2px;
                      }
                      .notes {
                        padding: 3px;
                        font-size: 8px;
                        min-height: 15px;
                      }
                      .service-details {
                        margin-top: 4px;
                        padding: 3px;
                      }
                      .no-print { display: none; }
                    }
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