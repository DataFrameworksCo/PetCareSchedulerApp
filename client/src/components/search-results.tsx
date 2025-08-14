import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AppointmentWithDetails } from "@shared/schema";
import { formatTime } from "@/lib/utils";
import { formatLocalDate } from "@/lib/date-utils";
import { CalendarDays, User2, PawPrint, Phone } from "lucide-react";

interface SearchResultsProps {
  searchTerm: string;
  appointments: AppointmentWithDetails[];
  onAppointmentSelect: (appointment: AppointmentWithDetails) => void;
}

export default function SearchResults({ searchTerm, appointments, onAppointmentSelect }: SearchResultsProps) {
  // Get today's date for comparison
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Filter appointments based on search term
  const filteredAppointments = appointments.filter(appointment => {
    const term = searchTerm.toLowerCase();
    
    // Search in client name
    const clientName = appointment.isWalkIn ? 
      (appointment.walkInClientName || 'walk-in customer') : 
      (appointment.client?.name || '');
    
    // Search in pet name
    const petName = appointment.isWalkIn ? 
      (appointment.walkInPetName || '') : 
      (appointment.pet?.name || '');
    
    // Search in phone numbers
    const clientPhone = appointment.isWalkIn ? 
      (appointment.walkInContactNumber || '') : 
      (appointment.client?.phone || '');
    
    // Search in notes
    const notes = appointment.notes || '';
    const serviceNotes = appointment.serviceNotes || '';
    
    // Search in pet breed
    const petBreed = appointment.isWalkIn ? 
      (appointment.walkInPetBreed || '') : 
      (appointment.pet?.breed || '');

    return (
      clientName.toLowerCase().includes(term) ||
      petName.toLowerCase().includes(term) ||
      clientPhone.toLowerCase().includes(term) ||
      notes.toLowerCase().includes(term) ||
      serviceNotes.toLowerCase().includes(term) ||
      petBreed.toLowerCase().includes(term) ||
      appointment.type.toLowerCase().includes(term) ||
      appointment.status.toLowerCase().includes(term)
    );
  });

  // Group appointments by client and organize by upcoming/recent
  const clientGroups = new Map<string, {
    clientName: string;
    clientId?: number;
    upcomingAppointments: AppointmentWithDetails[];
    recentAppointments: AppointmentWithDetails[];
  }>();

  filteredAppointments.forEach(appointment => {
    const clientName = appointment.isWalkIn ? 
      (appointment.walkInClientName || 'Walk-in Customer') : 
      (appointment.client?.name || 'Unknown Client');
    const clientId = appointment.clientId;
    const appointmentDate = new Date(appointment.date);
    appointmentDate.setHours(0, 0, 0, 0);

    const key = `${clientId || 'walkin'}_${clientName}`;
    
    if (!clientGroups.has(key)) {
      clientGroups.set(key, {
        clientName,
        clientId: clientId || undefined,
        upcomingAppointments: [],
        recentAppointments: []
      });
    }

    const group = clientGroups.get(key)!;
    
    if (appointmentDate >= today) {
      group.upcomingAppointments.push(appointment);
    } else {
      group.recentAppointments.push(appointment);
    }
  });

  // Sort appointments within each group
  clientGroups.forEach(group => {
    // Sort upcoming appointments by date (earliest first)
    group.upcomingAppointments.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      return dateCompare !== 0 ? dateCompare : a.time.localeCompare(b.time);
    });
    
    // Sort recent appointments by date (most recent first)
    group.recentAppointments.sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      return dateCompare !== 0 ? dateCompare : b.time.localeCompare(a.time);
    });
  });

  if (filteredAppointments.length === 0) {
    return (
      <div className="text-center py-4 text-slate-500">
        No appointments found matching "{searchTerm}"
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-600 font-medium">
        Found {filteredAppointments.length} appointment(s) for {clientGroups.size} client(s)
      </div>
      <div className="max-h-96 overflow-y-auto space-y-4">
        {Array.from(clientGroups.entries()).map(([key, group]) => (
          <div key={key} className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 border-b border-slate-200 pb-1">
              <User2 className="h-4 w-4" />
              {group.clientName}
            </div>
            
            {/* Upcoming Appointments */}
            {group.upcomingAppointments.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-medium text-green-600 flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  Upcoming ({group.upcomingAppointments.length})
                </div>
                {group.upcomingAppointments.map(appointment => (
                  <AppointmentCard 
                    key={appointment.id} 
                    appointment={appointment} 
                    onSelect={onAppointmentSelect}
                    isUpcoming={true}
                  />
                ))}
              </div>
            )}

            {/* Recent Appointments */}
            {group.recentAppointments.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-medium text-blue-600 flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  Recent ({group.recentAppointments.slice(0, 3).length})
                </div>
                {group.recentAppointments.slice(0, 3).map(appointment => (
                  <AppointmentCard 
                    key={appointment.id} 
                    appointment={appointment} 
                    onSelect={onAppointmentSelect}
                    isUpcoming={false}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface AppointmentCardProps {
  appointment: AppointmentWithDetails;
  onSelect: (appointment: AppointmentWithDetails) => void;
  isUpcoming: boolean;
}

function AppointmentCard({ appointment, onSelect, isUpcoming }: AppointmentCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'checked-in': return 'bg-green-100 text-green-800';
      case 'in-progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'checked_out': return 'bg-purple-100 text-purple-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'late': return 'bg-orange-100 text-orange-800';
      case 'no_show': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className={`border-slate-200 hover:border-primary cursor-pointer transition-colors ${isUpcoming ? 'bg-green-50' : 'bg-blue-50'}`} 
          onClick={() => onSelect(appointment)}>
      <CardContent className="p-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <PawPrint className="h-4 w-4 text-slate-600" />
              <span className="font-medium text-slate-900">
                {appointment.isWalkIn ? 
                  appointment.walkInPetName || 'Walk-in Pet' : 
                  appointment.pet?.name || 'Unknown Pet'
                }
              </span>
              <Badge variant="outline" className="text-xs">
                {appointment.type}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <CalendarDays className="h-3 w-3" />
              <span>{formatLocalDate(appointment.date)} at {formatTime(appointment.time)}</span>
            </div>
            
            {(appointment.client?.phone || appointment.walkInContactNumber) && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Phone className="h-3 w-3" />
                <span>{appointment.isWalkIn ? appointment.walkInContactNumber : appointment.client?.phone}</span>
              </div>
            )}
            
            {appointment.notes && (
              <div className="text-xs text-slate-600 truncate">
                Notes: {appointment.notes}
              </div>
            )}
          </div>
          
          <div className="flex flex-col items-end gap-1">
            <Badge className={`text-xs ${getStatusColor(appointment.status)}`}>
              {appointment.status.replace('_', ' ')}
            </Badge>
            {isUpcoming && (
              <div className="text-xs text-green-600 font-medium">Upcoming</div>
            )}
            {!isUpcoming && (
              <div className="text-xs text-blue-600 font-medium">Recent</div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}