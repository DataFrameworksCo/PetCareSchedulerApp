import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Calendar, Clock, Plus, Settings, Trash2, Play, Pause, User, Heart, RefreshCw, MapPin, Archive, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { RecurringAppointment, Client, Pet as PetType, Location } from "@shared/schema";
import CreateRecurringScheduleModal from "@/components/create-recurring-schedule-modal";

type RecurringScheduleWithDetails = RecurringAppointment & {
  client: Client;
  pet: PetType;
  location?: Location;
};

export default function RecurringSchedulesPage() {
  const { toast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] = useState<RecurringScheduleWithDetails | null>(null);
  const [deleteWithAppointments, setDeleteWithAppointments] = useState(false);

  const { data: schedules, isLoading } = useQuery<RecurringScheduleWithDetails[]>({
    queryKey: ["/api/recurring-schedules"],
  });

  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const toggleScheduleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await apiRequest("PATCH", `/api/recurring-schedules/${id}`, { isActive });
      return response.json();
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"], refetchType: 'active' });
      await queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/appointments');
        },
        refetchType: 'active'
      });
      toast({
        title: variables.isActive ? "Schedule resumed" : "Schedule paused",
        description: variables.isActive 
          ? "Recurring schedule resumed and appointments have been generated." 
          : "Recurring schedule paused and future appointments removed.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating schedule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: async ({ id, deleteAppointments }: { id: number; deleteAppointments: boolean }) => {
      const url = deleteAppointments 
        ? `/api/recurring-schedules/${id}?deleteAppointments=true`
        : `/api/recurring-schedules/${id}`;
      await apiRequest("DELETE", url);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"], refetchType: 'active' });
      await queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/appointments');
        },
        refetchType: 'active'
      });
      setDeleteDialogOpen(false);
      setScheduleToDelete(null);
      toast({
        title: "Schedule deleted",
        description: "Recurring schedule deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting schedule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const archiveScheduleMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("PATCH", `/api/recurring-schedules/${id}`, { isActive: false, archived: true });
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"], refetchType: 'active' });
      await queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/appointments');
        },
        refetchType: 'active'
      });
      toast({
        title: "Schedule archived",
        description: "Recurring schedule has been archived and future appointments removed.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error archiving schedule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (schedule: RecurringScheduleWithDetails) => {
    setScheduleToDelete(schedule);
    setDeleteWithAppointments(false);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (scheduleToDelete) {
      deleteScheduleMutation.mutate({ 
        id: scheduleToDelete.id, 
        deleteAppointments: deleteWithAppointments 
      });
    }
  };

  const getLocationName = (schedule: RecurringScheduleWithDetails) => {
    // First try to use the location object from the schedule
    if (schedule.location?.name) {
      return schedule.location.name;
    }
    // Fall back to lookup from locations list
    if (!schedule.locationId) return "No location";
    const location = locations.find(l => l.id === schedule.locationId);
    return location?.name || "Unknown location";
  };

  const processSchedulesMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/recurring-schedules/process");
      return response.json();
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/appointments');
        },
        refetchType: 'active'
      });
      await queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"], refetchType: 'active' });
      toast({
        title: "Schedules processed successfully",
        description: `Created ${data.created} new appointments, updated ${data.updated} schedules.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error processing schedules",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case "weekly": return "Every week";
      case "biweekly": return "Every 2 weeks";
      case "monthly": return "Every month";
      case "quarterly": return "Every 3 months";
      default: return frequency;
    }
  };

  const getDayName = (dayOfWeek: number) => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[dayOfWeek];
  };

  const getServiceTypeColor = (serviceTemplateId: number | null) => {
    // For now, use a default color since we don't have service type directly
    return "bg-blue-100 text-blue-800";
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recurring Schedules</h1>
          <p className="text-muted-foreground">
            Manage automatic appointment scheduling for regular clients
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => processSchedulesMutation.mutate()}
            disabled={processSchedulesMutation.isPending}
            data-testid="button-process-schedules"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${processSchedulesMutation.isPending ? 'animate-spin' : ''}`} />
            {processSchedulesMutation.isPending ? 'Processing...' : 'Process Schedules'}
          </Button>
          <Button onClick={() => setShowCreateModal(true)} data-testid="button-create-schedule">
            <Plus className="h-4 w-4 mr-2" />
            Create Schedule
          </Button>
        </div>
      </div>

      {schedules?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No recurring schedules</h3>
            <p className="text-muted-foreground text-center mb-4">
              Set up recurring schedules to automatically book appointments for regular clients
            </p>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Schedule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {schedules?.map((schedule) => (
            <Card key={schedule.id} className={`${!schedule.isActive ? 'opacity-60' : ''}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {schedule.client.name}
                      <span className="text-muted-foreground">•</span>
                      <Heart className="h-4 w-4" />
                      {schedule.pet.name}
                    </CardTitle>
                    <CardDescription>
                      {schedule.pet.breed} • {getFrequencyLabel(schedule.frequency)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getServiceTypeColor(schedule.serviceTemplateId)}>
                      Recurring Service
                    </Badge>
                    <Badge variant={schedule.isActive ? "default" : "secondary"}>
                      {schedule.isActive ? "Active" : "Paused"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{getLocationName(schedule)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      {schedule.dayOfWeek !== null && schedule.dayOfWeek !== undefined ? getDayName(schedule.dayOfWeek) : "Flexible"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{schedule.preferredTime || "TBD"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{getFrequencyLabel(schedule.frequency)}</span>
                  </div>
                </div>

                {schedule.nextScheduledDate && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                    <p className="text-sm font-medium text-blue-900">Next Booking</p>
                    <p className="text-sm text-blue-700">
                      {new Date(schedule.nextScheduledDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    Started: {schedule.startDate}
                    {schedule.lastBooked && (
                      <span> • Last booked: {new Date(schedule.lastBooked).toLocaleDateString()}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleScheduleMutation.mutate({
                        id: schedule.id,
                        isActive: !schedule.isActive
                      })}
                      disabled={toggleScheduleMutation.isPending}
                    >
                      {schedule.isActive ? (
                        <>
                          <Pause className="h-4 w-4 mr-1" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-1" />
                          Resume
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(schedule)}
                      disabled={deleteScheduleMutation.isPending}
                      data-testid={`button-delete-schedule-${schedule.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Schedule Modal */}
      <CreateRecurringScheduleModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this recurring schedule?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                This will permanently remove the recurring schedule for{" "}
                <strong>{scheduleToDelete?.client?.name}</strong>'s pet{" "}
                <strong>{scheduleToDelete?.pet?.name}</strong>.
              </p>
              <div className="flex items-center space-x-2 mt-4">
                <input
                  type="checkbox"
                  id="deleteAppointments"
                  checked={deleteWithAppointments}
                  onChange={(e) => setDeleteWithAppointments(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <label htmlFor="deleteAppointments" className="text-sm text-gray-700">
                  Also remove all instances of this appointment from calendars (past, present, and future)
                </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
            >
              {deleteScheduleMutation.isPending ? "Deleting..." : "Delete Schedule"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}