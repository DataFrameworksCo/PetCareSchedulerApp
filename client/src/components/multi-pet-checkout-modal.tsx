import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { User2, PawPrint, LogOut, DollarSign, Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { AppointmentWithDetails, Client } from "@shared/schema";

const checkOutSchema = z.object({
  appointments: z.array(z.object({
    appointmentId: z.number(),
    notes: z.string().optional(),
    serviceNotes: z.string().optional(),
    price: z.string().optional(),
    tip: z.string().optional(),
    tax: z.string().optional(),
    selected: z.boolean(),
  })).refine((appointments) => appointments.some(appt => appt.selected), {
    message: "Please select at least one appointment to check out",
  }),
  globalNotes: z.string().optional(),
  globalServiceNotes: z.string().optional(),
  globalPrice: z.string().optional(),
  globalTip: z.string().optional(),
  globalTax: z.string().optional(),
});

type CheckOutFormData = z.infer<typeof checkOutSchema>;

interface MultiPetCheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client | null;
  onSuccess?: () => void;
}

export default function MultiPetCheckoutModal({
  open,
  onOpenChange,
  client,
  onSuccess
}: MultiPetCheckoutModalProps) {
  const { toast } = useToast();
  const [selectedAppointments, setSelectedAppointments] = useState<Set<number>>(new Set());
  const [selectedClient, setSelectedClient] = useState<Client | null>(client);
  const [clientOpen, setClientOpen] = useState(false);

  // Fetch all clients for selection when no client is pre-selected
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    enabled: !client,
  });

  // Fetch all appointments and filter client's active appointments
  const { data: allAppointments = [] } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  // Filter client's appointments that can be checked out
  const appointments = allAppointments.filter(appointment => 
    appointment.clientId === selectedClient?.id && 
    ['checked_in', 'in_progress', 'completed'].includes(appointment.status)
  );

  // Update selected client when modal opens with a pre-selected client
  useEffect(() => {
    if (open) {
      setSelectedClient(client);
    }
  }, [open, client]);

  const checkOutableAppointments = appointments;

  const form = useForm<CheckOutFormData>({
    resolver: zodResolver(checkOutSchema),
    defaultValues: {
      appointments: [],
      globalNotes: "",
      globalServiceNotes: "",
      globalPrice: "",
      globalTip: "",
      globalTax: "",
    },
  });

  // Initialize form when appointments data loads
  useEffect(() => {
    if (checkOutableAppointments.length > 0) {
      const appointmentFormData = checkOutableAppointments.map(appointment => ({
        appointmentId: appointment.id,
        notes: "",
        serviceNotes: "",
        price: appointment.price || "",
        tip: "",
        tax: "",
        selected: false,
      }));
      form.setValue("appointments", appointmentFormData);
    }
  }, [checkOutableAppointments, form]);

  const checkOutMutation = useMutation({
    mutationFn: async (data: CheckOutFormData) => {
      const selectedAppointmentData = data.appointments.filter(appt => appt.selected);
      
      // Check out each selected appointment
      const checkouts = await Promise.all(
        selectedAppointmentData.map(async (appointmentData) => {
          const appointment = checkOutableAppointments.find(a => a.id === appointmentData.appointmentId);
          if (!appointment) throw new Error(`Appointment not found: ${appointmentData.appointmentId}`);

          const checkOutResponse = await apiRequest("POST", `/api/appointments/${appointment.id}/check-out`, {
            notes: appointmentData.notes || data.globalNotes || "",
            serviceNotes: appointmentData.serviceNotes || data.globalServiceNotes || "",
            price: appointmentData.price || data.globalPrice || appointment.price || "0.00",
            tip: appointmentData.tip || data.globalTip || "0.00",
            tax: appointmentData.tax || data.globalTax || "0.00",
          });

          return checkOutResponse.json();
        })
      );

      return checkouts;
    },
    onSuccess: (checkouts) => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ 
        title: "Success", 
        description: `Successfully checked out ${checkouts.length} appointment${checkouts.length > 1 ? 's' : ''}` 
      });
      onOpenChange(false);
      form.reset();
      setSelectedAppointments(new Set());
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to check out appointments", 
        variant: "destructive" 
      });
    },
  });

  const handleAppointmentToggle = (appointmentId: number, checked: boolean) => {
    const newSelectedAppointments = new Set(selectedAppointments);
    if (checked) {
      newSelectedAppointments.add(appointmentId);
    } else {
      newSelectedAppointments.delete(appointmentId);
    }
    setSelectedAppointments(newSelectedAppointments);

    // Update form data
    const currentAppointments = form.getValues("appointments");
    const updatedAppointments = currentAppointments.map(appt => 
      appt.appointmentId === appointmentId ? { ...appt, selected: checked } : appt
    );
    form.setValue("appointments", updatedAppointments);
  };

  const handleSubmit = (data: CheckOutFormData) => {
    checkOutMutation.mutate(data);
  };

  const handleApplyGlobal = (field: 'notes' | 'serviceNotes' | 'price' | 'tip' | 'tax') => {
    const globalValue = form.getValues(`global${field.charAt(0).toUpperCase() + field.slice(1)}` as keyof CheckOutFormData) as string;
    const currentAppointments = form.getValues("appointments");
    const updatedAppointments = currentAppointments.map(appt => ({
      ...appt,
      [field]: globalValue
    }));
    form.setValue("appointments", updatedAppointments);
    toast({ 
      title: "Applied", 
      description: `${field === 'serviceNotes' ? 'Service notes' : field} applied to all appointments` 
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LogOut className="h-5 w-5" />
            Multi-Pet Check Out{selectedClient ? ` - ${selectedClient.name}` : ''}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Client Selection (when no client is pre-selected) */}
            {!client && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <User2 className="h-4 w-4" />
                    Select Client
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Popover open={clientOpen} onOpenChange={setClientOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={clientOpen}
                        className="w-full justify-between"
                      >
                        {selectedClient
                          ? `${selectedClient.name} - ${selectedClient.phone}`
                          : "Choose a client..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search clients..." />
                        <CommandList>
                          <CommandEmpty>No client found.</CommandEmpty>
                          <CommandGroup>
                            {clients
                              .sort((a, b) => a.name.localeCompare(b.name))
                              .map((client) => (
                              <CommandItem
                                key={client.id}
                                value={`${client.name} ${client.phone}`}
                                onSelect={() => {
                                  setSelectedClient(client);
                                  setClientOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedClient?.id === client.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {client.name} - {client.phone}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </CardContent>
              </Card>
            )}

            {/* Client Information */}
            {selectedClient && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <User2 className="h-4 w-4" />
                    Client Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium">Name:</span>
                      <p className="text-sm text-muted-foreground">{selectedClient.name}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium">Phone:</span>
                      <p className="text-sm text-muted-foreground">{selectedClient.phone}</p>
                    </div>
                    {selectedClient.email && (
                      <div>
                        <span className="text-sm font-medium">Email:</span>
                        <p className="text-sm text-muted-foreground">{selectedClient.email}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Global Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Global Settings (Apply to All Appointments)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalNotes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>General Notes</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              placeholder="General checkout notes..."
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
                      onClick={() => handleApplyGlobal('notes')}
                    >
                      Apply to All
                    </Button>
                  </div>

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
                              placeholder="Service completion notes..."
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
                      Apply to All
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalPrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Price</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="0.00"
                              type="number"
                              step="0.01"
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
                      onClick={() => handleApplyGlobal('price')}
                    >
                      Apply to All
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalTip"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tip</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="0.00"
                              type="number"
                              step="0.01"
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
                      onClick={() => handleApplyGlobal('tip')}
                    >
                      Apply to All
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalTax"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tax</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="0.00"
                              type="number"
                              step="0.01"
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
                      onClick={() => handleApplyGlobal('tax')}
                    >
                      Apply to All
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Appointment Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <PawPrint className="h-4 w-4" />
                  Select Appointments to Check Out ({selectedAppointments.size} selected)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {checkOutableAppointments.length === 0 ? (
                  <p className="text-muted-foreground">No appointments ready for checkout found for this client.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {checkOutableAppointments.map((appointment, index) => (
                      <Card key={appointment.id} className={`border-2 ${selectedAppointments.has(appointment.id) ? 'border-primary bg-primary/5' : 'border-border'}`}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedAppointments.has(appointment.id)}
                              onCheckedChange={(checked) => handleAppointmentToggle(appointment.id, !!checked)}
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium">{appointment.pet?.name}</h4>
                                <div className="flex gap-2 text-xs">
                                  <Badge variant="outline">{appointment.type}</Badge>
                                  <Badge className={appointment.status === 'checked_in' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                    {appointment.status.replace('_', ' ')}
                                  </Badge>
                                </div>
                              </div>
                              <div className="flex gap-2 text-xs text-muted-foreground">
                                <span>{appointment.pet?.breed}</span>
                                {appointment.time && <span>• {appointment.time}</span>}
                                <span>• ${appointment.price || '0.00'}</span>
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        {selectedAppointments.has(appointment.id) && (
                          <CardContent className="pt-0 space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.notes`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">General Notes</FormLabel>
                                    <FormControl>
                                      <Textarea 
                                        {...field} 
                                        placeholder="Checkout notes..."
                                        rows={2}
                                        className="text-xs"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.serviceNotes`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">Service Notes</FormLabel>
                                    <FormControl>
                                      <Textarea 
                                        {...field} 
                                        placeholder="Service completion notes..."
                                        rows={2}
                                        className="text-xs"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.price`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">Price</FormLabel>
                                    <FormControl>
                                      <Input 
                                        {...field} 
                                        placeholder="0.00"
                                        type="number"
                                        step="0.01"
                                        className="text-xs"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.tip`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">Tip</FormLabel>
                                    <FormControl>
                                      <Input 
                                        {...field} 
                                        placeholder="0.00"
                                        type="number"
                                        step="0.01"
                                        className="text-xs"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`appointments.${index}.tax`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-xs">Tax</FormLabel>
                                    <FormControl>
                                      <Input 
                                        {...field} 
                                        placeholder="0.00"
                                        type="number"
                                        step="0.01"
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
                disabled={checkOutMutation.isPending || selectedAppointments.size === 0}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                {checkOutMutation.isPending 
                  ? "Checking Out..." 
                  : `Check Out ${selectedAppointments.size} Appointment${selectedAppointments.size !== 1 ? 's' : ''}`
                }
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}