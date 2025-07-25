import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Plus, Scissors, Calendar as CalendarIcon, Clock } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths } from "date-fns";
import { formatLocalDate } from "@/lib/date-utils";
import { AppointmentWithDetails } from "@shared/schema";
import GroomingAppointmentModal from "../components/grooming-appointment-modal";
import AppointmentModal from "@/components/appointment-modal";

export default function GroomingCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'stations'>('calendar');

  const { data: appointments = [] } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  // Listen for schedule appointment events from check-in/checkout modals
  useEffect(() => {
    const handleScheduleAppointment = (event: CustomEvent) => {
      const { clientId, petId } = event.detail;
      // Set the client/pet data and open appointment modal
      setSelectedAppointment(null); // Clear selected appointment for new booking
      setCreateModalOpen(true);
      // You could pass clientId/petId to the modal if needed
    };

    window.addEventListener('schedule-appointment', handleScheduleAppointment as EventListener);
    
    return () => {
      window.removeEventListener('schedule-appointment', handleScheduleAppointment as EventListener);
    };
  }, []);

  // Filter appointments for grooming and boarding with grooming services
  const groomingAppointments = appointments.filter(appointment => 
    appointment.type === "grooming" || 
    (appointment.type === "boarding" && appointment.groomingServices && (appointment.groomingServices as string[]).length > 0)
  );

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const startDate = new Date(monthStart);
  startDate.setDate(startDate.getDate() - monthStart.getDay());
  
  const endDate = new Date(monthEnd);
  endDate.setDate(endDate.getDate() + (6 - monthEnd.getDay()));
  
  const allDays = eachDayOfInterval({ start: startDate, end: endDate });

  const previousMonth = () => {
    setCurrentMonth(prev => subMonths(prev, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(prev => addMonths(prev, 1));
  };

  const getGroomingAppointmentsForDate = (date: Date) => {
    const dateString = formatLocalDate(date);
    return groomingAppointments.filter(apt => apt.date === dateString);
  };

  const selectedDateAppointments = selectedDate ? getGroomingAppointmentsForDate(selectedDate) : [];

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNewGroomingAppointment = (date?: Date) => {
    setSelectedDate(date || null);
    setCreateModalOpen(true);
  };

  const handleAppointmentClick = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentModalOpen(true);
  };

  const getAppointmentColor = (appointment: AppointmentWithDetails) => {
    const appointmentColor = appointment.color || '#3b82f6'; // Default blue color
    
    // Convert hex to RGB for lighter background
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : { r: 59, g: 130, b: 246 }; // Default blue
    };
    
    const rgb = hexToRgb(appointmentColor);
    return {
      backgroundColor: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.1)`,
      borderColor: appointmentColor,
      color: appointmentColor
    };
  };

  return (
    <div className="flex h-screen">
      {/* Main Calendar Area */}
      <div className={`${selectedDate ? 'flex-1' : 'w-full'} p-6 space-y-6`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Grooming Calendar</h1>
          <p className="text-muted-foreground">
            Manage grooming appointments and service scheduling
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={viewMode} onValueChange={(value: 'calendar' | 'stations') => setViewMode(value)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="calendar">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  Calendar
                </div>
              </SelectItem>
              <SelectItem value="stations">
                <div className="flex items-center gap-2">
                  <Scissors className="h-4 w-4" />
                  Stations
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => handleNewGroomingAppointment()}>
            <Plus className="h-4 w-4 mr-2" />
            New Grooming
          </Button>
        </div>
      </div>

      {viewMode === 'calendar' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" onClick={previousMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-xl font-semibold">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <Button variant="outline" size="sm" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
              {/* Day Headers */}
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="bg-gray-50 p-2 text-center text-sm font-medium text-gray-600">
                  {day}
                </div>
              ))}
              
              {/* Calendar Days */}
              {allDays.map((day) => {
                const dayAppointments = getGroomingAppointmentsForDate(day);
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isDayToday = isToday(day);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                
                return (
                  <div
                    key={day.toString()}
                    className={`
                      bg-white min-h-[120px] p-2 cursor-pointer hover:bg-gray-50 transition-colors
                      ${!isCurrentMonth ? 'text-gray-400 bg-gray-50' : ''}
                      ${isDayToday ? 'bg-blue-50' : ''}
                      ${isSelected ? 'ring-2 ring-blue-500' : ''}
                    `}
                    onClick={() => handleDateClick(day)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-medium ${isDayToday ? 'text-blue-600' : ''}`}>
                        {format(day, 'd')}
                      </span>
                      {dayAppointments.length > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {dayAppointments.length}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="space-y-1">
                      {dayAppointments.slice(0, 3).map((appointment) => {
                        const colorStyle = getAppointmentColor(appointment);
                        return (
                        <div
                          key={appointment.id}
                          className="text-xs p-1 rounded border cursor-pointer hover:opacity-80"
                          style={{
                            backgroundColor: colorStyle.backgroundColor,
                            borderColor: colorStyle.borderColor,
                            color: colorStyle.color
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAppointmentClick(appointment);
                          }}
                        >
                          <div className="font-medium truncate">
                            {appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name}
                          </div>
                          <div className="text-xs opacity-75">
                            {appointment.time}
                          </div>
                        </div>
                      );
                      })}
                      
                      {dayAppointments.length > 3 && (
                        <div className="text-xs text-gray-500 font-medium">
                          +{dayAppointments.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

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

      {/* Side Panel for Selected Date */}
      {selectedDate && (
        <div className="w-96 border-l bg-white p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">
              {format(selectedDate, 'MMMM d, yyyy')}
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedDate(null)}
            >
              ✕
            </Button>
          </div>

          <div className="space-y-4">
            <Button
              onClick={() => handleNewGroomingAppointment(selectedDate)}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Grooming Appointment
            </Button>

            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground">
                Appointments ({selectedDateAppointments.length})
              </h4>
              
              {selectedDateAppointments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No appointments for this date
                </p>
              ) : (
                selectedDateAppointments.map((appointment) => (
                  <Card key={appointment.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">{appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name}</p>
                          <p className="text-sm text-muted-foreground">{appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}</p>
                        </div>
                        <Badge variant="secondary">
                          {appointment.time}
                        </Badge>
                      </div>
                      
                      {appointment.groomingServices && Array.isArray(appointment.groomingServices) && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {(appointment.groomingServices as string[]).map((service: string, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {service}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAppointmentClick(appointment)}
                        >
                          View Details
                        </Button>
                        {appointment.status === 'scheduled' && (
                          <Button size="sm" variant="default">
                            Check In
                          </Button>
                        )}
                        {appointment.status === 'in-progress' && (
                          <Button size="sm" variant="default">
                            Check Out
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}