import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreVertical, Plus, Search, Edit, Trash2, Calendar, CheckCircle, LogIn, LogOut, Clock, DollarSign, Printer, Package } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import AppointmentModal from "@/components/appointment-modal";
import MultiServiceAppointmentModal from "@/components/multi-service-appointment-modal-simple";
import CheckoutModal from "@/components/checkout-modal";
import LateAppointmentModal from "@/components/late-appointment-modal";
import DailyAppointmentsView from "@/components/daily-appointments-view";
import { PrintAppointmentInfo } from "@/components/print-appointment-info";
import { formatDate, formatTime, getTodayDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCurrentLocation } from "@/components/location-context";
import { AppointmentWithDetails } from "@shared/schema";

export default function Appointments() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [multiServiceModalOpen, setMultiServiceModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | undefined>();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkOutModalOpen, setCheckOutModalOpen] = useState(false);
  const [lateAppointmentModalOpen, setLateAppointmentModalOpen] = useState(false);
  const [lateAppointmentType, setLateAppointmentType] = useState<'late' | 'no-show'>('late');
  const [acknowledgedAppointmentIds, setAcknowledgedAppointmentIds] = useState<Set<number>>(new Set());
  const [checkInNotes, setCheckInNotes] = useState("");
  const [healthNotes, setHealthNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [viewMode, setViewMode] = useState<'table' | 'daily'>('table');
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printAppointment, setPrintAppointment] = useState<AppointmentWithDetails | null>(null);
  const [scheduleMoreModalOpen, setScheduleMoreModalOpen] = useState(false);
  const [checkedInAppointment, setCheckedInAppointment] = useState<AppointmentWithDetails | null>(null);
  const { toast } = useToast();

  const { data: appointments = [], isLoading } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  // Listen for schedule appointment events from check-in/checkout modals
  useEffect(() => {
    const handleScheduleAppointment = (event: CustomEvent) => {
      const { clientId, petId } = event.detail;
      // Set the client/pet data and open appointment modal
      setSelectedAppointment(undefined); // Clear selected appointment for new booking
      setAppointmentModalOpen(true);
      // You could pass clientId/petId to the modal if needed
    };

    window.addEventListener('schedule-appointment', handleScheduleAppointment as EventListener);
    
    return () => {
      window.removeEventListener('schedule-appointment', handleScheduleAppointment as EventListener);
    };
  }, []);

  // Check for late appointments
  useEffect(() => {
    // Don't check for late appointments if modal is already open or appointments are loading
    if (lateAppointmentModalOpen || isLoading) return;
    
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    const lateAppointments = appointments.filter(appointment => {
      if (appointment.status !== 'scheduled' || appointment.date !== today) return false;
      
      // Skip if already acknowledged as late (either in DB or in local state)
      if (appointment.lateAcknowledgedAt || acknowledgedAppointmentIds.has(appointment.id)) return false;
      
      // Check if appointment is 15 minutes late
      const appointmentTime = new Date(`${appointment.date}T${appointment.time}`);
      const timeDiff = (now.getTime() - appointmentTime.getTime()) / (1000 * 60); // minutes
      
      return timeDiff > 15;
    });
    
    // Show late appointment modal for the first unacknowledged late appointment
    if (lateAppointments.length > 0) {
      setSelectedAppointment(lateAppointments[0]);
      setLateAppointmentType('late');
      setLateAppointmentModalOpen(true);
    }
  }, [appointments, lateAppointmentModalOpen, isLoading, acknowledgedAppointmentIds]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/appointments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Appointment deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete appointment", variant: "destructive" });
    },
  });

  const checkInMutation = useMutation({
    mutationFn: ({ id, notes, healthNotes, emergencyContact }: { 
      id: number; 
      notes?: string; 
      healthNotes?: string; 
      emergencyContact?: string;
    }) => 
      apiRequest("POST", `/api/appointments/${id}/check-in`, { 
        notes, 
        healthNotes, 
        emergencyContact 
      }),
    onSuccess: async (response) => {
      // Get the updated appointment data from the response
      const updatedAppointment = await response.json();
      
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Pet checked in successfully" });
      setCheckInModalOpen(false);
      setCheckInNotes("");
      setHealthNotes("");
      setEmergencyContact("");
      
      // Open print modal with the updated appointment data
      setPrintAppointment(updatedAppointment);
      setPrintModalOpen(true);
      
      // Store the updated appointment for scheduling more appointments later
      setCheckedInAppointment(updatedAppointment);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to check in", variant: "destructive" });
    },
  });

  const checkOutMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => 
      apiRequest("POST", `/api/appointments/${id}/check-out`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Pet checked out successfully" });
      setCheckOutModalOpen(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to check out", variant: "destructive" });
    },
  });

  const lateAppointmentMutation = useMutation({
    mutationFn: ({ id, type }: { id: number; type: 'late' | 'no-show' }) => 
      apiRequest("POST", `/api/appointments/${id}/acknowledge-late`, { type }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Appointment status updated" });
      setLateAppointmentModalOpen(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update appointment status", variant: "destructive" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => 
      apiRequest("PUT", `/api/appointments/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Status updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    },
  });

  // Filter appointments by search and status (only for table view)
  const filteredAppointments = viewMode === 'table' ? appointments.filter((appointment) => {
    const matchesSearch = !searchTerm || 
      appointment.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.client?.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.pet?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.pet?.breed?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.walkInClientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.walkInPetName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.walkInPetBreed?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" || appointment.status === statusFilter;
    const matchesType = typeFilter === "all" || appointment.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  }) : appointments;

  // Split appointments into today, upcoming, and past
  const today = getTodayDate();
  const todayAppointments = filteredAppointments.filter(app => app.date === today);
  const upcomingAppointments = filteredAppointments.filter(app => app.date > today);
  const pastAppointments = filteredAppointments.filter(app => app.date < today);

  // Sort appointments by date and time
  const sortedTodayAppointments = todayAppointments.sort((a, b) => {
    const timeA = a.time.split(':').map(Number);
    const timeB = b.time.split(':').map(Number);
    return (timeA[0] * 60 + timeA[1]) - (timeB[0] * 60 + timeB[1]);
  });
  
  const sortedUpcomingAppointments = upcomingAppointments.sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);
    return dateA.getTime() - dateB.getTime();
  });
  
  const sortedPastAppointments = pastAppointments.sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);
    return dateB.getTime() - dateA.getTime(); // Most recent first
  });

  const handleNewAppointment = () => {
    setSelectedAppointment(undefined);
    setAppointmentModalOpen(true);
  };

  const handleEditAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentModalOpen(true);
  };

  const handleCloseModal = () => {
    setAppointmentModalOpen(false);
    setSelectedAppointment(undefined);
  };

  const getStatusBadge = (status: string) => {
    const statusColors: { [key: string]: string } = {
      'scheduled': 'bg-blue-100 text-blue-800',
      'checked-in': 'bg-green-100 text-green-800',
      'in-progress': 'bg-yellow-100 text-yellow-800',
      'completed': 'bg-gray-100 text-gray-800',
      'cancelled': 'bg-red-100 text-red-800',
      'no-show': 'bg-red-100 text-red-800',
      'late': 'bg-orange-100 text-orange-800'
    };
    
    return (
      <Badge className={statusColors[status] || 'bg-gray-100 text-gray-800'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-64 mb-8"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Appointments</h2>
          <p className="text-slate-600 mt-1">Manage all your appointments</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={viewMode} onValueChange={(value: 'table' | 'daily') => setViewMode(value)}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="View Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="table">Table View</SelectItem>
              <SelectItem value="daily">Daily View</SelectItem>
            </SelectContent>
          </Select>
          {viewMode === 'daily' && (
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-40"
            />
          )}
          <Button onClick={handleNewAppointment} className="flex items-center space-x-2">
            <Plus size={16} />
            <span>New Appointment</span>
          </Button>
          <Button 
            onClick={() => setMultiServiceModalOpen(true)} 
            variant="outline" 
            className="flex items-center space-x-2"
          >
            <Package size={16} />
            <span>Multi-Service</span>
          </Button>
        </div>
      </header>

      {/* Filters - Only show in table view */}
      {viewMode === 'table' && (
        <Card className="border-slate-200 mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                  <Input
                    placeholder="Search by client, pet, or breed..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="grooming">Grooming</SelectItem>
                  <SelectItem value="boarding">Boarding</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Appointments Display */}
      {viewMode === 'daily' ? (
        <DailyAppointmentsView
          appointments={appointments.filter(app => app.date === selectedDate)}
          selectedDate={selectedDate}
          onViewAppointment={(appointment) => {
            setSelectedAppointment(appointment);
            // View logic
          }}
          onEditAppointment={(appointment) => {
            setSelectedAppointment(appointment);
            setAppointmentModalOpen(true);
          }}
          onDeleteAppointment={(appointment) => {
            setSelectedAppointment(appointment);
            deleteMutation.mutate(appointment.id);
          }}
          onCheckInAppointment={(appointment) => {
            setSelectedAppointment(appointment);
            setCheckInModalOpen(true);
          }}
          onCheckOutAppointment={(appointment) => {
            setSelectedAppointment(appointment);
            setCheckOutModalOpen(true);
          }}
        />
      ) : (
        <>
          {/* Today's Appointments */}
          <Card className="border-slate-200 mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-600" />
                Today's Appointments ({sortedTodayAppointments.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sortedTodayAppointments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500 mb-4">No appointments scheduled for today.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Pet</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedTodayAppointments.map((appointment) => (
                        <TableRow key={appointment.id} className="hover:bg-blue-50">
                          <TableCell>
                            <div className="font-medium text-blue-700">{formatTime(appointment.time)}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {appointment.isWalkIn ? appointment.walkInClientName : appointment.client?.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={appointment.type === "grooming" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}>
                              {appointment.type === "grooming" ? "Grooming" : "Boarding"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(appointment.status)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              {(appointment.status === 'scheduled' || appointment.status === 'late') && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setCheckInModalOpen(true);
                                  }}
                                >
                                  Check In
                                </Button>
                              )}
                              {appointment.status === 'checked-in' && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setCheckOutModalOpen(true);
                                  }}
                                >
                                  Check Out
                                </Button>
                              )}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                  <DropdownMenuItem onClick={() => handleEditAppointment(appointment)}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={() => {
                                      setPrintAppointment(appointment);
                                      setPrintModalOpen(true);
                                    }}
                                  >
                                    <Printer className="h-4 w-4 mr-2" />
                                    Print Info
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={() => deleteMutation.mutate(appointment.id)}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card className="border-slate-200 mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-green-600" />
                Upcoming Appointments ({sortedUpcomingAppointments.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sortedUpcomingAppointments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500 mb-4">
                    {searchTerm || statusFilter !== "all" || typeFilter !== "all"
                      ? "No upcoming appointments found matching your filters."
                      : "No upcoming appointments scheduled."
                    }
                  </p>
                  <Button onClick={handleNewAppointment}>
                    <Plus size={16} className="mr-2" />
                    Schedule Appointment
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Pet</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedUpcomingAppointments.map((appointment) => (
                        <TableRow key={appointment.id} className="hover:bg-green-50">
                          <TableCell>
                            <div>
                              <div className="font-medium text-green-700">{formatDate(appointment.date)}</div>
                              <div className="text-sm text-green-600">{formatTime(appointment.time)}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {appointment.isWalkIn ? appointment.walkInClientName : appointment.client?.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={appointment.type === "grooming" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}>
                              {appointment.type === "grooming" ? "Grooming" : "Boarding"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(appointment.status)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              {(appointment.status === 'scheduled' || appointment.status === 'late') && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setCheckInModalOpen(true);
                                  }}
                                >
                                  Check In
                                </Button>
                              )}
                              {appointment.status === 'checked-in' && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setCheckOutModalOpen(true);
                                  }}
                                >
                                  Check Out
                                </Button>
                              )}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical size={16} />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                  <DropdownMenuItem onClick={() => handleEditAppointment(appointment)}>
                                    <Edit size={14} className="mr-2" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => deleteMutation.mutate(appointment.id)}>
                                    <Trash2 size={14} className="mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Past Appointments */}
          {sortedPastAppointments.length > 0 && (
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-gray-600" />
                  Past Appointments ({sortedPastAppointments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Pet</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedPastAppointments.map((appointment) => (
                        <TableRow key={appointment.id} className="hover:bg-gray-50">
                          <TableCell>
                            <div>
                              <div className="font-medium text-gray-700">{formatDate(appointment.date)}</div>
                              <div className="text-sm text-slate-600">{formatTime(appointment.time)}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-gray-700">
                              {appointment.isWalkIn ? appointment.walkInClientName : appointment.client?.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-gray-700">
                              {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={appointment.type === "grooming" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}>
                              {appointment.type === "grooming" ? "Grooming" : "Boarding"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(appointment.status)}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical size={16} />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                <DropdownMenuItem onClick={() => handleEditAppointment(appointment)}>
                                  <Edit size={14} className="mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Late Appointment Modal */}
      <LateAppointmentModal
        open={lateAppointmentModalOpen}
        onOpenChange={setLateAppointmentModalOpen}
        appointment={selectedAppointment || null}
        notificationType={lateAppointmentType}
        onAcknowledged={(appointmentId) => {
          // Add to acknowledged set to prevent re-triggering
          setAcknowledgedAppointmentIds(prev => new Set(prev.add(appointmentId)));
          // Ensure modal closes
          setLateAppointmentModalOpen(false);
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        open={checkOutModalOpen}
        onOpenChange={setCheckOutModalOpen}
        appointment={selectedAppointment || null}
        onScheduleNext={() => {
          if (selectedAppointment) {
            // Pre-fill the appointment modal with the same client and pet
            setSelectedAppointment(undefined);
            setAppointmentModalOpen(true);
          }
        }}
      />

      <AppointmentModal
        open={appointmentModalOpen}
        onOpenChange={handleCloseModal}
        appointment={selectedAppointment}
      />

      {/* Multi-Service Appointment Modal */}
      <MultiServiceAppointmentModal
        open={multiServiceModalOpen}
        onOpenChange={setMultiServiceModalOpen}
        selectedDate={selectedDate}
        initialTime="10:00"
        onComplete={() => {
          setMultiServiceModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
        }}
      />

      {/* Check-in Modal */}
      <Dialog open={checkInModalOpen} onOpenChange={setCheckInModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Check In Pet</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 max-h-[calc(85vh-120px)] overflow-y-auto pr-1">
            {selectedAppointment && (
              <>
                {/* Appointment Details */}
                <div className="bg-slate-50 p-4 rounded-lg">
                  <h4 className="font-medium text-slate-900 mb-2">
                    {selectedAppointment.isWalkIn ? 
                      selectedAppointment.walkInPetName || 'Walk-in Pet' : 
                      selectedAppointment.pet?.name || 'Unknown Pet'
                    }
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-600">
                        Owner: {selectedAppointment.isWalkIn ? 
                          'Walk-in Customer' : 
                          selectedAppointment.client?.name || 'Unknown Client'
                        }
                      </p>
                      <p className="text-slate-600">Service: {selectedAppointment.type}</p>
                    </div>
                    <div>
                      <p className="text-slate-600">Time: {formatTime(selectedAppointment.time)}</p>
                      <p className="text-slate-600">Duration: {selectedAppointment.duration}</p>
                    </div>
                  </div>
                  {selectedAppointment.price && (
                    <p className="text-sm text-slate-600 mt-2">Price: {selectedAppointment.price}</p>
                  )}
                </div>

                {/* Emergency Contact */}
                <div className="space-y-2">
                  <Label htmlFor="emergency-contact">Emergency Contact (Optional)</Label>
                  <Input
                    id="emergency-contact"
                    placeholder="Emergency contact name and phone number"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                  />
                </div>

                {/* Previous Service Notes */}
                <div className="space-y-2">
                  <Label htmlFor="previous-service-notes">Previous Service Notes</Label>
                  <Textarea
                    id="previous-service-notes"
                    placeholder="Notes from previous appointments, past services, behavioral patterns, etc."
                    value={checkInNotes}
                    onChange={(e) => setCheckInNotes(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>

                {/* Current Service Requirements */}
                <div className="space-y-2">
                  <Label htmlFor="current-service-requirements">Current Service Requirements</Label>
                  <Textarea
                    id="current-service-requirements"
                    placeholder="Specific requirements for today's service: health conditions, medications, behavioral notes, special care instructions..."
                    value={healthNotes}
                    onChange={(e) => setHealthNotes(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>

                {/* Service Confirmation */}
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h5 className="font-medium text-blue-900 mb-2">Service Confirmation</h5>
                  <p className="text-sm text-blue-800">
                    Please confirm the services to be performed: <strong>{selectedAppointment.type}</strong>
                  </p>
                  {selectedAppointment.notes && (
                    <p className="text-sm text-blue-700 mt-2">
                      Original Notes: {selectedAppointment.notes}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
          <DialogFooter className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={() => {
                if (selectedAppointment) {
                  setPrintAppointment(selectedAppointment);
                  setPrintModalOpen(true);
                }
              }}
            >
              <Printer className="w-4 h-4 mr-2" />
              Print Info
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCheckInModalOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => selectedAppointment && checkInMutation.mutate({ 
                  id: selectedAppointment.id, 
                  notes: checkInNotes,
                  healthNotes: healthNotes,
                  emergencyContact: emergencyContact
                })}
                disabled={checkInMutation.isPending}
              >
                {checkInMutation.isPending ? "Checking In..." : "Check In"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Print Modal */}
      {printModalOpen && printAppointment && (
        <PrintAppointmentInfo 
          appointment={printAppointment} 
          onClose={() => {
            setPrintModalOpen(false);
            setPrintAppointment(null);
          }}
          onPrintComplete={() => {
            // Show schedule more appointments modal after print completes
            setScheduleMoreModalOpen(true);
          }}
        />
      )}

      {/* Schedule More Appointments Modal */}
      <Dialog open={scheduleMoreModalOpen} onOpenChange={setScheduleMoreModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Future Appointments?</DialogTitle>
            <DialogDescription>
              Would you like to schedule additional appointments for{" "}
              {checkedInAppointment?.isWalkIn 
                ? checkedInAppointment.walkInClientName 
                : checkedInAppointment?.client?.name
              }?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setScheduleMoreModalOpen(false);
                setCheckedInAppointment(null);
              }}
            >
              No, Thanks
            </Button>
            <Button 
              onClick={() => {
                setScheduleMoreModalOpen(false);
                // Open appointment modal for scheduling new appointment
                if (checkedInAppointment && !checkedInAppointment.isWalkIn) {
                  // For regular clients, create a template appointment with same client/pet
                  const templateAppointment: AppointmentWithDetails = {
                    ...checkedInAppointment,
                    id: 0, // Indicates new appointment
                    date: '',
                    time: '',
                    status: 'scheduled',
                    notes: '',
                    checkedInAt: null,
                    checkedOutAt: null,
                    serviceNotes: null,
                    totalAmount: null
                  };
                  setSelectedAppointment(templateAppointment);
                } else {
                  // For walk-ins or other cases, start fresh
                  setSelectedAppointment(undefined);
                }
                setAppointmentModalOpen(true);
                setCheckedInAppointment(null);
              }}
            >
              Yes, Schedule More
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}