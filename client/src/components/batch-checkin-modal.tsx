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
import { formatTime } from "@/lib/utils";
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      const action = mode === 'checkin' ? 'checked in' : 'checked out';
      const selectedCount = Object.values(appointmentData).filter(apt => apt.selected).length;
      toast({ 
        title: "Success", 
        description: `${selectedCount} appointment${selectedCount > 1 ? 's' : ''} ${action} successfully` 
      });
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
            // Open appointment modal with pre-filled client data
            const event = new CustomEvent('schedule-appointment', {
              detail: {
                clientId: appointments[0].clientId,
                petId: appointments[0].petId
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