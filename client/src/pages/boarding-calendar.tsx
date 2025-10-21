import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCurrentLocation } from "@/components/location-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Plus, Home, Calendar as CalendarIcon, Clock, Edit3, Printer, Trash2, Search, X, Repeat } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatTime, formatDate } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths } from "date-fns";
import { formatLocalDate } from "@/lib/date-utils";
import { AppointmentWithDetails, Kennel } from "@shared/schema";
import KennelViewModal from "@/components/kennel-view-modal";
import KennelManagementModal from "@/components/kennel-management-modal";
import BoardingAppointmentModal from "@/components/boarding-appointment-modal";
import LatePickupBoardingModal from "@/components/late-pickup-boarding-modal";
import AddKennelModal from "@/components/add-kennel-modal";
import CheckInModal from "@/components/check-in-modal";
import CheckoutModal from "@/components/checkout-modal";
import AppointmentDetailsModal from "@/components/appointment-details-modal";
import BatchCheckInModal from "@/components/batch-checkin-modal";
import MultiPetCheckinModal from "@/components/multi-pet-checkin-modal";
import MultiPetCheckoutModal from "@/components/multi-pet-checkout-modal";
import SearchResults from "@/components/search-results";
import ConvertToClientModal from "@/components/convert-to-client-modal";


