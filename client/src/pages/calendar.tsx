import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import AppointmentModal from "@/components/appointment-modal";
import AppointmentDetailsModal from "@/components/appointment-details-modal";
import ConvertToClientModal from "@/components/convert-to-client-modal";
import CheckoutModal from "@/components/checkout-modal";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths } from "date-fns";
import { formatTime } from "@/lib/utils";
import { AppointmentWithDetails } from "@shared/schema";

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | undefined>();
  const [appointmentDetailsOpen, setAppointmentDetailsOpen] = useState(false);
  const [detailsAppointment, setDetailsAppointment] = useState<AppointmentWithDetails | null>(null);
  const [convertToClientOpen, setConvertToClientOpen] = useState(false);
  const [convertAppointment, setConvertAppointment] = useState<AppointmentWithDetails | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutAppointment, setCheckoutAppointment] = useState<AppointmentWithDetails | null>(null);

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
    const dateString = format(date, "yyyy-MM-dd");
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

  const handleCloseModal = (open: boolean) => {
    setAppointmentModalOpen(open);
    if (!open) {
      setSelectedAppointment(undefined);
    }
  };

  const selectedDateAppointments = selectedDate ? getAppointmentsForDate(selectedDate) : [];

  return (
    <div className="p-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Calendar</h2>
          <p className="text-slate-600 mt-1">Manage your appointments</p>
        </div>
        <Button onClick={() => handleNewAppointment()} className="flex items-center space-x-2">
          <Plus size={16} />
          <span>New Appointment</span>
        </Button>
      </header>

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
                    <div className="space-y-3">
                      <h4 className="font-medium text-slate-900">
                        Appointments ({selectedDateAppointments.length})
                      </h4>
                      {selectedDateAppointments.map((appointment) => (
                        <div
                          key={appointment.id}
                          className="p-4 border border-slate-200 rounded-lg bg-slate-50"
                        >
                          {/* Header with time and type */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <span className="font-semibold text-lg text-slate-900">
                                {formatTime(appointment.time)}
                              </span>
                              <Badge
                                style={{ backgroundColor: appointment.color || '#3b82f6' }}
                                className="text-white"
                              >
                                {appointment.type}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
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
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleViewAppointmentDetails(appointment)}
                              >
                                View Details
                              </Button>
                            </div>
                          </div>

                          {/* Client/Pet Information */}
                          <div className="grid grid-cols-2 gap-4 mb-3">
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Client</label>
                              <p className="text-sm font-medium text-slate-700 mt-1">
                                {appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
                              </p>
                              {appointment.isWalkIn && appointment.walkInContactNumber && (
                                <p className="text-xs text-slate-600 mt-1">
                                  {appointment.walkInContactNumber}
                                </p>
                              )}
                              {!appointment.isWalkIn && appointment.client?.phone && (
                                <p className="text-xs text-slate-600 mt-1">
                                  {appointment.client.phone}
                                </p>
                              )}
                            </div>
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Pet</label>
                              <p className="text-sm font-medium text-slate-700 mt-1">
                                {appointment.isWalkIn ? (
                                  appointment.walkInPetName || 'Unknown Pet'
                                ) : (
                                  appointment.pet ? appointment.pet.name : 'Unknown Pet'
                                )}
                              </p>
                              <p className="text-xs text-slate-600 mt-1">
                                {appointment.isWalkIn ? (
                                  `${appointment.walkInPetBreed || 'Unknown Breed'}${appointment.walkInPetGender ? ` - ${appointment.walkInPetGender.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}` : ''}`
                                ) : (
                                  appointment.pet ? `${appointment.pet.breed}${appointment.pet.gender ? ` - ${appointment.pet.gender.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}` : ''}` : 'Unknown Breed'
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Appointment Details */}
                          <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Duration</label>
                              <p className="text-sm text-slate-700 mt-1">{appointment.duration}</p>
                            </div>
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Location</label>
                              <p className="text-sm text-slate-700 mt-1">{appointment.location?.name || 'Unknown Location'}</p>
                            </div>
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Price</label>
                              <p className="text-sm text-slate-700 mt-1">{appointment.price || 'Not set'}</p>
                            </div>
                          </div>

                          {/* Payment Information */}
                          <div className="grid grid-cols-2 gap-4 mb-3">
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Payment Status</label>
                              <p className="text-sm text-slate-700 mt-1 capitalize">{appointment.paymentStatus || 'pending'}</p>
                            </div>
                            <div>
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Payment Method</label>
                              <p className="text-sm text-slate-700 mt-1">{appointment.paymentMethod || 'Not set'}</p>
                            </div>
                          </div>

                          {/* Notes */}
                          {appointment.notes && (
                            <div className="mb-3">
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Notes</label>
                              <p className="text-sm text-slate-700 mt-1">{appointment.notes}</p>
                            </div>
                          )}

                          {/* Service Notes */}
                          {appointment.serviceNotes && (
                            <div className="mb-3">
                              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Service Notes</label>
                              <p className="text-sm text-slate-700 mt-1">{appointment.serviceNotes}</p>
                            </div>
                          )}

                          {/* Timestamps */}
                          <div className="grid grid-cols-2 gap-4 text-xs text-slate-500 pt-3 border-t border-slate-200">
                            <div>
                              <span className="font-medium">Created:</span> {new Date(appointment.createdAt).toLocaleString()}
                            </div>
                            <div>
                              <span className="font-medium">Updated:</span> {new Date(appointment.updatedAt).toLocaleString()}
                            </div>
                            {appointment.checkedInAt && (
                              <div>
                                <span className="font-medium">Checked In:</span> {new Date(appointment.checkedInAt).toLocaleString()}
                              </div>
                            )}
                            {appointment.checkedOutAt && (
                              <div>
                                <span className="font-medium">Checked Out:</span> {new Date(appointment.checkedOutAt).toLocaleString()}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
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
        selectedDate={selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined}
      />

      <AppointmentDetailsModal
        appointment={detailsAppointment}
        open={appointmentDetailsOpen}
        onOpenChange={setAppointmentDetailsOpen}
        onEdit={handleEditAppointment}
        onConvertToClient={handleConvertToClient}
        onCheckout={handleCheckout}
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
      />
    </div>
  );
}
