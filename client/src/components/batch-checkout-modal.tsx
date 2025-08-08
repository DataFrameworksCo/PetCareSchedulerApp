import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AppointmentWithDetails } from "@shared/schema";
import { formatTime } from "@/lib/utils";
import { PawPrint, DollarSign } from "lucide-react";

const checkoutSchema = z.object({
  appointments: z.array(z.object({
    appointmentId: z.number(),
    serviceNotes: z.string().optional(),
    serviceFee: z.string().min(1, "Service fee required"),
    taxAmount: z.string().default("0.00"),
    tipAmount: z.string().default("0.00"),
    otherFees: z.string().default("0.00"),
    totalAmount: z.string().min(1, "Total amount required"),
    paymentMethod: z.enum(["cash", "card", "check", "other", "split"]),
    paymentStatus: z.enum(["paid", "pending", "refunded"]),
    splitPayments: z.array(z.object({
      method: z.enum(["cash", "card", "check", "other"]),
      amount: z.string()
    })).optional(),
    selected: z.boolean()
  })),
  globalServiceNotes: z.string().optional(),
  globalPaymentMethod: z.enum(["cash", "card", "check", "other", "split"]).optional(),
  globalPaymentStatus: z.enum(["paid", "pending", "refunded"]).optional()
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

interface BatchCheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointments: AppointmentWithDetails[];
  onSuccess?: () => void;
}

export default function BatchCheckoutModal({
  open,
  onOpenChange,
  appointments,
  onSuccess
}: BatchCheckoutModalProps) {
  const { toast } = useToast();
  const [selectedAppointments, setSelectedAppointments] = useState<Set<number>>(new Set());

  // Filter to only checked-in appointments
  const checkedInAppointments = appointments.filter(apt => apt.status === 'checked-in');

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      appointments: checkedInAppointments.map(apt => ({
        appointmentId: apt.id,
        serviceNotes: "",
        serviceFee: apt.price || "0.00",
        taxAmount: "0.00",
        tipAmount: "0.00", 
        otherFees: "0.00",
        totalAmount: apt.price || "0.00",
        paymentMethod: "cash",
        paymentStatus: "paid",
        selected: false
      })),
      globalServiceNotes: "",
      globalPaymentMethod: "cash",
      globalPaymentStatus: "paid"
    }
  });

  const handleAppointmentToggle = (appointmentId: number, checked: boolean) => {
    const newSelected = new Set(selectedAppointments);
    if (checked) {
      newSelected.add(appointmentId);
    } else {
      newSelected.delete(appointmentId);
    }
    setSelectedAppointments(newSelected);

    // Update form data
    const appointments = form.getValues("appointments");
    const index = appointments.findIndex(apt => apt.appointmentId === appointmentId);
    if (index >= 0) {
      form.setValue(`appointments.${index}.selected`, checked);
    }
  };

  const handleApplyGlobal = (field: 'serviceNotes' | 'paymentMethod' | 'paymentStatus') => {
    const globalValue = form.getValues(`global${field.charAt(0).toUpperCase() + field.slice(1)}` as any);
    if (!globalValue) return;

    const appointments = form.getValues("appointments");
    appointments.forEach((_, index) => {
      if (selectedAppointments.has(appointments[index].appointmentId)) {
        form.setValue(`appointments.${index}.${field}`, globalValue);
      }
    });
  };

  const checkoutMutation = useMutation({
    mutationFn: async (data: CheckoutFormData) => {
      const selectedApts = data.appointments.filter(apt => apt.selected);
      if (selectedApts.length === 0) {
        throw new Error("Please select at least one appointment to check out");
      }

      // Process each selected appointment
      const promises = selectedApts.map(aptData => 
        apiRequest("POST", `/api/appointments/${aptData.appointmentId}/check-out`, {
          serviceNotes: aptData.serviceNotes,
          serviceFee: aptData.serviceFee,
          taxAmount: aptData.taxAmount,
          tipAmount: aptData.tipAmount,
          otherFees: aptData.otherFees,
          totalAmount: aptData.totalAmount,
          paymentMethod: aptData.paymentMethod,
          paymentStatus: aptData.paymentStatus,
          splitPayments: aptData.splitPayments
        })
      );

      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({
        title: "Success", 
        description: `${selectedAppointments.size} appointment(s) checked out successfully`
      });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to check out appointments",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (data: CheckoutFormData) => {
    checkoutMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Batch Check-Out ({checkedInAppointments.length} appointments)
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Global Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Global Settings (Apply to All Selected)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalServiceNotes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Notes</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              placeholder="General service notes..."
                              rows={3}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleApplyGlobal('serviceNotes')}
                    >
                      Apply to Selected
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalPaymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Method</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select payment method" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="cash">Cash</SelectItem>
                              <SelectItem value="card">Card</SelectItem>
                              <SelectItem value="check">Check</SelectItem>
                              <SelectItem value="split">Split Payment</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleApplyGlobal('paymentMethod')}
                    >
                      Apply to Selected
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalPaymentStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Status</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="refunded">Refunded</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleApplyGlobal('paymentStatus')}
                    >
                      Apply to Selected
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Appointments Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <PawPrint className="h-4 w-4" />
                  Select Appointments to Check Out ({selectedAppointments.size} selected)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {checkedInAppointments.length === 0 ? (
                  <p className="text-muted-foreground">No checked-in appointments found.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {checkedInAppointments.map((appointment, index) => (
                      <Card key={appointment.id} className={`border-2 ${selectedAppointments.has(appointment.id) ? 'border-primary bg-primary/5' : 'border-border'}`}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedAppointments.has(appointment.id)}
                              onCheckedChange={(checked) => handleAppointmentToggle(appointment.id, !!checked)}
                            />
                            <div className="flex-1">
                              <h4 className="font-medium">
                                {appointment.pet?.name} - {appointment.client?.name}
                              </h4>
                              <div className="flex gap-2 text-xs text-muted-foreground">
                                <Badge variant="outline">{appointment.type}</Badge>
                                <Badge variant="outline">{formatTime(appointment.time)}</Badge>
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        {selectedAppointments.has(appointment.id) && (
                          <CardContent className="pt-0 space-y-3">
                            <FormField
                              control={form.control}
                              name={`appointments.${index}.serviceNotes`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">Service Notes</FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      {...field} 
                                      placeholder="Service notes for this appointment..."
                                      rows={2}
                                      className="text-xs"
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.serviceFee`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">Service Fee</FormLabel>
                                    <FormControl>
                                      <Input 
                                        {...field} 
                                        placeholder="0.00"
                                        className="text-xs"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.totalAmount`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">Total Amount</FormLabel>
                                    <FormControl>
                                      <Input 
                                        {...field} 
                                        placeholder="0.00"
                                        className="text-xs"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            </div>
                          </CardContent>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Separator />

            {/* Form Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={checkoutMutation.isPending || selectedAppointments.size === 0}
              >
                {checkoutMutation.isPending ? "Processing..." : `Check Out ${selectedAppointments.size} Appointment(s)`}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}