export default function BoardingCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [boardingModalOpen, setBoardingModalOpen] = useState(false);
  const [kennelViewOpen, setKennelViewOpen] = useState(false);
  const [latePickupModalOpen, setLatePickupModalOpen] = useState(false);
  const [addKennelModalOpen, setAddKennelModalOpen] = useState(false);
  const [kennelManagementModalOpen, setKennelManagementModalOpen] = useState(false);
  const [selectedKennelDate, setSelectedKennelDate] = useState<Date | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'kennels'>('calendar');
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [appointmentDetailsModalOpen, setAppointmentDetailsModalOpen] = useState(false);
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
    queryKey: ["/api/appointments", currentLocationId],
    queryFn: async () => {
      const url = currentLocationId 
        ? `/api/appointments?locationId=${currentLocationId}`
        : '/api/appointments';
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch appointments');
      return response.json();
    },
    enabled: currentLocationId !== null,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });


  const { data: kennels = [], isLoading: kennelsLoading } = useQuery<Kennel[]>({
    queryKey: currentLocationId ? [`/api/kennels?locationId=${currentLocationId}`] : ["/api/kennels"],
    enabled: currentLocationId !== null,
  });

  // Listen for schedule appointment events from check-in/checkout modals
  useEffect(() => {
    const handleScheduleAppointment = (event: CustomEvent) => {
      const { clientId, petId, allowMultiPet, suggestedPets } = event.detail;
      // Set the client/pet data and open appointment modal
      setSelectedAppointment(null); // Clear selected appointment for new booking
      setBoardingModalOpen(true);
      // Pass enhanced multi-pet data to modal
      console.log('Boarding calendar received schedule event:', { clientId, petId, allowMultiPet, suggestedPets });
    };

    window.addEventListener('schedule-appointment', handleScheduleAppointment as EventListener);
    
    return () => {
      window.removeEventListener('schedule-appointment', handleScheduleAppointment as EventListener);
    };
  }, []);

  // Filter for boarding appointments only
  const boardingAppointments = appointments.filter(apt => apt.type === 'boarding');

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

  const getBoardingAppointmentsForDate = (date: Date) => {
    const dateString = formatLocalDate(date);
    return boardingAppointments
      .filter(apt => {
        // Check if date falls within boarding period
        if (apt.endDate) {
          return dateString >= apt.date && dateString <= apt.endDate;
        }
        return apt.date === dateString;
      })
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

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNewBoardingAppointment = (date?: Date) => {
    setSelectedAppointment(null); // Clear any existing appointment for new creation
    setSelectedDate(date || null);
    setBoardingModalOpen(true);
  };

  const handleKennelView = (date?: Date) => {
    setSelectedKennelDate(date || null);
    setKennelViewOpen(true);
  };

  const handleKennelManagement = (date?: Date) => {
    setSelectedKennelDate(date || null);
    setKennelManagementModalOpen(true);
  };

  const handleLatePickup = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setLatePickupModalOpen(true);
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

  const handleEditAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setSelectedDate(new Date(appointment.date)); // Set selected date for consistency
    setBoardingModalOpen(true);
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
        queryClient.invalidateQueries({ queryKey: [`/api/kennels?locationId=${currentLocationId}`] });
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
    
    const serviceType = appointment.type || 'boarding';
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

  // Batch processing helper functions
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
          <p className="text-muted-foreground">Please select a location to view boarding appointments</p>
        </div>
      </div>
    );
  }

  if (appointmentsLoading || kennelsLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="text-muted-foreground">Loading boarding appointments and kennels...</p>
        </div>
      </div>
    );
  }

  const selectedDateAppointments = selectedDate ? getBoardingAppointmentsForDate(selectedDate) : [];

  return (
    <div className="flex h-screen">
      {/* Main Calendar Area */}
      <div className={`${selectedDate ? 'flex-1' : 'w-full'} p-6 space-y-6`}>
        {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Boarding Calendar</h1>
          <p className="text-muted-foreground">
            Manage boarding appointments and kennel assignments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={viewMode} onValueChange={(value: 'calendar' | 'kennels') => setViewMode(value)}>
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
              <SelectItem value="kennels">
                <div className="flex items-center gap-2">
                  <Home className="h-4 w-4" />
                  Kennels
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
            setBoardingModalOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            New Boarding
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search boarding appointments by client name, pet name, phone, or notes..."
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
                appointments={boardingAppointments} 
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
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xl font-bold">
              {format(currentMonth, "MMMM yyyy")}
            </CardTitle>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={previousMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 mb-4">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="h-8 flex items-center justify-center text-sm font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
              {allDays.map((day, dayIdx) => {
                const boardingAppts = getBoardingAppointmentsForDate(day);
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const isToday_ = isToday(day);

                return (
                  <div
                    key={dayIdx}
                    className={`
                      min-h-[120px] p-2 border cursor-pointer transition-colors
                      ${isCurrentMonth ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 text-gray-400'}
                      ${isSelected ? 'ring-2 ring-blue-500' : ''}
                      ${isToday_ ? 'bg-blue-50 border-blue-200' : ''}
                    `}
                    onClick={() => handleDateClick(day)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm ${isToday_ ? 'font-bold text-blue-600' : ''}`}>
                        {format(day, 'd')}
                      </span>
                      <div className="flex items-center gap-1">
                        {boardingAppts.length > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {boardingAppts.length}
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
                            setBoardingModalOpen(true);
                          }}
                          title={`Add appointment for ${format(day, 'MMM d')}`}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {boardingAppts.sort((a, b) => {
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
                      }).slice(0, 3).map((appointment) => {
                        const isOverdue = appointment.endDate && new Date() > new Date(appointment.endDate);
                        return (
                          <div
                            key={appointment.id}
                            className={`text-xs p-1 rounded relative group cursor-pointer hover:shadow-sm ${getAppointmentColor(appointment)} text-white`}
                            style={getAppointmentStyle(appointment)}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDetails(appointment);
                            }}
                          >
                            <div className="font-medium truncate flex items-center gap-1">
                              {appointment.client?.name || appointment.walkInClientName || 'Unknown Client'}
                              {appointment.notes?.includes('Recurring Schedule ID') && (
                                <Repeat className="h-3 w-3 flex-shrink-0" title="Recurring appointment" />
                              )}
                            </div>
                            <div className="truncate">
                              {appointment.pet?.name || appointment.walkInPetName || 'Unknown Pet'}
                              {appointment.walkInPetBreed && appointment.walkInPetName && ` • ${appointment.walkInPetBreed}`}
                              {appointment.pet?.breed && appointment.pet?.name && ` • ${appointment.pet.breed}`}
                            </div>
                            <div className="truncate text-xs opacity-90">
                              {appointment.type}
                            </div>
                            {isOverdue && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="absolute -right-1 -top-1 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLatePickup(appointment);
                                }}
                              >
                                <Clock className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                      {boardingAppts.length > 3 && (
                        <div className="text-xs text-gray-500 text-center">
                          +{boardingAppts.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Date Actions */}
            {selectedDate && (
              <div className="flex items-center gap-2 mt-4 p-4 bg-gray-50 rounded-lg">
                <span className="font-medium">
                  {format(selectedDate, "EEEE, MMMM d, yyyy")}
                </span>
                <div className="flex gap-2 ml-auto">
                  <Button size="sm" onClick={() => handleNewBoardingAppointment(selectedDate)}>
                    <Plus className="h-4 w-4 mr-1" />
                    New Boarding
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleKennelView(selectedDate)}>
                    <Home className="h-4 w-4 mr-1" />
                    View Kennels
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleKennelManagement(selectedDate)}>
                    <Edit3 className="h-4 w-4 mr-1" />
                    Manage Kennels
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {viewMode === 'kennels' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Kennel Overview</CardTitle>
              <p className="text-sm text-muted-foreground">
                View all kennels and their current occupancy
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => handleKennelManagement()}>
                <Edit3 className="h-4 w-4 mr-2" />
                Manage Kennels
              </Button>
              <Button onClick={() => setAddKennelModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Kennel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {kennels.map((kennel: any) => (
                <Card key={kennel.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{kennel.kennelNumber}</CardTitle>
                      <Badge variant={kennel.kennelType === 'large' ? 'default' : kennel.kennelType === 'small' ? 'secondary' : 'outline'}>
                        {kennel.kennelType}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">
                        Capacity: {kennel.maxCapacity} pet(s)
                      </div>
                      {kennel.size && (
                        <div className="text-sm text-muted-foreground">
                          Size: {kennel.size}
                        </div>
                      )}
                      {kennel.dailyRate && (
                        <div className="text-sm font-medium">
                          ${kennel.dailyRate}/day
                        </div>
                      )}
                      <div className="pt-2">
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          Available
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {kennels.length === 0 && (
                <div className="col-span-full text-center py-8">
                  <Home className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No kennels configured</h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Set up your kennels to start managing boarding appointments
                  </p>
                  <Button onClick={() => setAddKennelModalOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Kennel
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      <BoardingAppointmentModal
        open={boardingModalOpen}
        onOpenChange={setBoardingModalOpen}
        selectedDate={selectedDate}
        appointment={selectedAppointment}
      />

      <KennelViewModal
        open={kennelViewOpen}
        onOpenChange={setKennelViewOpen}
        selectedDate={selectedKennelDate}
      />

      <LatePickupBoardingModal
        open={latePickupModalOpen}
        onOpenChange={setLatePickupModalOpen}
        appointment={selectedAppointment}
      />

      <AddKennelModal
        open={addKennelModalOpen}
        onOpenChange={setAddKennelModalOpen}
      />

      <KennelManagementModal
        open={kennelManagementModalOpen}
        onOpenChange={setKennelManagementModalOpen}
        selectedDate={selectedKennelDate}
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
        appointmentType="boarding"
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
          if (currentLocationId) {
            queryClient.invalidateQueries({ queryKey: [`/api/appointments?locationId=${currentLocationId}`] });
            queryClient.invalidateQueries({ queryKey: [`/api/kennels?locationId=${currentLocationId}`] });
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
            queryClient.invalidateQueries({ queryKey: [`/api/kennels?locationId=${currentLocationId}`] });
          }
        }}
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
            <div className="flex gap-2">
              <Button
                onClick={() => handleNewBoardingAppointment(selectedDate)}
                className="flex-1"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Boarding
              </Button>
              <Button
                onClick={() => handleKennelView(selectedDate)}
                variant="outline"
                className="flex-1"
              >
                <Home className="h-4 w-4 mr-2" />
                Kennels
              </Button>
            </div>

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

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-sm text-muted-foreground">
                  Boarding Appointments ({selectedDateAppointments.length})
                </h4>
                <Select value={sortBy} onValueChange={(value: 'time' | 'created' | 'alphabetical' | 'numerical') => setSortBy(value)}>
                  <SelectTrigger className="w-[140px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="time">Sort by Time</SelectItem>
                    <SelectItem value="created">Sort by Created</SelectItem>
                    <SelectItem value="alphabetical">Sort A-Z</SelectItem>
                    <SelectItem value="numerical">Sort by ID</SelectItem>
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
                    <div className="bg-purple-50 p-3 rounded border border-purple-200 mb-4">
                      <p className="text-xs text-purple-700 mb-2 font-medium">Batch Actions Available:</p>
                      <div className="flex flex-wrap gap-1">
                        {batchCheckInGroups.map(([clientKey, appointments]) => {
                          const clientName = appointments[0]?.isWalkIn ? 'Walk-in' : appointments[0]?.client?.name || 'Unknown';
                          const eligibleAppts = appointments.filter(apt => apt.status === 'scheduled' || apt.status === 'late');
                          return eligibleAppts.length > 0 ? (
                            <Button
                              key={`checkin-${clientKey}`}
                              size="sm"
                              variant="outline"
                              className="h-6 px-2 text-xs bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200"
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
                  No boarding appointments for this date
                </p>
              ) : (
                selectedDateAppointments.map((appointment) => (
                  <Card 
                    key={appointment.id} 
                    className="cursor-pointer hover:shadow-md transition-shadow border-l-4"
                    style={{ borderLeftColor: appointment.color || '#7c3aed' }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: appointment.color || '#7c3aed' }}
                          />
                          <div>
                            <p className="font-medium flex items-center gap-2">
                              {appointment.client?.name || appointment.walkInClientName}
                              {appointment.notes?.includes('Recurring Schedule ID') && (
                                <Repeat className="h-4 w-4 flex-shrink-0" title="Recurring appointment" />
                              )}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {appointment.pet?.name || appointment.walkInPetName}
                              {appointment.walkInPetBreed && appointment.walkInPetName && ` • ${appointment.walkInPetBreed}`}
                              {appointment.pet?.breed && appointment.pet?.name && ` • ${appointment.pet.breed}`}
                            </p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(appointment.status)}>
                          {appointment.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      
                      {appointment.endDate && (
                        <div className="text-xs text-muted-foreground mb-2">
                          Until {appointment.endDate}
                        </div>
                      )}

                      {appointment.notes && (
                        <div className="text-xs text-muted-foreground mb-2">
                          Notes: {appointment.notes}
                        </div>
                      )}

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
                        {['checked_in', 'in_progress', 'completed'].includes(appointment.status) && (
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
                        {appointment.endDate && new Date(appointment.endDate) < new Date() && (
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => handleLatePickup(appointment)}
                          >
                            Late Pickup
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