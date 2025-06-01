import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, Plus, CalendarDays, Users, DollarSign, Home, UserPlus, CalendarPlus } from "lucide-react";
import StatsCard from "@/components/stats-card";
import AppointmentCard from "@/components/appointment-card";
import MiniCalendar from "@/components/mini-calendar";
import AppointmentModal from "@/components/appointment-modal";
import ClientModal from "@/components/client-modal";
import MobileTouchInterface from "@/components/mobile-touch-interface";
import { useSwipeNavigation } from "@/hooks/useSwipeNavigation";
import { queryClient } from "@/lib/queryClient";
import { getTodayDate, formatDate } from "@/lib/utils";
import { AppointmentWithDetails, Client } from "@shared/schema";

export default function Dashboard() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | undefined>();
  const [appointmentFilter, setAppointmentFilter] = useState<"all" | "grooming" | "boarding">("all");

  const today = getTodayDate();

  const { data: todayAppointments = [], isLoading: appointmentsLoading } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments", { date: today }],
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: allAppointments = [] } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  // Filter today's appointments
  const filteredAppointments = todayAppointments.filter(appointment => {
    if (appointmentFilter === "all") return true;
    return appointment.type === appointmentFilter;
  });

  // Calculate stats
  const todayCount = todayAppointments.length;
  const activeClients = clients.length;
  const boardingPets = allAppointments.filter(apt => 
    apt.type === "boarding" && apt.status === "scheduled"
  ).length;
  
  // Calculate weekly revenue (mock calculation)
  const weeklyRevenue = allAppointments
    .filter(apt => apt.price && apt.status === "completed")
    .reduce((sum, apt) => sum + parseFloat(apt.price?.replace(/[^0-9.-]+/g, "") || "0"), 0);

  // Get appointment dates for mini calendar
  const appointmentDates = allAppointments.map(apt => apt.date);

  const handleEditAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setAppointmentModalOpen(true);
  };

  const handleNewAppointment = () => {
    setSelectedAppointment(undefined);
    setAppointmentModalOpen(true);
  };

  const handleCloseAppointmentModal = (open: boolean) => {
    setAppointmentModalOpen(open);
    if (!open) {
      setSelectedAppointment(undefined);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Mobile Header */}
      <header className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Dashboard</h2>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">{formatDate(new Date())}</p>
          </div>
          
          {/* Mobile Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Button 
              onClick={handleNewAppointment} 
              className="flex-1 sm:flex-none touch-manipulation h-12 sm:h-10 text-sm sm:text-base"
            >
              <Plus size={18} className="mr-2" />
              <span className="hidden xs:inline">New Appointment</span>
              <span className="xs:hidden">Book</span>
            </Button>
            
            <Button 
              onClick={() => setClientModalOpen(true)}
              variant="outline" 
              className="flex-1 sm:flex-none touch-manipulation h-12 sm:h-10 text-sm sm:text-base"
            >
              <UserPlus size={18} className="mr-2" />
              <span className="hidden xs:inline">Add Client</span>
              <span className="xs:hidden">Client</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Quick Actions - Mobile Only */}
      <div className="lg:hidden mb-6">
        <div className="grid grid-cols-2 gap-3">
          <Button 
            variant="outline" 
            className="h-16 touch-manipulation flex flex-col items-center justify-center gap-1"
            onClick={() => window.location.href = "/calendar"}
          >
            <CalendarDays size={20} />
            <span className="text-xs">Calendar</span>
          </Button>
          
          <Button 
            variant="outline" 
            className="h-16 touch-manipulation flex flex-col items-center justify-center gap-1"
            onClick={() => window.location.href = "/clients"}
          >
            <Users size={20} />
            <span className="text-xs">Clients</span>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
        <StatsCard
          title="Today's Appointments"
          value={todayCount}
          change={{ value: "12%", label: "from yesterday", type: "increase" }}
          icon={CalendarDays}
        />
        <StatsCard
          title="Active Clients"
          value={activeClients}
          change={{ value: "5%", label: "from last month", type: "increase" }}
          icon={Users}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
        />
        <StatsCard
          title="Weekly Revenue"
          value={`$${weeklyRevenue.toFixed(0)}`}
          change={{ value: "8%", label: "from last week", type: "increase" }}
          icon={DollarSign}
          iconColor="text-yellow-600"
          iconBgColor="bg-yellow-100"
        />
        <StatsCard
          title="Boarding Pets"
          value={boardingPets}
          change={{ value: "Currently boarding", label: "", type: "neutral" }}
          icon={Home}
          iconColor="text-purple-600"
          iconBgColor="bg-purple-100"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Today's Schedule */}
        <div className="lg:col-span-2">
          <Card className="border-slate-200">
            <CardHeader className="border-b border-slate-200">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl">Today's Schedule</CardTitle>
                <div className="flex items-center space-x-2">
                  <Button
                    variant={appointmentFilter === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setAppointmentFilter("all")}
                  >
                    All
                  </Button>
                  <Button
                    variant={appointmentFilter === "grooming" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setAppointmentFilter("grooming")}
                  >
                    Grooming
                  </Button>
                  <Button
                    variant={appointmentFilter === "boarding" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setAppointmentFilter("boarding")}
                  >
                    Boarding
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="p-6">
              {appointmentsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="flex items-center space-x-4 p-4">
                        <div className="w-2 h-16 bg-slate-200 rounded-full" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-slate-200 rounded w-1/4" />
                          <div className="h-6 bg-slate-200 rounded w-1/2" />
                          <div className="h-4 bg-slate-200 rounded w-3/4" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredAppointments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500">
                    {appointmentFilter === "all" 
                      ? "No appointments scheduled for today"
                      : `No ${appointmentFilter} appointments for today`
                    }
                  </p>
                  <Button onClick={handleNewAppointment} className="mt-4">
                    Schedule an appointment
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAppointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      onEdit={handleEditAppointment}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full flex items-center space-x-3 justify-start"
                onClick={() => setClientModalOpen(true)}
              >
                <UserPlus size={16} className="text-primary" />
                <span>Add New Client</span>
              </Button>
              <Button
                variant="outline"
                className="w-full flex items-center space-x-3 justify-start"
                onClick={handleNewAppointment}
              >
                <CalendarPlus size={16} className="text-green-600" />
                <span>Schedule Appointment</span>
              </Button>
              <Button
                variant="outline"
                className="w-full flex items-center space-x-3 justify-start"
              >
                <Home size={16} className="text-yellow-600" />
                <span>Boarding Check-out</span>
              </Button>
            </CardContent>
          </Card>

          {/* Mini Calendar */}
          <MiniCalendar appointmentDates={appointmentDates} />

          {/* Recent Clients */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg">Recent Clients</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {clients.slice(0, 3).map((client) => (
                  <div key={client.id} className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
                      <Users size={16} className="text-slate-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{client.name}</p>
                      <p className="text-sm text-slate-500">Recent client</p>
                    </div>
                  </div>
                ))}
                {clients.length === 0 && (
                  <p className="text-slate-500 text-sm">No clients yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Mobile Floating Action Button */}
      <div className="lg:hidden fixed bottom-20 right-4 z-40">
        <Button
          onClick={handleNewAppointment}
          size="lg"
          className="h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 touch-manipulation"
        >
          <Plus size={24} />
        </Button>
      </div>

      {/* Modals */}
      <AppointmentModal
        open={appointmentModalOpen}
        onOpenChange={handleCloseAppointmentModal}
        appointment={selectedAppointment}
        selectedDate={today}
      />

      <ClientModal
        open={clientModalOpen}
        onOpenChange={setClientModalOpen}
      />
    </div>
  );
}
