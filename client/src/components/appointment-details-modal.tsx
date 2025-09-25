import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatTime, formatDate } from "@/lib/utils";
import { CalendarDays, Clock, MapPin, User2, PawPrint, Phone, Mail, Trash2, Edit, LogIn, LogOut, Printer, UserPlus, Square } from "lucide-react";
import { formatLocalDate } from "@/lib/date-utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AppointmentDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: any;
  onCheckIn: (appointment: any) => void;
  onCheckOut: (appointment: any) => void;
  onEdit: (appointment: any) => void;
  onDelete: (appointment: any) => void;
  onConvertToClient?: (appointment: any) => void;
}

export default function AppointmentDetailsModal({
  open,
  onOpenChange,
  appointment,
  onCheckIn,
  onCheckOut,
  onEdit,
  onDelete,
  onConvertToClient
}: AppointmentDetailsModalProps) {
  if (!appointment) return null;
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Detect if this is a recurring appointment
  const isRecurringAppointment = appointment.recurringScheduleId || 
    (appointment.notes && appointment.notes.includes('Recurring Schedule ID:'));
  
  // Extract recurring schedule ID
  const getRecurringScheduleId = () => {
    if (appointment.recurringScheduleId) {
      return appointment.recurringScheduleId;
    }
    if (appointment.notes && appointment.notes.includes('Recurring Schedule ID:')) {
      const match = appointment.notes.match(/Recurring Schedule ID: (\d+)/);
      return match ? parseInt(match[1]) : null;
    }
    return null;
  };

  const recurringScheduleId = getRecurringScheduleId();

  const stopRecurringMutation = useMutation({
    mutationFn: async (scheduleId: number) => {
      return apiRequest("PATCH", `/api/recurring-schedules/${scheduleId}`, { isActive: false });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"] });
      toast({
        title: "Recurring schedule stopped",
        description: "The recurring schedule has been stopped and future appointments have been removed.",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error stopping schedule",
        description: error.message || "Failed to stop the recurring schedule.",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'late': return 'bg-orange-100 text-orange-800';
      case 'checked_in': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-purple-100 text-purple-800';
      case 'checked_out': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'no_show': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getServiceColor = (service: string) => {
    switch (service) {
      case 'grooming': return 'bg-blue-500';
      case 'boarding': return 'bg-purple-500';
      case 'veterinary': return 'bg-green-500';
      case 'daycare': return 'bg-yellow-500';
      case 'checkup': return 'bg-indigo-500';
      default: return 'bg-gray-500';
    }
  };

  const canCheckIn = appointment.status === 'scheduled' || appointment.status === 'late';
  const canCheckOut = ['checked_in', 'in_progress', 'completed', 'checked-in'].includes(appointment.status);
  const canPrintCheckIn = ['checked_in', 'in_progress', 'completed', 'checked-in'].includes(appointment.status);

  const generatePrintContent = (appointment: any) => {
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

        ${appointment.notes ? `
        <div class="notes-section">
          <h3>Previous Service Notes</h3>
          <div class="notes">${appointment.notes}</div>
        </div>
        ` : ''}

        ${appointment.healthNotes ? `
        <div class="notes-section">
          <h3>Current Service Requirements</h3>
          <div class="notes">${appointment.healthNotes}</div>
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

  const handlePrintCheckIn = () => {
    try {
      console.log('Print button clicked for appointment:', appointment);
      
      // Generate PDF content using the same system as check-in sheets page
      const organizationName = 'Purrfectlea Pampered Pets';
      const currentTime = new Date().toLocaleDateString() + ' at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      
      const clientName = appointment?.isWalkIn 
        ? appointment.walkInClientName || 'Walk-in Customer'
        : appointment?.client?.name || 'Unknown Client';
      
      const phoneNumber = appointment?.isWalkIn 
        ? appointment.walkInContactNumber || 'Not provided'
        : appointment?.client?.phone || 'Not provided';
        
      const petName = appointment?.isWalkIn 
        ? appointment.walkInPetName || 'Walk-in Pet'
        : appointment?.pet?.name || 'Unknown Pet';
      
      const serviceType = appointment?.type || 'service';
      const appointmentDate = format(new Date(appointment?.date || new Date()), 'MMM dd, yyyy');
      const appointmentTime = appointment?.time;
      
      const checkInTime = appointment?.checkedInAt ? new Date(appointment.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '';

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Check-In Sheet - ${petName}</title>
            <style>
              @page {
                margin: 0.5in;
                size: letter;
              }
              body {
                font-family: 'Segoe UI', Arial, sans-serif;
                font-size: 12px;
                line-height: 1.4;
                color: #333;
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
            </body>
          </html>
      `;

      // Create a blob and download as PDF
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `check-in-sheet-${appointment?.isWalkIn ? appointment.walkInPetName : appointment?.pet?.name}-${new Date().toISOString().split('T')[0]}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      console.log('Check-in sheet downloaded successfully');
    } catch (error) {
      console.error('Error downloading check-in sheet:', error);
      alert('Error downloading check-in sheet. Please try again.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div 
              className={`w-3 h-3 rounded-full ${getServiceColor(appointment.type)}`}
            />
            Appointment Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status and Service */}
          <div className="flex items-center justify-between">
            <Badge className={getStatusColor(appointment.status)}>
              {appointment.status.replace('_', ' ').toUpperCase()}
            </Badge>
            <Badge variant="outline" className="text-sm">
              {appointment.type}
            </Badge>
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Date</p>
                <p className="text-sm text-muted-foreground">{formatDate(appointment.date)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Time</p>
                <p className="text-sm text-muted-foreground">
                  {formatTime(appointment.time)} {appointment.endTime && `- ${formatTime(appointment.endTime)}`}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Client Information */}
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <User2 className="h-4 w-4" />
              Client Information
            </h3>
            <div className="pl-6 space-y-2">
              <p><strong>Name:</strong> {
                appointment.isWalkIn || appointment.walkInClientName 
                  ? (appointment.walkInClientName || 'Walk-in Customer')
                  : (appointment.client?.name || 'Unknown Client')
              }</p>
              {(appointment.client?.phone || appointment.walkInContactNumber) && (
                <p className="flex items-center gap-2">
                  <Phone className="h-3 w-3" />
                  {appointment.client?.phone || appointment.walkInContactNumber}
                </p>
              )}
              {appointment.client?.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-3 w-3" />
                  {appointment.client.email}
                </p>
              )}
            </div>
          </div>

          {/* Pet Information */}
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <PawPrint className="h-4 w-4" />
              Pet Information
            </h3>
            <div className="pl-6 space-y-2">
              <p><strong>Name:</strong> {
                appointment.isWalkIn || appointment.walkInPetName
                  ? (appointment.walkInPetName || 'Walk-in Pet')
                  : (appointment.pet?.name || 'Unknown Pet')
              }</p>
              <p><strong>Breed:</strong> {
                appointment.isWalkIn || appointment.walkInPetBreed
                  ? (appointment.walkInPetBreed || 'Unknown')
                  : (appointment.pet?.breed || 'Unknown')
              }</p>
              {appointment.walkInPetGender && (
                <p><strong>Gender:</strong> {appointment.walkInPetGender.replace('_', ' ')}</p>
              )}
              {appointment.pet?.gender && !appointment.isWalkIn && (
                <p><strong>Gender:</strong> {appointment.pet.gender.replace('_', ' ')}</p>
              )}
              {appointment.pet?.weight && <p><strong>Weight:</strong> {appointment.pet.weight} lbs</p>}
              {appointment.pet?.age && (
                <p><strong>Age:</strong> {appointment.pet.age} {appointment.pet.ageUnit || 'years'}</p>
              )}
              {appointment.pet?.specialNotes && (
                <div>
                  <p><strong>Special Notes:</strong></p>
                  <p className="text-sm text-muted-foreground bg-gray-50 p-2 rounded">
                    {appointment.pet.specialNotes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Location */}
          {appointment.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Location</p>
                <p className="text-sm text-muted-foreground">{appointment.location.name}</p>
              </div>
            </div>
          )}

          {/* Appointment Notes */}
          {appointment.notes && (
            <div>
              <h3 className="font-semibold mb-2">Appointment Notes</h3>
              <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                {appointment.notes}
              </p>
            </div>
          )}

          {/* Health Notes */}
          {appointment.healthNotes && (
            <div>
              <h3 className="font-semibold mb-2">Health Notes</h3>
              <p className="text-sm text-muted-foreground bg-blue-50 p-3 rounded">
                {appointment.healthNotes}
              </p>
            </div>
          )}

          <Separator />

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {canCheckIn && (
              <Button 
                onClick={() => {
                  onCheckIn(appointment);
                  onOpenChange(false);
                }}
                className="flex items-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                Check In
              </Button>
            )}
            
            {canCheckOut && (
              <Button 
                onClick={() => {
                  onCheckOut(appointment);
                  onOpenChange(false);
                }}
                variant="outline"
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Check Out
              </Button>
            )}

            {canPrintCheckIn && (
              <Button 
                onClick={handlePrintCheckIn}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                Print Check-in Sheet  
              </Button>
            )}

            {/* Convert to Client button - only show for walk-in appointments */}
            {(appointment.isWalkIn || appointment.walkInClientName) && onConvertToClient && (
              <Button 
                onClick={() => {
                  onConvertToClient(appointment);
                  onOpenChange(false);
                }}
                variant="outline"
                className="flex items-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Convert to Client
              </Button>
            )}

            {/* Stop Recurring Schedule button - only show for recurring appointments */}
            {isRecurringAppointment && recurringScheduleId && (
              <Button 
                onClick={() => {
                  if (window.confirm("Are you sure you want to stop this recurring schedule? This will remove all future appointments for this schedule.")) {
                    stopRecurringMutation.mutate(recurringScheduleId);
                  }
                }}
                variant="outline"
                disabled={stopRecurringMutation.isPending}
                className="flex items-center gap-2 text-orange-600 border-orange-200 hover:bg-orange-50"
              >
                <Square className="h-4 w-4" />
                {stopRecurringMutation.isPending ? 'Stopping...' : 'Stop Recurring Schedule'}
              </Button>
            )}

            <Button 
              onClick={() => {
                onEdit(appointment);
                onOpenChange(false);
              }}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit
            </Button>

            <Button 
              onClick={() => {
                onDelete(appointment);
                onOpenChange(false);
              }}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}