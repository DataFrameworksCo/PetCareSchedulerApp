import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppointmentWithDetails } from "@shared/schema";
import { formatTime } from "@/lib/utils";
import { Edit, UserPlus, Phone, MapPin, Clock, DollarSign, CreditCard, FileText, Calendar, LogOut } from "lucide-react";

interface AppointmentDetailsModalProps {
  appointment: AppointmentWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (appointment: AppointmentWithDetails) => void;
  onConvertToClient?: (appointment: AppointmentWithDetails) => void;
  onCheckout?: (appointment: AppointmentWithDetails) => void;
}

export default function AppointmentDetailsModal({
  appointment,
  open,
  onOpenChange,
  onEdit,
  onConvertToClient,
  onCheckout
}: AppointmentDetailsModalProps) {
  if (!appointment) return null;

  const handleEdit = () => {
    onEdit(appointment);
    onOpenChange(false);
  };

  const handleConvertToClient = () => {
    if (onConvertToClient) {
      onConvertToClient(appointment);
    }
  };

  const handleCheckout = () => {
    if (onCheckout) {
      onCheckout(appointment);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Calendar className="h-5 w-5" />
            Appointment Details
          </DialogTitle>
          <DialogDescription>
            View all appointment information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Section */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-4">
              <div className="text-2xl font-bold text-slate-900">
                {formatTime(appointment.time)}
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  style={{ backgroundColor: appointment.color || '#3b82f6' }}
                  className="text-white"
                >
                  {appointment.type}
                </Badge>
                <Badge 
                  variant="outline" 
                  className={`${
                    appointment.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                    appointment.status === 'checked-in' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    appointment.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                    'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  {appointment.status}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {appointment.status === "checked-in" && onCheckout && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCheckout}
                  className="flex items-center gap-2 text-green-700 border-green-200 hover:bg-green-50"
                >
                  <LogOut className="h-4 w-4" />
                  Check Out
                </Button>
              )}
              {appointment.isWalkIn && !appointment.client && onConvertToClient && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleConvertToClient}
                  className="flex items-center gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  Convert to Client
                </Button>
              )}
              <Button
                onClick={handleEdit}
                size="sm"
                className="flex items-center gap-2"
              >
                <Edit className="h-4 w-4" />
                Edit
              </Button>
            </div>
          </div>

          {/* Client Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Phone className="h-5 w-5" />
                Client Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-sm font-medium text-slate-600">Name</label>
                  <p className="text-lg font-semibold mt-1">
                    {appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Phone</label>
                  <p className="text-lg mt-1">
                    {appointment.isWalkIn ? 
                      appointment.walkInContactNumber || 'Not provided' : 
                      appointment.client?.phone || 'Not provided'
                    }
                  </p>
                </div>
              </div>
              
              {!appointment.isWalkIn && appointment.client && (
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-medium text-slate-600">Email</label>
                    <p className="text-lg mt-1">{appointment.client.email || 'Not provided'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-600">Address</label>
                    <p className="text-lg mt-1">{appointment.client.address || 'Not provided'}</p>
                  </div>
                </div>
              )}
              
              {!appointment.isWalkIn && appointment.client?.notes && (
                <div>
                  <label className="text-sm font-medium text-slate-600">Client Notes</label>
                  <p className="text-lg mt-1">{appointment.client.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pet Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pet Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-sm font-medium text-slate-600">Name</label>
                  <p className="text-lg font-semibold mt-1">
                    {appointment.isWalkIn ? 
                      appointment.walkInPetName || 'Not provided' : 
                      appointment.pet?.name || 'Not provided'
                    }
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Breed</label>
                  <p className="text-lg mt-1">
                    {appointment.isWalkIn ? 
                      appointment.walkInPetBreed || 'Not provided' : 
                      appointment.pet?.breed || 'Not provided'
                    }
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <label className="text-sm font-medium text-slate-600">Gender</label>
                  <p className="text-lg mt-1">
                    {appointment.isWalkIn ? 
                      (appointment.walkInPetGender ? 
                        appointment.walkInPetGender.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 
                        'Not provided'
                      ) : 
                      (appointment.pet?.gender ? 
                        appointment.pet.gender.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 
                        'Not provided'
                      )
                    }
                  </p>
                </div>
                {!appointment.isWalkIn && appointment.pet && (
                  <>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Age</label>
                      <p className="text-lg mt-1">{appointment.pet.age || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Weight</label>
                      <p className="text-lg mt-1">{appointment.pet.weight || 'Not provided'}</p>
                    </div>
                  </>
                )}
              </div>
              
              {!appointment.isWalkIn && appointment.pet?.specialNotes && (
                <div>
                  <label className="text-sm font-medium text-slate-600">Special Notes</label>
                  <p className="text-lg mt-1">{appointment.pet.specialNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Appointment Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Appointment Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <label className="text-sm font-medium text-slate-600">Date</label>
                  <p className="text-lg mt-1">{new Date(appointment.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Duration</label>
                  <p className="text-lg mt-1">{appointment.duration}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Location</label>
                  <p className="text-lg mt-1">{appointment.location?.name || 'Not specified'}</p>
                </div>
              </div>
              
              {appointment.notes && (
                <div>
                  <label className="text-sm font-medium text-slate-600">Appointment Notes</label>
                  <p className="text-lg mt-1">{appointment.notes}</p>
                </div>
              )}
              
              {appointment.serviceNotes && (
                <div>
                  <label className="text-sm font-medium text-slate-600">Service Notes</label>
                  <p className="text-lg mt-1">{appointment.serviceNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Payment Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <label className="text-sm font-medium text-slate-600">Price</label>
                  <p className="text-lg font-semibold mt-1">{appointment.price || 'Not set'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Payment Status</label>
                  <p className="text-lg mt-1 capitalize">{appointment.paymentStatus || 'Pending'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Payment Method</label>
                  <p className="text-lg mt-1">{appointment.paymentMethod || 'Not set'}</p>
                </div>
              </div>
              
              {appointment.totalAmount && (
                <div>
                  <label className="text-sm font-medium text-slate-600">Total Amount</label>
                  <p className="text-lg font-semibold mt-1">${appointment.totalAmount}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timestamps */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-sm font-medium text-slate-600">Created</label>
                  <p className="text-lg mt-1">{new Date(appointment.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Last Updated</label>
                  <p className="text-lg mt-1">{new Date(appointment.updatedAt).toLocaleString()}</p>
                </div>
              </div>
              
              {(appointment.checkedInAt || appointment.checkedOutAt) && (
                <div className="grid grid-cols-2 gap-6">
                  {appointment.checkedInAt && (
                    <div>
                      <label className="text-sm font-medium text-slate-600">Checked In</label>
                      <p className="text-lg mt-1">{new Date(appointment.checkedInAt).toLocaleString()}</p>
                    </div>
                  )}
                  {appointment.checkedOutAt && (
                    <div>
                      <label className="text-sm font-medium text-slate-600">Checked Out</label>
                      <p className="text-lg mt-1">{new Date(appointment.checkedOutAt).toLocaleString()}</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}