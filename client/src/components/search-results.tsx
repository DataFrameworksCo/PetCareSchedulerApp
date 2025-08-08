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

  if (filteredAppointments.length === 0) {
    return (
      <div className="text-center py-4 text-slate-500">
        No appointments found matching "{searchTerm}"
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="text-sm text-slate-600 font-medium">
        Found {filteredAppointments.length} appointment(s)
      </div>
      <div className="max-h-96 overflow-y-auto space-y-2">
        {filteredAppointments.map(appointment => (
          <Card key={appointment.id} className="border-slate-200 hover:border-primary cursor-pointer transition-colors">
            <CardContent className="p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <CalendarDays className="h-3 w-3 text-slate-500" />
                      <span className="text-sm font-medium">
                        {formatLocalDate(appointment.date)} at {formatTime(appointment.time)}
                      </span>
                    </div>
                    <Badge 
                      variant="outline"
                      style={{ backgroundColor: appointment.color || '#3b82f6', color: 'white', borderColor: appointment.color || '#3b82f6' }}
                      className="text-xs"
                    >
                      {appointment.type}
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        appointment.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                        appointment.status === 'checked-in' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        appointment.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-gray-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      {appointment.status}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-slate-600">
                    <div className="flex items-center gap-1">
                      <PawPrint className="h-3 w-3" />
                      <span>
                        {appointment.isWalkIn ? 
                          (appointment.walkInPetName || 'Walk-in Pet') : 
                          (appointment.pet?.name || 'Unknown Pet')
                        }
                      </span>
                      {appointment.pet?.breed && (
                        <span className="text-slate-500">({appointment.pet.breed})</span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <User2 className="h-3 w-3" />
                      <span>
                        {appointment.isWalkIn ? 
                          (appointment.walkInClientName || 'Walk-in Customer') : 
                          (appointment.client?.name || 'Unknown Client')
                        }
                      </span>
                    </div>
                    
                    {(appointment.client?.phone || appointment.walkInContactNumber) && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        <span>
                          {appointment.client?.phone || appointment.walkInContactNumber}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {(appointment.notes || appointment.serviceNotes) && (
                    <div className="text-xs text-slate-500">
                      <span className="font-medium">Notes:</span> {appointment.notes || appointment.serviceNotes}
                    </div>
                  )}
                </div>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => onAppointmentSelect(appointment)}
                  className="ml-2"
                >
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}