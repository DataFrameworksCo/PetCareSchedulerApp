import { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, User, Phone, Calendar, MapPin, FileText, Eye, Edit, Trash2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AppointmentWithDetails } from "@shared/schema";
import { format } from 'date-fns';

interface DailyAppointmentsViewProps {
  appointments: AppointmentWithDetails[];
  selectedDate: string;
  onViewAppointment: (appointment: AppointmentWithDetails) => void;
  onEditAppointment: (appointment: AppointmentWithDetails) => void;
  onDeleteAppointment: (appointment: AppointmentWithDetails) => void;
  onCheckInAppointment: (appointment: AppointmentWithDetails) => void;
  onCheckOutAppointment: (appointment: AppointmentWithDetails) => void;
}

export default function DailyAppointmentsView({
  appointments,
  selectedDate,
  onViewAppointment,
  onEditAppointment,
  onDeleteAppointment,
  onCheckInAppointment,
  onCheckOutAppointment
}: DailyAppointmentsViewProps) {
  const [expandedAppointments, setExpandedAppointments] = useState<Set<number>>(new Set());

  const toggleAppointmentExpanded = (appointmentId: number) => {
    const newExpanded = new Set(expandedAppointments);
    if (newExpanded.has(appointmentId)) {
      newExpanded.delete(appointmentId);
    } else {
      newExpanded.add(appointmentId);
    }
    setExpandedAppointments(newExpanded);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'checked-in':
        return 'bg-green-100 text-green-800';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'late':
        return 'bg-orange-100 text-orange-800';
      case 'no-show':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'Scheduled';
      case 'checked-in':
        return 'Checked In';
      case 'in-progress':
        return 'In Progress';
      case 'completed':
        return 'Completed';
      case 'cancelled':
        return 'Cancelled';
      case 'late':
        return 'Late';
      case 'no-show':
        return 'No Show';
      default:
        return status;
    }
  };

  const sortedAppointments = [...appointments].sort((a, b) => {
    // Sort by time
    return a.time.localeCompare(b.time);
  });

  if (appointments.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {format(new Date(selectedDate), 'MMMM d, yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>No appointments scheduled for this date</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {format(new Date(selectedDate), 'MMMM d, yyyy')}
          <Badge variant="outline" className="ml-2">
            {appointments.length} appointment{appointments.length !== 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sortedAppointments.map((appointment) => {
          const isExpanded = expandedAppointments.has(appointment.id);
          const clientName = appointment.isWalkIn ? appointment.walkInClientName : appointment.client?.name;
          const petName = appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name;
          const contactNumber = appointment.isWalkIn ? appointment.walkInContactNumber : appointment.client?.phone;
          
          return (
            <Collapsible key={appointment.id}>
              <CollapsibleTrigger
                className="w-full"
                onClick={() => toggleAppointmentExpanded(appointment.id)}
              >
                <div className="flex items-center justify-between w-full p-4 bg-slate-50 hover:bg-slate-100 rounded-lg border transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span className="font-medium">{appointment.time}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-500" />
                      <span className="font-medium">{clientName}</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {petName} • {appointment.type}
                    </div>
                    <Badge className={getStatusColor(appointment.status)}>
                      {getStatusLabel(appointment.status)}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-2">
                    {appointment.color && (
                      <div 
                        className="w-4 h-4 rounded-full border"
                        style={{ backgroundColor: appointment.color }}
                      />
                    )}
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </div>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="mt-2 p-4 bg-white border rounded-lg space-y-4">
                  {/* Appointment Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">Client:</span>
                        <span>{clientName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Pet:</span>
                        <span>{petName}</span>
                      </div>
                      {appointment.isWalkIn && appointment.walkInPetBreed && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Breed:</span>
                          <span>{appointment.walkInPetBreed}</span>
                        </div>
                      )}
                      {contactNumber && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">Contact:</span>
                          <span>{contactNumber}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">Duration:</span>
                        <span>{appointment.duration}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">Location:</span>
                        <span>{appointment.location.name}</span>
                      </div>
                      {appointment.price && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Price:</span>
                          <span>${appointment.price}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Notes */}
                  {appointment.notes && (
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                      <div>
                        <span className="font-medium">Notes:</span>
                        <p className="text-sm text-gray-600 mt-1">{appointment.notes}</p>
                      </div>
                    </div>
                  )}
                  
                  {/* Action Buttons */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onViewAppointment(appointment)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEditAppointment(appointment)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onDeleteAppointment(appointment)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {appointment.status === 'scheduled' && (
                        <Button
                          size="sm"
                          onClick={() => onCheckInAppointment(appointment)}
                        >
                          Check In
                        </Button>
                      )}
                      {appointment.status === 'checked-in' && (
                        <Button
                          size="sm"
                          onClick={() => onCheckOutAppointment(appointment)}
                        >
                          Check Out
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
}