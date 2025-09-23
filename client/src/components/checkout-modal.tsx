import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DollarSign, FileText, CreditCard, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AppointmentWithDetails } from "@shared/schema";
import ReschedulePrompt from "./reschedule-prompt";
import { useCurrentLocation } from "./location-context";

const checkoutSchema = z.object({
  serviceNotes: z.string().optional(),
  serviceFee: z.string().min(1, "Service fee is required"),
  taxAmount: z.string().default("0.00"),
  tipAmount: z.string().default("0.00"),
  otherFees: z.string().default("0.00"),
  totalAmount: z.string().min(1, "Total amount is required"),
  paymentMethod: z.enum(["cash", "card", "check", "other", "split"]),
  paymentStatus: z.enum(["paid", "pending", "refunded"]),
  splitPayments: z.array(z.object({
    method: z.enum(["cash", "card", "check", "other"]),
    amount: z.string()
  })).optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: AppointmentWithDetails | null;
  onScheduleNext?: () => void;
  allowPaymentEdit?: boolean;
}

export default function CheckoutModal({ open, onOpenChange, appointment, onScheduleNext, allowPaymentEdit = false }: CheckoutModalProps) {
  const { toast } = useToast();
  const { currentLocationId } = useCurrentLocation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReschedulePrompt, setShowReschedulePrompt] = useState(false);
  const [showSplitPayment, setShowSplitPayment] = useState(false);
  const [splitPayments, setSplitPayments] = useState<Array<{method: string, amount: string}>>([
    { method: "cash", amount: "" },
    { method: "card", amount: "" }
  ]);

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      serviceNotes: "",
      serviceFee: "",
      taxAmount: "0.00",
      tipAmount: "0.00",
      otherFees: "0.00",
      totalAmount: "",
      paymentMethod: "cash",
      paymentStatus: "paid",
    },
  });

  // Update form values when appointment changes
  useEffect(() => {
    if (appointment) {
      form.setValue("totalAmount", appointment.price || "");
      form.setValue("serviceFee", appointment.price || "");
      // Carry over appointment notes to service notes
      if (appointment.notes) {
        form.setValue("serviceNotes", appointment.notes);
      }
    }
  }, [appointment, form]);

  const checkoutMutation = useMutation({
    mutationFn: async (data: CheckoutFormData) => {
      if (!appointment) throw new Error("No appointment selected");
      
      const response = await apiRequest("POST", `/api/appointments/${appointment.id}/check-out`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      // Also invalidate location-specific queries for immediate calendar refresh
      if (currentLocationId) {
        queryClient.invalidateQueries({ queryKey: [`/api/appointments?locationId=${currentLocationId}`] });
      }
      toast({
        title: "Success",
        description: "Appointment checked out successfully",
      });
      onOpenChange(false);
      form.reset();
      
      // Ask if user wants to schedule another appointment after checkout
      setTimeout(() => {
        const petName = appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name;
        const shouldSchedule = window.confirm(
          `${petName} has been successfully checked out!\n\nWould you like to schedule another appointment for this client?`
        );
        
        if (shouldSchedule) {
          // Open appointment modal with pre-filled client data
          const event = new CustomEvent('schedule-appointment', {
            detail: {
              clientId: appointment.clientId,
              petId: appointment.petId
            }
          });
          window.dispatchEvent(event);
        }
      }, 1000);
      
      // Show reschedule prompt after successful checkout (legacy)
      if (onScheduleNext) {
        setShowReschedulePrompt(true);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (data: CheckoutFormData) => {
    setIsProcessing(true);
    await checkoutMutation.mutateAsync(data);
    setIsProcessing(false);
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-green-600" />
            Checkout Appointment
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 max-h-[calc(85vh-120px)] overflow-y-auto pr-1">
          {/* Appointment Details */}
          <div className="bg-slate-50 p-4 rounded-lg">
            <h4 className="font-medium text-slate-900 mb-2">Appointment Details</h4>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Client:</span> {appointment.isWalkIn ? "Walk-in Customer" : appointment.client?.name}</p>
              <p><span className="font-medium">Pet:</span> {appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name}</p>
              <p><span className="font-medium">Service:</span> {appointment.type === "grooming" ? "Grooming" : "Boarding"}</p>
              <p><span className="font-medium">Date:</span> {appointment.date}</p>
              <p><span className="font-medium">Time:</span> {appointment.time}</p>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="serviceNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Service Notes
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any additional notes about the service provided..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Payment Breakdown */}
              <div className="bg-slate-50 p-4 rounded-lg space-y-4">
                <h4 className="font-medium text-slate-900 mb-2">Payment Breakdown</h4>
                
                <FormField
                  control={form.control}
                  name="serviceFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Service Fee
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Auto-calculate total when service fee changes
                            const serviceFee = parseFloat(e.target.value) || 0;
                            const taxAmount = parseFloat(form.getValues("taxAmount")) || 0;
                            const tipAmount = parseFloat(form.getValues("tipAmount")) || 0;
                            const otherFees = parseFloat(form.getValues("otherFees")) || 0;
                            form.setValue("totalAmount", (serviceFee + taxAmount + tipAmount + otherFees).toFixed(2));
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="taxAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Tax Amount
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Auto-calculate total when tax changes
                            const serviceFee = parseFloat(form.getValues("serviceFee")) || 0;
                            const taxAmount = parseFloat(e.target.value) || 0;
                            const tipAmount = parseFloat(form.getValues("tipAmount")) || 0;
                            const otherFees = parseFloat(form.getValues("otherFees")) || 0;
                            form.setValue("totalAmount", (serviceFee + taxAmount + tipAmount + otherFees).toFixed(2));
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tipAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Tip Amount
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Auto-calculate total when tip changes
                            const serviceFee = parseFloat(form.getValues("serviceFee")) || 0;
                            const taxAmount = parseFloat(form.getValues("taxAmount")) || 0;
                            const tipAmount = parseFloat(e.target.value) || 0;
                            const otherFees = parseFloat(form.getValues("otherFees")) || 0;
                            form.setValue("totalAmount", (serviceFee + taxAmount + tipAmount + otherFees).toFixed(2));
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="otherFees"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Other Fees
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Auto-calculate total when other fees change
                            const serviceFee = parseFloat(form.getValues("serviceFee")) || 0;
                            const taxAmount = parseFloat(form.getValues("taxAmount")) || 0;
                            const tipAmount = parseFloat(form.getValues("tipAmount")) || 0;
                            const otherFees = parseFloat(e.target.value) || 0;
                            form.setValue("totalAmount", (serviceFee + taxAmount + tipAmount + otherFees).toFixed(2));
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="totalAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Total Amount
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          className="font-semibold bg-white"
                          readOnly
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Payment Method
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="card">Credit/Debit Card</SelectItem>
                        <SelectItem value="check">Check</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paymentStatus"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment status" />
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

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isProcessing || checkoutMutation.isPending}>
                  {isProcessing || checkoutMutation.isPending ? "Processing..." : "Checkout"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
      
      {/* Reschedule Prompt */}
      <ReschedulePrompt
        open={showReschedulePrompt}
        onOpenChange={setShowReschedulePrompt}
        appointment={appointment}
        onScheduleNext={() => {
          if (onScheduleNext) {
            onScheduleNext();
          }
        }}
      />
    </Dialog>
  );
}