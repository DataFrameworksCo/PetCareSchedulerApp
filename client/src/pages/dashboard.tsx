import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useCurrentLocation } from "@/components/location-context";
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, Plus, CalendarDays, Users, DollarSign, Home, UserPlus, CalendarPlus, Settings, Layout } from "lucide-react";
import StatsCard from "@/components/stats-card";
import AppointmentCard from "@/components/appointment-card";
import MiniCalendar from "@/components/mini-calendar";
import AppointmentModal from "@/components/appointment-modal";
import ClientModal from "@/components/client-modal";
import CheckoutModal from "@/components/checkout-modal";
import DashboardWidget from "@/components/dashboard-widget";
import DashboardCustomizationPanel from "@/components/dashboard-customization-panel";
import MobileTouchInterface from "@/components/mobile-touch-interface";
import { DashboardQuickActions } from "@/components/dashboard-quick-actions";
import { PeriodicReportsWidget } from "@/components/periodic-reports-widget";
import { useSwipeNavigation } from "@/hooks/useSwipeNavigation";
import { useDashboardLayout } from "@/hooks/useDashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { queryClient } from "@/lib/queryClient";
import { getTodayDate, formatDate } from "@/lib/utils";
import { AppointmentWithDetails, Client } from "@shared/schema";

export default function Dashboard() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | undefined>();
  const [appointmentFilter, setAppointmentFilter] = useState<"all" | "grooming" | "boarding">("all");
  const [customizationPanelOpen, setCustomizationPanelOpen] = useState(false);

  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { currentLocationId } = useCurrentLocation();

  const {
    widgets,
    isCustomizing,
    setIsCustomizing,
    updateWidgetOrder,
    toggleWidget,
    removeWidget,
    resizeWidget,
    resetLayout,
    getEnabledWidgets,
  } = useDashboardLayout();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const today = getTodayDate();

  const { data: todayAppointments = [], isLoading: appointmentsLoading } = useQuery<AppointmentWithDetails[]>({
    queryKey: currentLocationId 
      ? [`/api/appointments?date=${today}&locationId=${currentLocationId}`] 
      : [`/api/appointments?date=${today}`],
    enabled: true, // Always enabled since today's appointments are critical for dashboard
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: allAppointments = [] } = useQuery<AppointmentWithDetails[]>({
    queryKey: currentLocationId 
      ? [`/api/appointments?locationId=${currentLocationId}`] 
      : ["/api/appointments"],
    enabled: true, // Always enabled for stats calculations
  });

  // Filter today's appointments
  const filteredAppointments = todayAppointments.filter(appointment => {
    if (appointmentFilter === "all") return true;
    return appointment.type === appointmentFilter;
  });

  // Calculate stats
  const todayCount = todayAppointments.length;
  const activeClients = clients.length;
  
  // Calculate boarding pets currently checked in or scheduled for today
  const boardingPets = allAppointments.filter(apt => 
    apt.type === "boarding" && (apt.status === "checked-in" || (apt.status === "scheduled" && apt.date === today))
  ).length;
  
  // Calculate weekly revenue from completed appointments in the last 7 days
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const oneWeekAgoStr = oneWeekAgo.toISOString().split('T')[0];
  
  const weeklyRevenue = allAppointments
    .filter(apt => apt.price && apt.status === "completed" && apt.date >= oneWeekAgoStr && apt.date <= today)
    .reduce((sum, apt) => sum + parseFloat(apt.price?.replace(/[^0-9.-]+/g, "") || "0"), 0);
  
  // Calculate scheduled vs completed for today
  const scheduledToday = todayAppointments.filter(apt => apt.status === "scheduled").length;
  const completedToday = todayAppointments.filter(apt => apt.status === "completed" || apt.status === "checked-out").length;
  const checkedInToday = todayAppointments.filter(apt => apt.status === "checked-in").length;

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

  const handleCheckoutAppointment = (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setCheckoutModalOpen(true);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      updateWidgetOrder(active.id as string, over.id as string);
    }
  };

  const renderWidget = (widget: any) => {
    const content = (() => {
      switch (widget.type) {
        case "stats":
          return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="Today's Appointments"
                value={todayCount}
                change={{ 
                  value: completedToday > 0 ? `${completedToday} done` : scheduledToday > 0 ? `${scheduledToday} scheduled` : "No appointments", 
                  label: checkedInToday > 0 ? `${checkedInToday} checked in` : "", 
                  type: completedToday > 0 ? "increase" : "neutral" 
                }}
                icon={CalendarDays}
              />
              <StatsCard
                title="Active Clients"
                value={activeClients}
                change={{ value: `${activeClients} total`, label: "registered clients", type: "neutral" }}
                icon={Users}
                iconColor="text-green-600"
                iconBgColor="bg-green-100"
              />
              <StatsCard
                title="Weekly Revenue"
                value={`$${weeklyRevenue.toFixed(0)}`}
                change={{ value: "Last 7 days", label: "completed appointments", type: weeklyRevenue > 0 ? "increase" : "neutral" }}
                icon={DollarSign}
                iconColor="text-yellow-600"
                iconBgColor="bg-yellow-100"
              />
              <StatsCard
                title="Boarding Pets"
                value={boardingPets}
                change={{ value: boardingPets > 0 ? "Currently boarding" : "No pets", label: "", type: boardingPets > 0 ? "increase" : "neutral" }}
                icon={Home}
                iconColor="text-purple-600"
                iconBgColor="bg-purple-100"
              />
            </div>
          );

        case "schedule":
          return (
            <div>
              <div className="flex items-center justify-between mb-4">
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
                      onCheckout={handleCheckoutAppointment}
                    />
                  ))}
                </div>
              )}
            </div>
          );

        case "quick-actions":
          return user ? <DashboardQuickActions userId={user.id} /> : null;

        case "periodic-reports":
          return <PeriodicReportsWidget />;

        case "calendar":
          return <MiniCalendar appointmentDates={appointmentDates} />;

        case "recent-clients":
          return (
            <div className="space-y-3 overflow-hidden">
              {clients.slice(0, 3).map((client) => (
                <div key={client.id} className="flex items-center space-x-3 overflow-hidden">
                  <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0">
                    <Users size={16} className="text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 truncate">{client.name}</p>
                    <p className="text-sm text-slate-500 truncate">Recent client</p>
                  </div>
                </div>
              ))}
              {clients.length === 0 && (
                <p className="text-slate-500 text-sm">No clients yet</p>
              )}
            </div>
          );

        case "notifications":
          return (
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                <Bell size={16} className="text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Upcoming Appointment</p>
                  <p className="text-xs text-blue-700">Max's grooming at 2:00 PM</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                <Home size={16} className="text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-900">Boarding Check-in</p>
                  <p className="text-xs text-green-700">Luna arriving tomorrow</p>
                </div>
              </div>
            </div>
          );

        case "revenue-chart":
          return (
            <div className="text-center py-8">
              <DollarSign size={48} className="mx-auto mb-4 text-slate-400" />
              <p className="text-slate-500">Revenue chart coming soon</p>
              <p className="text-sm text-slate-400">Weekly revenue: ${weeklyRevenue.toFixed(2)}</p>
            </div>
          );

        default:
          return <div>Unknown widget type</div>;
      }
    })();

    return (
      <DashboardWidget
        key={widget.id}
        id={widget.id}
        title={widget.title}
        isCustomizing={isCustomizing}
        size={widget.size}
        onRemove={removeWidget}
        onResize={resizeWidget}
        className={widget.size === "large" ? "col-span-full" : widget.size === "medium" ? "md:col-span-1" : ""}
      >
        {content}
      </DashboardWidget>
    );
  };

  const enabledWidgets = getEnabledWidgets();

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Dashboard Header */}
      <header className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Dashboard</h2>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">{formatDate(new Date())}</p>
          </div>
          
          {/* Dashboard Controls */}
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
              onClick={() => navigate('/clients?action=add')}
              variant="outline" 
              className="flex-1 sm:flex-none touch-manipulation h-12 sm:h-10 text-sm sm:text-base"
            >
              <UserPlus size={18} className="mr-2" />
              <span className="hidden xs:inline">Add Client</span>
              <span className="xs:hidden">Client</span>
            </Button>

            <Button
              variant="outline"
              onClick={() => setCustomizationPanelOpen(true)}
              className="hidden sm:flex items-center gap-2"
            >
              <Settings size={16} />
              Customize
            </Button>

            <Button
              variant={isCustomizing ? "default" : "outline"}
              onClick={() => setIsCustomizing(!isCustomizing)}
              className="hidden sm:flex items-center gap-2"
            >
              <Layout size={16} />
              {isCustomizing ? "Done" : "Layout"}
            </Button>
          </div>
        </div>
      </header>

      {/* Customization Mode Banner */}
      {isCustomizing && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Layout size={20} className="text-blue-600" />
              <div>
                <p className="font-medium text-blue-900">Customization Mode</p>
                <p className="text-sm text-blue-700">Drag widgets to reorder them, or use the settings to manage widgets</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCustomizationPanelOpen(true)}
              >
                <Settings size={14} className="mr-1" />
                Settings
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsCustomizing(false)}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Drag and Drop Dashboard Layout */}
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext 
          items={enabledWidgets.map(w => w.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-min">
            {enabledWidgets.map((widget) => renderWidget(widget))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Empty State */}
      {enabledWidgets.length === 0 && (
        <div className="text-center py-12">
          <Layout size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No Widgets Enabled</h3>
          <p className="text-slate-600 mb-4">
            Enable some widgets to customize your dashboard experience
          </p>
          <Button onClick={() => setCustomizationPanelOpen(true)}>
            <Settings size={16} className="mr-2" />
            Customize Dashboard
          </Button>
        </div>
      )}

      {/* Customization Panel */}
      <DashboardCustomizationPanel
        open={customizationPanelOpen}
        onOpenChange={setCustomizationPanelOpen}
        widgets={widgets}
        onToggleWidget={toggleWidget}
        onResetLayout={resetLayout}
      />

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
        mode="view"
      />

      <ClientModal
        open={clientModalOpen}
        onOpenChange={setClientModalOpen}
      />

      <CheckoutModal
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        appointment={selectedAppointment}
      />
    </div>
  );
}
