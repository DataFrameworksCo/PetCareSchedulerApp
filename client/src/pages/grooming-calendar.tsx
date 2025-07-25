import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Plus, Scissors, Clock, CheckCircle, User2 } from "lucide-react";
import { formatLocalDate, parseLocalDate, addLocalDays } from "@/lib/date-utils";
import { AppointmentWithDetails } from "@shared/schema";
import GroomingAppointmentModal from "../components/grooming-appointment-modal";
import AppointmentModal from "@/components/appointment-modal";

interface GroomingStation {
  id: number;
  name: string;
  type: "small" | "large" | "specialty";
}

const groomingStations: GroomingStation[] = [
  { id: 1, name: "Station 1", type: "small" },
  { id: 2, name: "Station 2", type: "large" },
  { id: 3, name: "Station 3", type: "small" },
  { id: 4, name: "Station 4", type: "large" },
  { id: 5, name: "Specialty Station", type: "specialty" },
];

export default function GroomingCalendar() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  const { data: appointments = [], refetch } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments", { date: formatLocalDate(selectedDate) }],
  });

  // Filter appointments for grooming and boarding with grooming services
  const groomingAppointments = appointments.filter(appointment => 
    appointment.type === "grooming" || 
    (appointment.type === "boarding" && appointment.groomingServices && (appointment.groomingServices as string[]).length > 0)
  );

  const getAppointmentColor = (appointment: AppointmentWithDetails) => {
    if (appointment.status === "completed") return "bg-green-100 border-green-300 text-green-800";
    if (appointment.status === "checked-in" || appointment.status === "in-progress") return "bg-blue-100 border-blue-300 text-blue-800";
    if (appointment.status === "cancelled") return "bg-red-100 border-red-300 text-red-800";
    if (appointment.status === "no-show") return "bg-gray-100 border-gray-300 text-gray-800";
    return "bg-yellow-100 border-yellow-300 text-yellow-800";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      case "checked-in":
      case "in-progress":
        return <Clock className="h-4 w-4" />;
      default:
        return <User2 className="h-4 w-4" />;
    }
  };

  const handlePreviousDay = () => {
    setSelectedDate(prevDate => addLocalDays(prevDate, -1));
  };

  const handleNextDay = () => {
    setSelectedDate(prevDate => addLocalDays(prevDate, 1));
  };

  const handleToday = () => {
    setSelectedDate(new Date());
  };

  const handleAppointmentClick = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentModalOpen(true);
  };

  const getAppointmentsForStation = (stationId: number) => {
    // For now, distribute appointments across stations
    return groomingAppointments.filter((_, index) => (index % groomingStations.length) === (stationId - 1));
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Scissors className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Grooming Schedule</h1>
        </div>
        <Button onClick={() => setCreateModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Grooming Appointment
        </Button>
      </div>

      {/* Date Navigation */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={handlePreviousDay}>
              ← Previous Day
            </Button>
            <div className="flex items-center gap-4">
              <CalendarDays className="h-5 w-5 text-blue-600" />
              <h2 className="text-xl font-semibold">
                {selectedDate.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </h2>
              <Button variant="outline" size="sm" onClick={handleToday}>
                Today
              </Button>
            </div>
            <Button variant="outline" onClick={handleNextDay}>
              Next Day →
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Grooming Stations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {groomingStations.map((station) => {
          const stationAppointments = getAppointmentsForStation(station.id);
          
          return (
            <Card key={station.id} className="h-96">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scissors className="h-5 w-5" />
                    {station.name}
                  </div>
                  <Badge variant={station.type === "specialty" ? "default" : "secondary"}>
                    {station.type}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 overflow-y-auto h-72">
                {stationAppointments.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <Scissors className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No appointments</p>
                  </div>
                ) : (
                  stationAppointments.map((appointment) => (
                    <Card 
                      key={appointment.id} 
                      className={`cursor-pointer transition-all hover:shadow-md ${getAppointmentColor(appointment)}`}
                      onClick={() => handleAppointmentClick(appointment)}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(appointment.status)}
                            <span className="font-medium text-sm">
                              {appointment.time}
                            </span>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {appointment.type}
                          </Badge>
                        </div>
                        
                        <div className="space-y-1">
                          <p className="font-semibold text-sm">
                            {appointment.isWalkIn 
                              ? `${appointment.walkInClientName} - ${appointment.walkInPetName}`
                              : `${appointment.client?.name} - ${appointment.pet?.name}`
                            }
                          </p>
                          
                          {appointment.pet?.breed && (
                            <p className="text-xs text-muted-foreground">
                              {appointment.pet.breed}
                            </p>
                          )}
                          
                          {appointment.groomingServices && Array.isArray(appointment.groomingServices) && appointment.groomingServices.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {(appointment.groomingServices as string[]).map((service: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                                  {service.replace("-", " ")}
                                </Badge>
                              ))}
                            </div>
                          )}
                          
                          {appointment.notes && (
                            <p className="text-xs text-muted-foreground truncate">
                              {appointment.notes}
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Summary Stats */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-blue-600">{groomingAppointments.length}</p>
              <p className="text-sm text-muted-foreground">Total Appointments</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">
                {groomingAppointments.filter(a => a.status === "completed").length}
              </p>
              <p className="text-sm text-muted-foreground">Completed</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">
                {groomingAppointments.filter(a => a.status === "scheduled").length}
              </p>
              <p className="text-sm text-muted-foreground">Scheduled</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-600">
                {groomingAppointments.filter(a => a.status === "checked-in" || a.status === "in-progress").length}
              </p>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <GroomingAppointmentModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        selectedDate={selectedDate}
      />

      {selectedAppointment && (
        <AppointmentModal
          open={appointmentModalOpen}
          onOpenChange={setAppointmentModalOpen}
          appointment={selectedAppointment}
          mode="view"
        />
      )}
    </div>
  );
}