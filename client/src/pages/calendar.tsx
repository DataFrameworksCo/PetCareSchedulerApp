import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Plus, User2, FileText, ChevronDown, ChevronUp, ArrowUpDown, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import AppointmentModal from "@/components/appointment-modal";
import AppointmentDetailsModal from "@/components/appointment-details-modal";
import ConvertToClientModal from "@/components/convert-to-client-modal";
import CheckoutModal from "@/components/checkout-modal";
import CheckInModal from "@/components/check-in-modal";
import BatchCheckInModal from "@/components/batch-checkin-modal";
// import BatchCheckoutModal from "@/components/batch-checkout-modal";
import MultiServiceAppointmentModal from "@/components/multi-service-appointment-modal-simple";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths } from "date-fns";
import { formatTime } from "@/lib/utils";
import { formatLocalDate } from "@/lib/date-utils";
import { AppointmentWithDetails } from "@shared/schema";
import SearchResults from "@/components/search-results";

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [multiServiceModalOpen, setMultiServiceModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | undefined>();
  const [appointmentDetailsOpen, setAppointmentDetailsOpen] = useState(false);
  const [detailsAppointment, setDetailsAppointment] = useState<AppointmentWithDetails | null>(null);
  const [convertToClientOpen, setConvertToClientOpen] = useState(false);
  const [convertAppointment, setConvertAppointment] = useState<AppointmentWithDetails | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutAppointment, setCheckoutAppointment] = useState<AppointmentWithDetails | null>(null);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkInAppointment, setCheckInAppointment] = useState<AppointmentWithDetails | null>(null);
  const [batchCheckInModalOpen, setBatchCheckInModalOpen] = useState(false);
  const [batchCheckoutModalOpen, setBatchCheckoutModalOpen] = useState(false);
  const [batchAppointments, setBatchAppointments] = useState<AppointmentWithDetails[]>([]);
  const [batchMode, setBatchMode] = useState<'checkin' | 'checkout'>('checkin');
  const [expandedAppointments, setExpandedAppointments] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<'time' | 'entry' | 'alphabetical'>('time');
  const [searchTerm, setSearchTerm] = useState("");

  const { data: appointments = [] } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  // Get days to show (including previous/next month for full grid)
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

  const getAppointmentsForDate = (date: Date) => {
    const dateString = formatLocalDate(date);
    return appointments.filter(apt => apt.date === dateString);
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNewAppointment = (date?: Date) => {
    setSelectedAppointment(undefined);
    setSelectedDate(date || null);
    setAppointmentModalOpen(true);
  };

  const handleNewMultiServiceAppointment = (date?: Date) => {
    setSelectedAppointment(undefined);
    setSelectedDate(date || null);
    setMultiServiceModalOpen(true);
  };

  const handleEditAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentModalOpen(true);
  };

  const handleViewAppointmentDetails = (appointment: AppointmentWithDetails) => {
    setDetailsAppointment(appointment);
    setAppointmentDetailsOpen(true);
  };

  const handleConvertToClient = (appointment: AppointmentWithDetails) => {
    setConvertAppointment(appointment);
    setConvertToClientOpen(true);
    setAppointmentDetailsOpen(false);
  };

  const handleCheckout = (appointment: AppointmentWithDetails) => {
    setCheckoutAppointment(appointment);
    setCheckoutModalOpen(true);
    setAppointmentDetailsOpen(false);
  };

  const handleCheckIn = (appointment: AppointmentWithDetails) => {
    setCheckInAppointment(appointment);
    setCheckInModalOpen(true);
  };

  const handleBatchCheckIn = (appointments: AppointmentWithDetails[], mode: 'checkin' | 'checkout') => {
    setBatchAppointments(appointments);
    setBatchMode(mode);
    if (mode === 'checkin') {
      setBatchCheckInModalOpen(true);
    } else {
      setBatchCheckoutModalOpen(true);
    }
  };

  // Group appointments by client for batch operations
  const getAppointmentsByClient = (dateAppointments: AppointmentWithDetails[]) => {
    const groups: Record<string, AppointmentWithDetails[]> = {};
    
    dateAppointments.forEach(apt => {
      const clientKey = apt.isWalkIn ? 'walk-in' : apt.client?.id?.toString() || 'unknown';
      if (!groups[clientKey]) {
        groups[clientKey] = [];
      }
      groups[clientKey].push(apt);
    });
    
    return groups;
  };

  const toggleAppointmentExpansion = (appointmentId: number) => {
    setExpandedAppointments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(appointmentId)) {
        newSet.delete(appointmentId);
      } else {
        newSet.add(appointmentId);
      }
      return newSet;
    });
  };

  const handleCloseModal = (open: boolean) => {
    setAppointmentModalOpen(open);
    if (!open) {
      setSelectedAppointment(undefined);
    }
  };

  const selectedDateAppointments = selectedDate ? getAppointmentsForDate(selectedDate) : [];

  // Sort appointments based on the selected sort method
  const sortedAppointments = [...selectedDateAppointments].sort((a, b) => {
    switch (sortBy) {
      case 'time':
        return a.time.localeCompare(b.time);
      case 'entry':
        // Sort by creation time (id is auto-incrementing, so higher id = more recent)
        return b.id - a.id;
      case 'alphabetical':
        const nameA = a.isWalkIn ? (a.walkInPetName || 'Unknown') : (a.pet?.name || 'Unknown');
        const nameB = b.isWalkIn ? (b.walkInPetName || 'Unknown') : (b.pet?.name || 'Unknown');
        return nameA.localeCompare(nameB);
      default:
        return 0;
    }
  });

  return (
    <div className="p-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Calendar</h2>
          <p className="text-slate-600 mt-1">Manage your appointments</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => handleNewAppointment()} className="flex items-center space-x-2">
            <Plus size={16} />
            <span>New Appointment</span>
          </Button>
          <Button onClick={() => handleNewMultiServiceAppointment()} variant="outline" className="flex items-center space-x-2">
            <Plus size={16} />
            <span>Multi-Service</span>
          </Button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="mb-6">
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-slate-500" />
              <Input
                placeholder="Search appointments by client name, pet name, phone, or appointment notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1"
              />
              {searchTerm && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSearchTerm("")}
                >
                  Clear
                </Button>
              )}
            </div>
            {searchTerm && (
              <div className="mt-4">
                <SearchResults searchTerm={searchTerm} appointments={appointments} onAppointmentSelect={handleViewAppointmentDetails} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Calendar */}
        <div className="lg:col-span-3">
          <Card className="border-slate-200">
            <CardHeader className="border-b border-slate-200">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl">
                  {format(currentMonth, "MMMM yyyy")}
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" onClick={previousMonth}>
                    <ChevronLeft size={16} />
                  </Button>
                  <Button variant="outline" size="sm" onClick={nextMonth}>
                    <ChevronRight size={16} />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="p-6">
              <div className="grid grid-cols-7 gap-2">
                {/* Day headers */}
                {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
                  <div key={day} className="p-3 text-center font-medium text-slate-600 border-b border-slate-200">
                    {day.slice(0, 3)}
                  </div>
                ))}
                
                {/* Calendar days */}
                {allDays.map((day, index) => {
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isSelected = selectedDate && isSameDay(day, selectedDate);
                  const isTodayDate = isToday(day);
                  const dayAppointments = getAppointmentsForDate(day);
                  
                  return (
                    <div
                      key={index}
                      className={`
                        min-h-[120px] p-2 border border-slate-200 cursor-pointer transition-colors
                        ${!isCurrentMonth ? "bg-slate-50 text-slate-400" : "bg-white"}
                        ${isSelected ? "ring-2 ring-primary" : ""}
                        ${isTodayDate ? "bg-blue-50" : ""}
                        hover:bg-slate-50
                      `}
                      onClick={() => handleDateClick(day)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-sm font-medium ${
                          isTodayDate ? "text-primary font-bold" : 
                          !isCurrentMonth ? "text-slate-400" : "text-slate-900"
                        }`}>
                          {format(day, "d")}
                        </span>
                        {dayAppointments.length > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNewAppointment(day);
                            }}
                          >
                            <Plus size={12} />
                          </Button>
                        )}
                      </div>
                      
                      <div className="space-y-1">
                        {dayAppointments.slice(0, 3).map((appointment) => (
                          <div
                            key={appointment.id}
                            className="px-2 py-1 rounded text-xs cursor-pointer truncate text-white"
                            style={{ backgroundColor: appointment.color || '#3b82f6' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewAppointmentDetails(appointment);
                            }}
                          >
                            <div className="font-medium">{formatTime(appointment.time)}</div>
                            <div className="text-xs opacity-90">
                              {appointment.isWalkIn ? 
                                appointment.walkInPetName || 'Walk-in Pet' : 
                                appointment.pet?.name || 'Unknown Pet'
                              }
                            </div>
                          </div>
                        ))}
                        {dayAppointments.length > 3 && (
                          <div className="text-xs text-slate-500 px-2">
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
        </div>

        {/* Selected Date Details */}
        <div className="space-y-6">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg">
                {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "Select a Date"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedDate ? (
                <div className="space-y-4">
                  <Button
                    onClick={() => handleNewAppointment(selectedDate)}
                    className="w-full"
                    size="sm"
                  >
                    <Plus size={16} className="mr-2" />
                    Add Appointment
                  </Button>
                  
                  {selectedDateAppointments.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-slate-900 text-sm">
                            Appointments ({selectedDateAppointments.length})
                          </h4>
                          <div className="flex items-center gap-2">
                            <ArrowUpDown size={14} className="text-slate-500" />
                            <Select value={sortBy} onValueChange={(value: 'time' | 'entry' | 'alphabetical') => setSortBy(value)}>
                              <SelectTrigger className="h-7 w-32 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="time">By Time</SelectItem>
                                <SelectItem value="entry">By Entry</SelectItem>
                                <SelectItem value="alphabetical">A-Z Pet Name</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        {/* Batch Actions */}
                        {(() => {
                          const clientGroups = getAppointmentsByClient(selectedDateAppointments);
                          const batchCheckInGroups = Object.entries(clientGroups).filter(([, appointments]) => 
                            appointments.length > 1 && appointments.some(apt => apt.status === 'scheduled')
                          );
                          const batchCheckOutGroups = Object.entries(clientGroups).filter(([, appointments]) => 
                            appointments.length > 1 && appointments.some(apt => apt.status === 'checked-in')
                          );
                          
                          if (batchCheckInGroups.length > 0 || batchCheckOutGroups.length > 0) {
                            return (
                              <div className="bg-blue-50 p-2 rounded border border-blue-200">
                                <p className="text-xs text-blue-700 mb-2 font-medium">Batch Actions Available:</p>
                                <div className="flex flex-wrap gap-1">
                                  {batchCheckInGroups.map(([clientKey, appointments]) => {
                                    const clientName = appointments[0]?.isWalkIn ? 'Walk-in' : appointments[0]?.client?.name || 'Unknown';
                                    const eligibleAppts = appointments.filter(apt => apt.status === 'scheduled' || apt.status === 'late');
                                    return eligibleAppts.length > 0 ? (
                                      <Button
                                        key={`checkin-${clientKey}`}
                                        size="sm"
                                        variant="outline"
                                        className="h-6 px-2 text-xs bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200"
                                        onClick={() => handleBatchCheckIn(eligibleAppts, 'checkin')}
                                      >
                                        Check In {eligibleAppts.length} pets for {clientName}
                                      </Button>
                                    ) : null;
                                  })}
                                  {batchCheckOutGroups.map(([clientKey, appointments]) => {
                                    const clientName = appointments[0]?.isWalkIn ? 'Walk-in' : appointments[0]?.client?.name || 'Unknown';
                                    const eligibleAppts = appointments.filter(apt => apt.status === 'checked-in');
                                    return eligibleAppts.length > 0 ? (
                                      <Button
                                        key={`checkout-${clientKey}`}
                                        size="sm"
                                        variant="outline"
                                        className="h-6 px-2 text-xs bg-green-100 text-green-800 border-green-300 hover:bg-green-200"
                                        onClick={() => handleBatchCheckIn(eligibleAppts, 'checkout')}
                                      >
                                        Check Out {eligibleAppts.length} pets for {clientName}
                                      </Button>
                                    ) : null;
                                  })}
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      {sortedAppointments.map((appointment) => {
                        const isExpanded = expandedAppointments.has(appointment.id);
                        return (
                          <div
                            key={appointment.id}
                            className="p-2 border border-slate-200 rounded bg-slate-50"
                          >
                            {/* Compact Header - Always Visible */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm text-slate-900">
                                  {formatTime(appointment.time)}
                                </span>
                                <Badge
                                  style={{ backgroundColor: appointment.color || '#3b82f6' }}
                                  className="text-white text-xs px-1 py-0"
                                >
                                  {appointment.type}
                                </Badge>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs px-1 py-0 ${
                                    appointment.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                    appointment.status === 'checked-in' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                    appointment.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                                    'bg-gray-50 text-gray-700 border-gray-200'
                                  }`}
                                >
                                  {appointment.status}
                                </Badge>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-xs"
                                onClick={() => toggleAppointmentExpansion(appointment.id)}
                              >
                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </Button>
                            </div>

                            {/* Pet Name and Service - Always Visible */}
                            <div className="mt-1 text-sm text-slate-700">
                              <span className="font-medium">
                                {appointment.isWalkIn ? (
                                  appointment.walkInPetName || 'Unknown Pet'
                                ) : (
                                  appointment.pet ? appointment.pet.name : 'Unknown Pet'
                                )}
                              </span>
                              <span className="text-slate-500 ml-2">
                                {appointment.type}
                              </span>
                            </div>

                            {/* Expandable Details */}
                            {isExpanded && (
                              <div className="mt-2 space-y-1 border-t border-slate-200 pt-2">
                                <div className="flex items-center gap-1">
                                  <User2 size={12} className="text-slate-500" />
                                  <span className="text-xs font-medium text-slate-700">
                                    {appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-slate-600">
                                  <span>{appointment.duration}</span>
                                  <span>•</span>
                                  <span>{appointment.location?.name || 'Unknown Location'}</span>
                                  {appointment.price && (
                                    <>
                                      <span>•</span>
                                      <span>${appointment.price}</span>
                                    </>
                                  )}
                                </div>
                                {appointment.notes && (
                                  <div className="flex items-start gap-1">
                                    <FileText size={10} className="text-slate-500 mt-0.5" />
                                    <span className="text-xs text-slate-600 line-clamp-2">
                                      {appointment.notes}
                                    </span>
                                  </div>
                                )}
                                <div className="flex items-center gap-1 pt-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 px-2 text-xs"
                                    onClick={() => handleViewAppointmentDetails(appointment)}
                                  >
                                    Details
                                  </Button>
                                  {appointment.status === 'scheduled' && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-xs bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                      onClick={() => handleCheckIn(appointment)}
                                    >
                                      Check In
                                    </Button>
                                  )}
                                  {appointment.status === 'checked-in' && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-xs bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                      onClick={() => handleCheckout(appointment)}
                                    >
                                      Check Out
                                    </Button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      No appointments scheduled for this date.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Click on a date to view or add appointments.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AppointmentModal
        open={appointmentModalOpen}
        onOpenChange={handleCloseModal}
        appointment={selectedAppointment}
        selectedDate={selectedDate ? formatLocalDate(selectedDate) : undefined}
      />

      <MultiServiceAppointmentModal
        open={multiServiceModalOpen}
        onOpenChange={setMultiServiceModalOpen}
        selectedDate={selectedDate ? formatLocalDate(selectedDate) : undefined}
      />

      <AppointmentDetailsModal
        appointment={detailsAppointment}
        open={appointmentDetailsOpen}
        onOpenChange={setAppointmentDetailsOpen}
        onEdit={handleEditAppointment}
        onConvertToClient={handleConvertToClient}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckout}
        onDelete={() => {}}
      />

      <ConvertToClientModal
        appointment={convertAppointment}
        open={convertToClientOpen}
        onOpenChange={setConvertToClientOpen}
      />

      <CheckoutModal
        appointment={checkoutAppointment}
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        onScheduleNext={() => {
          if (checkoutAppointment) {
            // Create a pre-filled appointment with client and pet data
            const prefilledAppointment = {
              ...checkoutAppointment,
              id: 0, // Temporary ID for new appointment
              date: formatLocalDate(new Date()),
              time: "09:00",
              status: "scheduled" as const,
              notes: "",
              price: "0.00"
            };
            setSelectedAppointment(prefilledAppointment);
            setSelectedDate(new Date());
            setAppointmentModalOpen(true);
          }
        }}
      />

      <CheckInModal
        appointment={checkInAppointment}
        open={checkInModalOpen}
        onOpenChange={setCheckInModalOpen}
      />

      <BatchCheckInModal
        appointments={batchAppointments}
        open={batchCheckInModalOpen}
        onOpenChange={setBatchCheckInModalOpen}
        mode={batchMode}
      />

      {/* TODO: Add BatchCheckoutModal when import is fixed */}
      {/*
      <BatchCheckoutModal
        appointments={batchAppointments}
        open={batchCheckoutModalOpen}
        onOpenChange={setBatchCheckoutModalOpen}
      />
      */}
    </div>
  );
}
