import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreVertical, Plus, Search, Edit, Trash2, Calendar, CheckCircle, LogIn, LogOut, Clock, DollarSign, Printer } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import AppointmentModal from "@/components/appointment-modal";
import CheckoutModal from "@/components/checkout-modal";
import LateAppointmentModal from "@/components/late-appointment-modal";
import DailyAppointmentsView from "@/components/daily-appointments-view";
import { formatDate, formatTime, getTodayDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AppointmentWithDetails } from "@shared/schema";

export default function Appointments() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | undefined>();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkOutModalOpen, setCheckOutModalOpen] = useState(false);
  const [lateAppointmentModalOpen, setLateAppointmentModalOpen] = useState(false);
  const [lateAppointmentType, setLateAppointmentType] = useState<'late' | 'no-show'>('late');
  const [checkInNotes, setCheckInNotes] = useState("");
  const [viewMode, setViewMode] = useState<'table' | 'daily'>('table');
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const { toast } = useToast();

  const { data: appointments = [], isLoading } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  // Check for late appointments
  useEffect(() => {
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
    const today = now.toISOString().split('T')[0];
    
    const lateAppointments = appointments.filter(appointment => {
      if (appointment.status !== 'scheduled' || appointment.date !== today) return false;
      
      // Check if appointment is 15 minutes late
      const appointmentTime = new Date(`${appointment.date}T${appointment.time}`);
      const timeDiff = (now.getTime() - appointmentTime.getTime()) / (1000 * 60); // minutes
      
      return timeDiff > 15 && !appointment.lateAcknowledgedAt;
    });
    
    // Show late appointment modal for the first unacknowledged late appointment
    if (lateAppointments.length > 0 && !lateAppointmentModalOpen) {
      setSelectedAppointment(lateAppointments[0]);
      setLateAppointmentType('late');
      setLateAppointmentModalOpen(true);
    }
  }, [appointments, lateAppointmentModalOpen]);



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
    mutationFn: ({ id, notes }: { id: number; notes?: string }) => 
      apiRequest("POST", `/api/appointments/${id}/check-in`, { notes }),
    onSuccess: (updatedAppointment) => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Pet checked in successfully" });
      setCheckInModalOpen(false);
      setCheckInNotes("");
      
      // Auto-generate check-in receipt
      if (selectedAppointment) {
        const appointmentWithUpdatedStatus = { ...selectedAppointment, status: "checked-in", notes: checkInNotes };
        setTimeout(() => {
          handlePrintReport(appointmentWithUpdatedStatus, 'check-in');
        }, 500);
      }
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

  const handleEditAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentModalOpen(true);
  };

  const handleDeleteAppointment = async (appointment: AppointmentWithDetails) => {
    const clientName = appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client';
    if (confirm(`Are you sure you want to delete the appointment for ${clientName}?`)) {
      deleteMutation.mutate(appointment.id);
    }
  };

  const handleCheckIn = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setCheckInModalOpen(true);
  };

  const handleCheckOut = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setCheckOutModalOpen(true);
  };

  const handleStatusChange = (appointment: AppointmentWithDetails, newStatus: string) => {
    statusMutation.mutate({ id: appointment.id, status: newStatus });
  };

  const generateAppointmentReport = (appointment: AppointmentWithDetails, type: 'check-in' | 'summary') => {
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) return;

    const currentDate = new Date().toLocaleDateString();
    const currentTime = new Date().toLocaleTimeString();

    const reportContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${type === 'check-in' ? 'Check-in Receipt' : 'Appointment Summary'} - ${appointment.pet.name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
            .company-name { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
            .report-type { font-size: 18px; color: #666; }
            .section { margin: 20px 0; }
            .section-title { font-size: 16px; font-weight: bold; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
            .info-row { display: flex; justify-content: space-between; margin: 8px 0; }
            .label { font-weight: bold; }
            .value { color: #333; }
            .status-badge { padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
            .status-completed { background-color: #dcfce7; color: #166534; }
            .status-checked-in { background-color: #fef3c7; color: #92400e; }
            .status-scheduled { background-color: #dbeafe; color: #1e40af; }
            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; border-top: 1px solid #ccc; padding-top: 20px; }
            .notes-section { background-color: #f9fafb; padding: 15px; border-radius: 5px; margin: 15px 0; }
            @media print { 
              body { margin: 20px; } 
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">Pet Care Management System</div>
            <div class="report-type">${type === 'check-in' ? 'Check-in Receipt' : 'Appointment Summary Report'}</div>
          </div>

          <div class="section">
            <div class="section-title">Appointment Information</div>
            <div class="info-row">
              <span class="label">Appointment Date:</span>
              <span class="value">${formatDate(appointment.date)}</span>
            </div>
            <div class="info-row">
              <span class="label">Time:</span>
              <span class="value">${formatTime(appointment.time)}</span>
            </div>
            <div class="info-row">
              <span class="label">Service Type:</span>
              <span class="value">${appointment.type === 'grooming' ? 'Grooming' : 'Boarding'}</span>
            </div>
            <div class="info-row">
              <span class="label">Duration:</span>
              <span class="value">${appointment.duration}</span>
            </div>
            <div class="info-row">
              <span class="label">Location:</span>
              <span class="value">${appointment.location.name}</span>
            </div>
            <div class="info-row">
              <span class="label">Status:</span>
              <span class="value">
                <span class="status-badge status-${appointment.status.replace(' ', '-')}">${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}</span>
              </span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Client Information</div>
            <div class="info-row">
              <span class="label">Owner Name:</span>
              <span class="value">${appointment.client.name}</span>
            </div>
            <div class="info-row">
              <span class="label">Phone:</span>
              <span class="value">${appointment.client.phone}</span>
            </div>
            ${appointment.client.email ? `
            <div class="info-row">
              <span class="label">Email:</span>
              <span class="value">${appointment.client.email}</span>
            </div>
            ` : ''}
          </div>

          <div class="section">
            <div class="section-title">Pet Information</div>
            <div class="info-row">
              <span class="label">Pet Name:</span>
              <span class="value">${appointment.pet.name}</span>
            </div>
            <div class="info-row">
              <span class="label">Breed:</span>
              <span class="value">${appointment.pet.breed}</span>
            </div>
            <div class="info-row">
              <span class="label">Age:</span>
              <span class="value">${appointment.pet.age} years</span>
            </div>
            <div class="info-row">
              <span class="label">Weight:</span>
              <span class="value">${appointment.pet.weight} lbs</span>
            </div>
          </div>

          ${type === 'summary' && appointment.status === 'completed' ? `
          <div class="section">
            <div class="section-title">Service & Payment Information</div>
            ${appointment.totalAmount ? `
            <div class="info-row">
              <span class="label">Total Amount:</span>
              <span class="value">$${appointment.totalAmount}</span>
            </div>
            ` : ''}
            ${appointment.paymentMethod ? `
            <div class="info-row">
              <span class="label">Payment Method:</span>
              <span class="value">${appointment.paymentMethod}</span>
            </div>
            ` : ''}
            ${appointment.paymentStatus ? `
            <div class="info-row">
              <span class="label">Payment Status:</span>
              <span class="value">
                <span class="status-badge status-${appointment.paymentStatus}">${appointment.paymentStatus.charAt(0).toUpperCase() + appointment.paymentStatus.slice(1)}</span>
              </span>
            </div>
            ` : ''}
            ${appointment.checkedInAt ? `
            <div class="info-row">
              <span class="label">Checked In:</span>
              <span class="value">${new Date(appointment.checkedInAt).toLocaleString()}</span>
            </div>
            ` : ''}
            ${appointment.checkedOutAt ? `
            <div class="info-row">
              <span class="label">Checked Out:</span>
              <span class="value">${new Date(appointment.checkedOutAt).toLocaleString()}</span>
            </div>
            ` : ''}
          </div>
          ` : ''}

          ${appointment.notes || appointment.serviceNotes ? `
          <div class="section">
            <div class="section-title">Notes</div>
            <div class="notes-section">
              ${appointment.notes ? `<p><strong>Check-in Notes:</strong> ${appointment.notes}</p>` : ''}
              ${appointment.serviceNotes ? `<p><strong>Service Notes:</strong> ${appointment.serviceNotes}</p>` : ''}
            </div>
          </div>
          ` : ''}

          <div class="footer">
            <p>Report generated on ${currentDate} at ${currentTime}</p>
            <p>Thank you for choosing our pet care services!</p>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;

    reportWindow.document.write(reportContent);
    reportWindow.document.close();
  };

  const handlePrintReport = (appointment: AppointmentWithDetails, type: 'check-in' | 'summary') => {
    generateAppointmentReport(appointment, type);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      "scheduled": { variant: "secondary", color: "bg-blue-100 text-blue-800" },
      "checked-in": { variant: "default", color: "bg-yellow-100 text-yellow-800" },
      "in-progress": { variant: "default", color: "bg-orange-100 text-orange-800" },
      "completed": { variant: "default", color: "bg-green-100 text-green-800" },
      "cancelled": { variant: "destructive", color: "bg-red-100 text-red-800" },
      "no-show": { variant: "destructive", color: "bg-gray-100 text-gray-800" }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.scheduled;
    return (
      <Badge className={config.color}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const handleNewAppointment = () => {
    setSelectedAppointment(undefined);
    setAppointmentModalOpen(true);
  };

  const handleCloseModal = (open: boolean) => {
    setAppointmentModalOpen(open);
    if (!open) {
      setSelectedAppointment(undefined);
    }
  };

  // Separate current and past appointments
  const currentAppointments = appointments.filter(appointment => 
    appointment.status !== "completed" && appointment.status !== "cancelled"
  );
  
  const pastAppointments = appointments.filter(appointment => 
    appointment.status === "completed" || appointment.status === "cancelled"
  );



  // Filter current appointments
  const filteredCurrentAppointments = currentAppointments.filter(appointment => {
    const matchesSearch = searchTerm === "" || 
      (appointment.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.pet?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.pet?.breed?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.walkInPetName?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.walkInPetBreed?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
    
    const matchesStatus = statusFilter === "all" || appointment.status === statusFilter;
    const matchesType = typeFilter === "all" || appointment.type === typeFilter;
    

    
    return matchesSearch && matchesStatus && matchesType;
  });



  // Filter past appointments
  const filteredPastAppointments = pastAppointments.filter(appointment => {
    const matchesSearch = searchTerm === "" ||
      (appointment.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.pet?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.pet?.breed?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.walkInPetName?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (appointment.walkInPetBreed?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
    
    const matchesStatus = statusFilter === "all" || appointment.status === statusFilter;
    const matchesType = typeFilter === "all" || appointment.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  // Sort appointments by date and time
  const sortedCurrentAppointments = filteredCurrentAppointments.sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);
    return dateA.getTime() - dateB.getTime(); // Upcoming first
  });

  const sortedPastAppointments = filteredPastAppointments.sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);
    return dateB.getTime() - dateA.getTime(); // Most recent first
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "grooming":
        return "bg-primary text-white";
      case "boarding":
        return "bg-green-600 text-white";
      default:
        return "bg-slate-600 text-white";
    }
  };

  const getAppointmentColorStyling = (appointment: AppointmentWithDetails) => {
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
    const lightBackground = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.1)`;
    
    return {
      borderLeft: `4px solid ${appointmentColor}`,
      backgroundColor: lightBackground
    };
  };

  // Calculate stats
  const todayAppointments = appointments.filter(apt => apt.date === getTodayDate()).length;
  const upcomingAppointments = appointments.filter(apt => 
    apt.status === "scheduled" && apt.date >= getTodayDate()
  ).length;
  const completedThisWeek = appointments.filter(apt => {
    const appointmentDate = new Date(apt.date);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return apt.status === "completed" && appointmentDate >= weekAgo;
  }).length;

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-1/4" />
          <div className="h-96 bg-slate-200 rounded" />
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
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-slate-900">{todayAppointments}</div>
                <p className="text-slate-600">Today's Appointments</p>
              </div>
              <Calendar className="text-primary" size={24} />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-slate-900">{upcomingAppointments}</div>
                <p className="text-slate-600">Upcoming</p>
              </div>
              <Calendar className="text-green-600" size={24} />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-slate-900">{completedThisWeek}</div>
                <p className="text-slate-600">Completed This Week</p>
              </div>
              <Calendar className="text-purple-600" size={24} />
            </div>
          </CardContent>
        </Card>
      </div>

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
          {/* Current Appointments Table */}
          <Card className="border-slate-200 mb-8">
            <CardHeader>
              <CardTitle>
                Current Appointments ({filteredCurrentAppointments.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
          {sortedCurrentAppointments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-500 mb-4">
                {searchTerm || statusFilter !== "all" || typeFilter !== "all"
                  ? "No current appointments found matching your filters."
                  : "No appointments scheduled yet."
                }
              </p>
              <Button onClick={handleNewAppointment}>
                <Plus size={16} className="mr-2" />
                Schedule First Appointment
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
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedCurrentAppointments.map((appointment) => (
                    <TableRow 
                      key={appointment.id} 
                      className="hover:opacity-90 transition-opacity"
                      style={getAppointmentColorStyling(appointment)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">{formatDate(appointment.date)}</div>
                          <div className="text-sm text-slate-600">{formatTime(appointment.time)}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
                          </div>
                          <div className="text-sm text-slate-600">
                            {appointment.isWalkIn ? 
                              appointment.walkInContactNumber || 'Not provided' : 
                              appointment.client?.phone || 'Not provided'
                            }
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {appointment.isWalkIn ? 
                              appointment.walkinPetName || 'Walk-in Pet' : 
                              appointment.pet?.name || 'Unknown Pet'
                            }
                          </div>
                          <div className="text-sm text-slate-600">
                            {appointment.isWalkIn ? 
                              appointment.walkinPetBreed || 'Not specified' : 
                              appointment.pet?.breed || 'Not specified'
                            }
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={appointment.type === "grooming" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}>
                          {appointment.type === "grooming" ? "Grooming" : "Boarding"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{appointment.duration}</TableCell>
                      <TableCell>
                        {getStatusBadge(appointment.status)}
                      </TableCell>
                      <TableCell className="font-medium">{appointment.price || "—"}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {/* Status-based action buttons */}
                          {appointment.status === "scheduled" && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleCheckIn(appointment)}
                              className="text-green-700 border-green-200 hover:bg-green-50"
                            >
                              <LogIn size={14} className="mr-1" />
                              Check In
                            </Button>
                          )}
                          
                          {(appointment.status === "checked-in" || appointment.status === "in-progress") && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleCheckOut(appointment)}
                              className="text-blue-700 border-blue-200 hover:bg-blue-50"
                            >
                              <LogOut size={14} className="mr-1" />
                              Check Out
                            </Button>
                          )}
                          
                          {appointment.status === "checked-in" && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleStatusChange(appointment, "in-progress")}
                              className="text-orange-700 border-orange-200 hover:bg-orange-50"
                            >
                              <Clock size={14} className="mr-1" />
                              Start Service
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreVertical size={16} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditAppointment(appointment)}>
                                <Edit size={14} className="mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handlePrintReport(appointment, 'check-in')}>
                                <Printer size={14} className="mr-2" />
                                Print Receipt
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleDeleteAppointment(appointment)}
                                className="text-red-600"
                              >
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

      {/* Past Appointments Table */}
      {sortedPastAppointments.length > 0 && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle>
              Past Appointments ({filteredPastAppointments.length})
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
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedPastAppointments.map((appointment) => (
                    <TableRow 
                      key={appointment.id} 
                      className="hover:opacity-90 transition-opacity"
                      style={getAppointmentColorStyling(appointment)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">{formatDate(appointment.date)}</div>
                          <div className="text-sm text-slate-600">{formatTime(appointment.time)}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {appointment.isWalkIn ? 'Walk-in Customer' : appointment.client?.name || 'Unknown Client'}
                          </div>
                          <div className="text-sm text-slate-600">
                            {appointment.isWalkIn ? 
                              appointment.walkInContactNumber || 'Not provided' : 
                              appointment.client?.phone || 'Not provided'
                            }
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {appointment.isWalkIn ? 
                              appointment.walkInPetName || 'Walk-in Pet' : 
                              appointment.pet?.name || 'Unknown Pet'
                            }
                          </div>
                          <div className="text-sm text-slate-600">
                            {appointment.isWalkIn ? 
                              appointment.walkInPetBreed || 'Not specified' : 
                              appointment.pet?.breed || 'Not specified'
                            }
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={appointment.type === "grooming" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}>
                          {appointment.type === "grooming" ? "Grooming" : "Boarding"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{appointment.duration}</TableCell>
                      <TableCell>
                        {getStatusBadge(appointment.status)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {appointment.totalAmount ? `$${appointment.totalAmount}` : "—"}
                      </TableCell>
                      <TableCell>
                        {appointment.paymentStatus && (
                          <Badge className={
                            appointment.paymentStatus === "paid" 
                              ? "bg-green-100 text-green-800" 
                              : appointment.paymentStatus === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-orange-100 text-orange-800"
                          }>
                            {appointment.paymentStatus}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditAppointment(appointment)}>
                              <Edit size={14} className="mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePrintReport(appointment, 'summary')}>
                              <Printer size={14} className="mr-2" />
                              Print Report
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
        </>
      )}

      {/* Late Appointment Modal */}
      <LateAppointmentModal
        open={lateAppointmentModalOpen}
        onOpenChange={setLateAppointmentModalOpen}
        appointment={selectedAppointment}
        type={lateAppointmentType}
        onAcknowledge={(type) => {
          if (selectedAppointment) {
            lateAppointmentMutation.mutate({ 
              id: selectedAppointment.id, 
              type: type
            });
          }
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        open={checkOutModalOpen}
        onOpenChange={setCheckOutModalOpen}
        appointment={selectedAppointment}
        onCheckout={(data) => {
          if (selectedAppointment) {
            checkOutMutation.mutate({ id: selectedAppointment.id, data });
          }
        }}
      />

      <AppointmentModal
        open={appointmentModalOpen}
        onOpenChange={handleCloseModal}
        appointment={selectedAppointment}
      />

      {/* Check-in Modal */}
      <Dialog open={checkInModalOpen} onOpenChange={setCheckInModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Check In Pet</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedAppointment && (
              <div className="bg-slate-50 p-4 rounded-lg">
                <h4 className="font-medium text-slate-900">
                  {selectedAppointment.isWalkIn ? 
                    selectedAppointment.walkInPetName || 'Walk-in Pet' : 
                    selectedAppointment.pet?.name || 'Unknown Pet'
                  }
                </h4>
                <p className="text-sm text-slate-600">
                  Owner: {selectedAppointment.isWalkIn ? 
                    'Walk-in Customer' : 
                    selectedAppointment.client?.name || 'Unknown Client'
                  }
                </p>
                <p className="text-sm text-slate-600">Service: {selectedAppointment.type}</p>
                <p className="text-sm text-slate-600">Time: {formatTime(selectedAppointment.time)}</p>
              </div>
            )}
            <div>
              <Label htmlFor="check-in-notes">Notes (Optional)</Label>
              <Textarea
                id="check-in-notes"
                placeholder="Any special instructions or observations..."
                value={checkInNotes}
                onChange={(e) => setCheckInNotes(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckInModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => selectedAppointment && checkInMutation.mutate({ 
                id: selectedAppointment.id, 
                notes: checkInNotes 
              })}
              disabled={checkInMutation.isPending}
            >
              {checkInMutation.isPending ? "Checking In..." : "Check In"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


    </div>
  );
}
