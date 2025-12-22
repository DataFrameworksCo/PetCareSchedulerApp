import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCurrentLocation } from "@/components/location-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Plus, Scissors, Calendar as CalendarIcon, Clock, Printer, Trash2, Search, X, Repeat, UserX } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDate, formatTime } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths } from "date-fns";
import { formatLocalDate } from "@/lib/date-utils";
import { AppointmentWithDetails, StaffTimeOffRequest } from "@shared/schema";
import GroomingAppointmentModal from "../components/grooming-appointment-modal";
import AppointmentDetailsModal from "@/components/appointment-details-modal";
import CheckInModal from "@/components/check-in-modal";
import CheckoutModal from "@/components/checkout-modal";
import BatchCheckInModal from "@/components/batch-checkin-modal";
import MultiPetCheckinModal from "@/components/multi-pet-checkin-modal";
import MultiPetCheckoutModal from "@/components/multi-pet-checkout-modal";
import SearchResults from "@/components/search-results";
import ConvertToClientModal from "@/components/convert-to-client-modal";

export default function GroomingCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [appointmentDetailsModalOpen, setAppointmentDetailsModalOpen] = useState(false);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'stations'>('calendar');
  const [sortBy, setSortBy] = useState<'time' | 'created' | 'alphabetical' | 'numerical'>('time');
  const [batchCheckInModalOpen, setBatchCheckInModalOpen] = useState(false);
  const [batchAppointments, setBatchAppointments] = useState<AppointmentWithDetails[]>([]);
  const [batchMode, setBatchMode] = useState<'checkin' | 'checkout'>('checkin');
  const [multiPetCheckinModalOpen, setMultiPetCheckinModalOpen] = useState(false);
  const [multiPetCheckoutModalOpen, setMultiPetCheckoutModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [convertToClientOpen, setConvertToClientOpen] = useState(false);
  const [convertAppointment, setConvertAppointment] = useState<AppointmentWithDetails | null>(null);
  const { currentLocationId } = useCurrentLocation();

  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery<AppointmentWithDetails[]>({
    queryKey: currentLocationId ? [`/api/appointments?locationId=${currentLocationId}`] : ["/api/appointments"],
    enabled: currentLocationId !== null,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  // Fetch approved time off for calendar display (filtered by location and date range)
  type TimeOffWithStaff = StaffTimeOffRequest & { staffName: string };
  const timeOffMonthStart = startOfMonth(currentMonth);
  const timeOffMonthEnd = endOfMonth(currentMonth);
  const timeOffStartDate = format(timeOffMonthStart, 'yyyy-MM-dd');
  const timeOffEndDate = format(timeOffMonthEnd, 'yyyy-MM-dd');
  
  const { data: approvedTimeOff = [] } = useQuery<TimeOffWithStaff[]>({
    queryKey: ['/api/calendar/time-off', currentLocationId, timeOffStartDate, timeOffEndDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (currentLocationId) params.append('locationId', currentLocationId.toString());
      params.append('startDate', timeOffStartDate);
      params.append('endDate', timeOffEndDate);
      const response = await fetch(`/api/calendar/time-off?${params.toString()}`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch time off');
      return response.json();
    },
    enabled: currentLocationId !== null,
  });


  // Listen for schedule appointment events from check-in/checkout modals
  useEffect(() => {
    const handleScheduleAppointment = (event: CustomEvent) => {
      const { clientId, petId, allowMultiPet, suggestedPets } = event.detail;
      // Set the client/pet data and open appointment modal
      setSelectedAppointment(null); // Clear selected appointment for new booking
      setCreateModalOpen(true);
      // Pass enhanced multi-pet data to modal
      console.log('Grooming calendar received schedule event:', { clientId, petId, allowMultiPet, suggestedPets });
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

  // Get approved time off for a specific date
  const getTimeOffForDate = (date: Date): TimeOffWithStaff[] => {
    const dateStr = formatLocalDate(date);
    return approvedTimeOff.filter(timeOff => {
      const startDate = new Date(timeOff.startDate);
      const endDate = new Date(timeOff.endDate);
      const checkDate = new Date(dateStr);
      return checkDate >= startDate && checkDate <= endDate;
    });
  };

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
    return groomingAppointments
      .filter(apt => apt.date === dateString)
      .sort((a, b) => {
        switch (sortBy) {
          case 'time':
            return a.time.localeCompare(b.time);
          case 'created':
            return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
          case 'alphabetical':
            const nameA = (a.client?.name || a.walkInClientName || '').toLowerCase();
            const nameB = (b.client?.name || b.walkInClientName || '').toLowerCase();
            return nameA.localeCompare(nameB);
          case 'numerical':
            const idA = a.id || 0;
            const idB = b.id || 0;
            return idA - idB;
          default:
            return 0;
        }
      });
  };

  const selectedDateAppointments = selectedDate ? getGroomingAppointmentsForDate(selectedDate) : [];

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNewGroomingAppointment = (date?: Date) => {
    setSelectedAppointment(null); // Clear any existing appointment for new creation
    setSelectedDate(date || null);
    setCreateModalOpen(true);
  };

  const handleViewDetails = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentDetailsModalOpen(true);
  };

  const handleCheckIn = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setCheckInModalOpen(true);
  };

  const handleCheckOut = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setCheckoutModalOpen(true);
  };

  const handleMultiPetCheckIn = (client: any) => {
    setSelectedClient(client);
    setMultiPetCheckinModalOpen(true);
  };

  const handleMultiPetCheckOut = (client: any) => {
    setSelectedClient(client);
    setMultiPetCheckoutModalOpen(true);
  };

  const handleConvertToClient = (appointment: AppointmentWithDetails) => {
    setConvertAppointment(appointment);
    setConvertToClientOpen(true);
    setAppointmentDetailsModalOpen(false);
  };

  const { toast } = useToast();

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/appointments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      if (currentLocationId) {
        queryClient.invalidateQueries({ queryKey: [`/api/appointments?locationId=${currentLocationId}`] });
      }
      toast({ title: "Success", description: "Appointment deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete appointment", variant: "destructive" });
    },
  });

  const handleDeleteAppointment = (appointment: AppointmentWithDetails) => {
    const clientName = appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client';
    const petName = appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name || 'Unknown Pet';
    
    if (confirm(`Are you sure you want to delete the appointment for ${clientName}'s pet ${petName}?`)) {
      deleteMutation.mutate(appointment.id);
    }
  };



  const generatePrintContent = (appointment: AppointmentWithDetails) => {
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
    const appointmentDate = formatLocalDate(appointment.date);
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

  const handlePrintCheckIn = (appointment: AppointmentWithDetails) => {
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
                body {
                  font-family: Arial, sans-serif;
                  max-width: 100%;
                  margin: 0;
                  padding: 15px;
                  line-height: 1.2;
                  color: #333;
                  font-size: 11px;
                }
                .header {
                  text-align: center;
                  margin-bottom: 12px;
                  border-bottom: 1px solid #333;
                  padding-bottom: 6px;
                }
                .header h1 {
                  margin: 0 0 2px 0;
                  font-size: 16px;
                  font-weight: bold;
                }
                .header h2 {
                  margin: 0 0 2px 0;
                  font-size: 12px;
                  font-weight: normal;
                }
                .header p {
                  margin: 0;
                  font-size: 9px;
                  color: #666;
                }
                .content {
                  display: grid;
                  grid-template-columns: 1fr 1fr;
                  gap: 15px;
                  margin-bottom: 10px;
                }
                .section {
                  margin-bottom: 8px;
                }
                .section h3 {
                  margin: 0 0 4px 0;
                  font-size: 11px;
                  font-weight: bold;
                  text-decoration: underline;
                }
                .info-row {
                  display: flex;
                  justify-content: space-between;
                  margin-bottom: 2px;
                  font-size: 10px;
                }
                .label {
                  font-weight: bold;
                  min-width: 60px;
                }
                .value {
                  flex: 1;
                  text-align: right;
                }
                .tags {
                  display: flex;
                  flex-wrap: wrap;
                  gap: 2px;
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

  const handleEditAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setSelectedDate(new Date(appointment.date));
    setCreateModalOpen(true);
  };

  const getAppointmentsByClient = (appointments: AppointmentWithDetails[]) => {
    const grouped: Record<string, AppointmentWithDetails[]> = {};
    appointments.forEach(apt => {
      const clientKey = apt.isWalkIn ? 'walkin' : apt.clientId?.toString() || 'unknown';
      if (!grouped[clientKey]) {
        grouped[clientKey] = [];
      }
      grouped[clientKey].push(apt);
    });
    return grouped;
  };

  const handleBatchCheckIn = (appointments: AppointmentWithDetails[], mode: 'checkin' | 'checkout') => {
    setBatchAppointments(appointments);
    setBatchMode(mode);
    setBatchCheckInModalOpen(true);
  };

  // Get appointment color based on stored color or fallback to type
  const getAppointmentColor = (appointment: AppointmentWithDetails) => {
    // Use the stored appointment color if available
    if (appointment.color) {
      return `border-l-2 cursor-pointer hover:shadow-sm text-white`;
    }
    
    // Fallback to type-based colors if no color is stored
    switch (appointment.type) {
      case 'grooming': return 'bg-blue-500 border-blue-600';
      case 'boarding': return 'bg-purple-500 border-purple-600';
      case 'veterinary': return 'bg-green-500 border-green-600';
      case 'daycare': return 'bg-yellow-500 border-yellow-600';
      case 'checkup': return 'bg-indigo-500 border-indigo-600';
      default: return 'bg-gray-500 border-gray-600';
    }
  };

  // Get appointment style with custom color
  const getAppointmentStyle = (appointment: AppointmentWithDetails) => {
    if (appointment.color) {
      return {
        backgroundColor: appointment.color,
        borderLeftColor: appointment.color,
      };
    }
    return {};
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'late': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'checked_in': return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completed': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'checked_out': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      case 'no_show': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (currentLocationId === null) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="text-muted-foreground">Please select a location to view grooming appointments</p>
        </div>
      </div>
    );
  }

  if (appointmentsLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="text-muted-foreground">Loading grooming appointments...</p>
        </div>
      </div>
    );
  }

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
          <Select value={sortBy} onValueChange={(value: 'time' | 'created' | 'alphabetical' | 'numerical') => setSortBy(value)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="time">Sort by Time</SelectItem>
              <SelectItem value="created">Sort by Created</SelectItem>
              <SelectItem value="alphabetical">Sort A-Z</SelectItem>
              <SelectItem value="numerical">Sort by ID</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => {
            setSelectedAppointment(null); // Clear any existing appointment for new creation
            setCreateModalOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            New Grooming
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search grooming appointments by client name, pet name, phone, or notes..."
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
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          {searchTerm && (
            <div className="mt-4">
              <SearchResults 
                searchTerm={searchTerm} 
                appointments={groomingAppointments} 
                onAppointmentSelect={(appointment) => {
                  setSelectedAppointment(appointment);
                  setAppointmentDetailsModalOpen(true);
                }} 
              />
            </div>
          )}
        </CardContent>
      </Card>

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
                      <div className="flex items-center gap-1">
                        {dayAppointments.length > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {dayAppointments.length}
                          </Badge>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 w-5 p-0 hover:bg-blue-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAppointment(null); // Clear for new appointment
                            setSelectedDate(day);
                            setCreateModalOpen(true);
                          }}
                          title={`Add appointment for ${format(day, 'MMM d')}`}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      {dayAppointments.slice(0, 3).map((appointment) => {
                        // Debug: Log what we're actually rendering
                        const clientName = appointment.client?.name || appointment.walkInClientName;
                        const petName = appointment.pet?.name || appointment.walkInPetName;
                        const petBreed = appointment.pet?.breed || appointment.walkInPetBreed;
                        
                        console.log(`Rendering appointment ${appointment.id}:`, {
                          clientName,
                          petName,
                          petBreed,
                          hasClient: !!appointment.client,
                          hasPet: !!appointment.pet
                        });
                        
                        return (
                        <div
                          key={appointment.id}
                          className={`text-xs p-1 rounded ${getAppointmentColor(appointment)} text-white`}
                          style={getAppointmentStyle(appointment)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDetails(appointment);
                          }}
                        >
                          <div className="font-medium truncate flex items-center gap-1">
                            {clientName || 'Unknown Client'}
                            {(appointment.recurringScheduleId || appointment.notes?.includes('Recurring Schedule ID')) && (
                              <Repeat className="h-3 w-3 flex-shrink-0" title="Recurring appointment" />
                            )}
                          </div>
                          <div className="truncate">
                            {petName || 'Unknown Pet'}
                            {petBreed && petName && ` • ${petBreed}`}
                          </div>
                          <div className="text-xs opacity-90">
                            {formatTime(appointment.time)}
                          </div>
                        </div>
                      );
                      })}
                      
                      {dayAppointments.length > 3 && (
                        <div className="text-xs text-gray-500 font-medium">
                          +{dayAppointments.length - 3} more
                        </div>
                      )}
                      
                      {/* Approved Time Off Display */}
                      {getTimeOffForDate(day).length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {getTimeOffForDate(day).slice(0, 2).map((timeOff) => (
                            <div
                              key={timeOff.id}
                              className="text-xs p-1 rounded bg-orange-100 text-orange-800 border border-orange-200"
                              title={`${timeOff.staffName} - Time Off (${timeOff.reason})`}
                            >
                              <div className="flex items-center gap-1 truncate">
                                <UserX className="h-3 w-3 flex-shrink-0" />
                                <span className="truncate">{timeOff.staffName}</span>
                              </div>
                            </div>
                          ))}
                          {getTimeOffForDate(day).length > 2 && (
                            <div className="text-xs text-orange-600 font-medium">
                              +{getTimeOffForDate(day).length - 2} more off
                            </div>
                          )}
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
        appointment={selectedAppointment}
      />

      <AppointmentDetailsModal
        open={appointmentDetailsModalOpen}
        onOpenChange={setAppointmentDetailsModalOpen}
        appointment={selectedAppointment}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onEdit={handleEditAppointment}
        onDelete={handleDeleteAppointment}
        onConvertToClient={handleConvertToClient}
      />

      <CheckInModal
        open={checkInModalOpen}
        onOpenChange={setCheckInModalOpen}
        appointment={selectedAppointment}
      />

      <CheckoutModal
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        appointment={selectedAppointment}
      />

      <BatchCheckInModal
        appointments={batchAppointments}
        open={batchCheckInModalOpen}
        onOpenChange={setBatchCheckInModalOpen}
        mode={batchMode}
      />

      <MultiPetCheckinModal
        open={multiPetCheckinModalOpen}
        onOpenChange={setMultiPetCheckinModalOpen}
        client={selectedClient}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["/api/appointments"] })}
      />

      <MultiPetCheckoutModal
        open={multiPetCheckoutModalOpen}
        onOpenChange={setMultiPetCheckoutModalOpen}
        client={selectedClient}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["/api/appointments"] })}
      />

      <ConvertToClientModal
        appointment={convertAppointment}
        open={convertToClientOpen}
        onOpenChange={setConvertToClientOpen}
      />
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

            {/* Multi-Pet Quick Actions - only show when there are appointments */}
            {selectedDateAppointments.length > 0 && (
              <div className="space-y-2">
                {/* Check-in button - only show if there are scheduled appointments */}
                {selectedDateAppointments.some(apt => apt.status === 'scheduled' || apt.status === 'late') && (
                  <Button
                    onClick={() => {
                      // Open without pre-selecting client
                      handleMultiPetCheckIn(null);
                    }}
                    variant="outline"
                    className="w-full text-sm"
                  >
                    Multi-Pet Check In
                  </Button>
                )}
                
                {/* Check-out button - only show if there are checked-in appointments */}
                {selectedDateAppointments.some(apt => ['checked_in', 'in_progress', 'completed'].includes(apt.status)) && (
                  <Button
                    onClick={() => {
                      // Open without pre-selecting client
                      handleMultiPetCheckOut(null);
                    }}
                    variant="outline" 
                    className="w-full text-sm"
                  >
                    Multi-Pet Check Out
                  </Button>
                )}
              </div>
            )}

            {/* Time Off Section */}
            {selectedDate && getTimeOffForDate(selectedDate).length > 0 && (
              <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <h4 className="font-medium text-sm text-orange-800 flex items-center gap-2 mb-2">
                  <UserX className="h-4 w-4" />
                  Staff Time Off ({getTimeOffForDate(selectedDate).length})
                </h4>
                <div className="space-y-2">
                  {getTimeOffForDate(selectedDate).map((timeOff) => (
                    <div key={timeOff.id} className="text-sm text-orange-700">
                      <span className="font-medium">{timeOff.staffName}</span>
                      <span className="text-orange-600"> - {timeOff.reason}</span>
                      {timeOff.notes && (
                        <p className="text-xs text-orange-500 mt-0.5">{timeOff.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-sm text-muted-foreground">
                  Appointments ({selectedDateAppointments.length})
                </h4>
                <Select value={sortBy} onValueChange={(value: 'time' | 'created' | 'alphabetical' | 'numerical') => setSortBy(value)}>
                  <SelectTrigger className="w-[120px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="time">Time</SelectItem>
                    <SelectItem value="created">Created</SelectItem>
                    <SelectItem value="alphabetical">A-Z</SelectItem>
                    <SelectItem value="numerical">ID</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Batch Actions */}
              {(() => {
                const clientGroups = getAppointmentsByClient(selectedDateAppointments);
                const batchCheckInGroups = Object.entries(clientGroups).filter(([, appointments]) => 
                  appointments.length > 1 && appointments.some(apt => apt.status === 'scheduled' || apt.status === 'late')
                );
                const batchCheckOutGroups = Object.entries(clientGroups).filter(([, appointments]) => 
                  appointments.length > 1 && appointments.some(apt => apt.status === 'checked_in' || apt.status === 'in_progress')
                );
                
                if (batchCheckInGroups.length > 0 || batchCheckOutGroups.length > 0) {
                  return (
                    <div className="bg-blue-50 p-3 rounded border border-blue-200 mb-4">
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
                          const eligibleAppts = appointments.filter(apt => apt.status === 'checked_in' || apt.status === 'in_progress');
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
              
              {selectedDateAppointments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No appointments for this date
                </p>
              ) : (
                selectedDateAppointments.map((appointment) => (
                  <Card 
                    key={appointment.id} 
                    className="cursor-pointer hover:shadow-md transition-shadow border-l-4"
                    style={{ borderLeftColor: appointment.color || '#3b82f6' }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">{appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}
                            {appointment.isWalkIn && appointment.walkInPetBreed && ` • ${appointment.walkInPetBreed}`}
                            {!appointment.isWalkIn && appointment.pet?.breed && ` • ${appointment.pet.breed}`}
                          </p>
                        </div>
                        <Badge variant="secondary">
                          {formatTime(appointment.time)}
                        </Badge>
                      </div>
                      
                      {appointment.groomingServices && Array.isArray(appointment.groomingServices) && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {appointment.groomingServices.map((service: any, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {String(service)}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <Badge className={getStatusColor(appointment.status)}>
                          {appointment.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <div className="flex gap-1 flex-wrap">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewDetails(appointment)}
                          >
                            View Details
                          </Button>
                          {(appointment.status === 'scheduled' || appointment.status === 'late') && (
                            <Button 
                              size="sm" 
                              variant="default"
                              onClick={() => handleCheckIn(appointment)}
                            >
                              Check In
                            </Button>
                          )}
                          {(['checked_in', 'in_progress', 'completed', 'checked-in'].includes(appointment.status)) && (
                            <Button 
                              size="sm" 
                              variant="default"
                              onClick={() => handleCheckOut(appointment)}
                            >
                              Check Out
                            </Button>
                          )}
                          {(['checked_in', 'in_progress', 'completed', 'checked-in'].includes(appointment.status)) && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handlePrintCheckIn(appointment)}
                              className="flex items-center gap-1"
                            >
                              <Printer className="h-3 w-3" />
                              Print
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleDeleteAppointment(appointment)}
                            className="flex items-center gap-1 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <GroomingAppointmentModal 
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        selectedDate={selectedDate}
        appointment={selectedAppointment}
      />

      <AppointmentDetailsModal
        open={appointmentDetailsModalOpen}
        onOpenChange={setAppointmentDetailsModalOpen}
        appointment={selectedAppointment}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onEdit={(appointment) => {
          setSelectedAppointment(appointment);
          setCreateModalOpen(true);
        }}
        onDelete={handleDeleteAppointment}
        onConvertToClient={handleConvertToClient}
      />

      <CheckInModal
        open={checkInModalOpen}
        onOpenChange={setCheckInModalOpen}
        appointment={selectedAppointment}
      />

      <CheckoutModal
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        appointment={selectedAppointment}
      />

      <BatchCheckInModal
        open={batchCheckInModalOpen}
        onOpenChange={setBatchCheckInModalOpen}
        appointments={batchAppointments}
        mode={batchMode}
      />

      <MultiPetCheckinModal
        open={multiPetCheckinModalOpen}
        onOpenChange={setMultiPetCheckinModalOpen}
        client={selectedClient}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
          if (currentLocationId) {
            queryClient.invalidateQueries({ queryKey: [`/api/appointments?locationId=${currentLocationId}`] });
          }
        }}
      />

      <MultiPetCheckoutModal
        open={multiPetCheckoutModalOpen}
        onOpenChange={setMultiPetCheckoutModalOpen}
        client={selectedClient}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
          if (currentLocationId) {
            queryClient.invalidateQueries({ queryKey: [`/api/appointments?locationId=${currentLocationId}`] });
          }
        }}
      />
    </div>
  );
}