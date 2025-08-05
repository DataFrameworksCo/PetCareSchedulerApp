import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatTime, formatDate } from "@/lib/utils";
import { CalendarDays, Clock, MapPin, User2, PawPrint, Phone, Mail, Trash2, Edit, LogIn, LogOut, Printer, UserPlus } from "lucide-react";
import { formatLocalDate } from "@/lib/date-utils";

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
            <span class="label">Emergency Contact:</span> ${appointment.emergencyContact || 'Not provided'}
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Previous Service Notes</div>
        <div class="notes-section">
          ${appointment.notes || 'No previous service notes provided'}
        </div>
      </div>

      <div class="section">
        <div class="section-title">Current Service Requirements</div>
        <div class="notes-section">
          ${appointment.healthNotes || 'No current service requirements noted'}
        </div>
      </div>

      <div class="section">
        <div class="section-title">Service Details</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Service Fee:</span> ${appointment.serviceFee ? '$' + appointment.serviceFee : '$____.__'}</div>
          <div class="info-item">
            <span class="label">Tax:</span> ${appointment.taxAmount ? '$' + appointment.taxAmount : '$____.__'}</div>
          <div class="info-item">
            <span class="label">Tip:</span> ${appointment.tipAmount ? '$' + appointment.tipAmount : '$____.__'}</div>
          <div class="info-item">
            <span class="label">Total:</span> ${appointment.totalAmount ? '$' + appointment.totalAmount : '$____.__'}</div>
        </div>
        <div class="info-item" style="margin-top: 10px;">
          <span class="label">Payment Method:</span> ${appointment.paymentMethod || '________________'}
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
            <div style="font-size: 10px;">Time: ${appointment.checkedOutAt ? new Date(appointment.checkedOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '____:____ AM/PM'}</div>
          </div>
        </div>
      </div>
    `;
  };

  const handlePrintCheckIn = () => {
    try {
      console.log('Print button clicked for appointment:', appointment);
      const printContent = generatePrintContent(appointment);
      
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
      } else {
        alert('Unable to open print window. Please check your browser\'s popup blocker settings.');
      }
    } catch (error) {
      console.error('Error opening print window:', error);
      alert('Error opening print window. Please try again.');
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