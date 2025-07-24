import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, AlertTriangle, Home, User2, Calendar as CalendarIcon } from "lucide-react";
import { format, addDays } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type Client, type Pet, type Kennel, type AppointmentWithDetails } from "@shared/schema";

const latePickupFormSchema = z.object({
  appointmentId: z.number(),
  kennelId: z.number(),
  extendedEndDate: z.string().min(1, "Extended end date is required"),
  latePickupFee: z.string().optional(),
  notes: z.string().optional(),
});

type LatePickupFormData = z.infer<typeof latePickupFormSchema>;

interface LatePickupBoardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: AppointmentWithDetails | null;
}

export default function LatePickupBoardingModal({ 
  open, 
  onOpenChange, 
  appointment 
}: LatePickupBoardingModalProps) {
  const { toast } = useToast();
  
  const form = useForm<LatePickupFormData>({
    resolver: zodResolver(latePickupFormSchema),
    defaultValues: {
      appointmentId: 0,
      kennelId: 0,
      extendedEndDate: '',
      latePickupFee: '',
      notes: '',
    },
  });

  const { data: kennels = [] } = useQuery<Kennel[]>({
    queryKey: ["/api/kennels"],
    enabled: open,
  });

  const { data: kennelAssignments = [] } = useQuery({
    queryKey: ["/api/kennel-assignments"],
    enabled: open,
  });

  // Find current kennel assignment for this appointment
  const currentAssignment = kennelAssignments.find(
    (assignment: any) => assignment.appointmentId === appointment?.id
  );

  useEffect(() => {
    if (appointment && currentAssignment) {
      // Set the extended end date to tomorrow by default
      const tomorrow = addDays(new Date(), 1);
      form.reset({
        appointmentId: appointment.id,
        kennelId: currentAssignment.kennelId,
        extendedEndDate: format(tomorrow, 'yyyy-MM-dd'),
        latePickupFee: '15.00', // Default late pickup fee
        notes: `Late pickup - original checkout date: ${appointment.endDate}`,
      });
    }
  }, [appointment, currentAssignment, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: LatePickupFormData) => {
      // Update the appointment end date
      await apiRequest("PATCH", `/api/appointments/${data.appointmentId}`, {
        endDate: data.extendedEndDate,
        notes: `${appointment?.notes || ''}\n\nLate Pickup Extension: ${data.notes || ''}`
      });

      // Update kennel assignment end date
      if (currentAssignment) {
        await apiRequest("PATCH", `/api/kennel-assignments/${currentAssignment.id}`, {
          endDate: data.extendedEndDate,
          latePickupFee: data.latePickupFee ? parseFloat(data.latePickupFee) : 0,
        });
      }

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/kennel-assignments"] });
      toast({ 
        title: "Success", 
        description: "Boarding extended for late pickup successfully" 
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to extend boarding", 
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (data: LatePickupFormData) => {
    updateMutation.mutate(data);
  };

  if (!appointment) return null;

  const originalEndDate = appointment.endDate ? new Date(appointment.endDate) : null;
  const isOverdue = originalEndDate ? new Date() > originalEndDate : false;
  const currentKennel = kennels.find(k => k.id === currentAssignment?.kennelId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Extend Boarding - Late Pickup
          </DialogTitle>
        </DialogHeader>

        {isOverdue && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              This pet is overdue for pickup! Original checkout date was {originalEndDate && format(originalEndDate, "MMM d, yyyy")}.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          {/* Current Appointment Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User2 className="h-4 w-4" />
                Current Appointment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Client:</span> {appointment.client?.name}
                </div>
                <div>
                  <span className="font-medium">Pet:</span> {appointment.pet?.name} ({appointment.pet?.breed})
                </div>
                <div>
                  <span className="font-medium">Original Check-in:</span> {format(new Date(appointment.date), "MMM d, yyyy")}
                </div>
                <div>
                  <span className="font-medium">Original Check-out:</span> {appointment.endDate && format(new Date(appointment.endDate), "MMM d, yyyy")}
                </div>
                {currentKennel && (
                  <div>
                    <span className="font-medium">Current Kennel:</span> {currentKennel.kennelNumber}
                    <Badge variant="secondary" className="ml-2">{currentKennel.kennelType}</Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Extension Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Extend Boarding Period</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="extendedEndDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>New Check-out Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="latePickupFee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Late Pickup Fee ($)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="15.00"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Additional notes about the extension..."
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  {updateMutation.isPending ? "Extending..." : "Extend Boarding"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}