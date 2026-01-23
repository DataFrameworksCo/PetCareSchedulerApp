import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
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
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarDays, Home, Scissors, ChevronsUpDown, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { parseLocalDate, formatLocalDate, getLocalDateDifference, addLocalDays } from "@/lib/date-utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Client, Pet, Kennel } from "@shared/schema";
import ScheduleMoreModal from "@/components/schedule-more-modal";
import { useCurrentLocation } from "@/components/location-context";

const boardingSchema = z.object({
  clientId: z.number().min(1, "Please select a client"),
  petId: z.number().min(1, "Please select a pet"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  locationId: z.number().min(1, "Please select a location"),
  kennelId: z.number().optional(),
  notes: z.string().optional(),
  price: z.string().optional(),
  groomingServices: z.array(z.string()).optional(),
  groomingDate: z.string().optional(),
  specialRequirements: z.string().optional(),
  feedingInstructions: z.string().optional(),
  medicationInstructions: z.string().optional(),
  exerciseNotes: z.string().optional(),
}).refine((data) => {
  if (data.startDate && data.endDate) {
    return new Date(data.startDate) <= new Date(data.endDate);
  }
  return true;
}, {
  message: "End date must be after start date",
  path: ["endDate"],
});

type BoardingFormData = z.infer<typeof boardingSchema>;

interface BoardingAppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date | null;
  appointment?: any; // For editing existing appointments
}

const groomingServiceOptions = [
  { value: "full-grooming", label: "Full Grooming" },
  { value: "bath-only", label: "Bath Only" },
  { value: "nail-trim", label: "Nail Trim" },
  { value: "teeth-cleaning", label: "Teeth Cleaning" },
  { value: "ear-cleaning", label: "Ear Cleaning" },
  { value: "flea-treatment", label: "Flea Treatment" },
];

export default function BoardingAppointmentModal({ 
  open, 
  onOpenChange, 
  selectedDate,
  appointment 
}: BoardingAppointmentModalProps) {
  const { toast } = useToast();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientOpen, setClientOpen] = useState(false);
  const [scheduleMoreModalOpen, setScheduleMoreModalOpen] = useState(false);
  const [lastCreatedClient, setLastCreatedClient] = useState<string>("");
  const [lastCreatedClientId, setLastCreatedClientId] = useState<number | null>(null);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: pets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/pets"],
  });

  const { data: kennels = [] } = useQuery<Kennel[]>({
    queryKey: ["/api/kennels"],
  });

  const { data: locations = [], isLoading: locationsLoading } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  const { currentLocationId } = useCurrentLocation();

  const form = useForm<BoardingFormData>({
    resolver: zodResolver(boardingSchema),
    defaultValues: {
      clientId: appointment?.clientId || 0,
      petId: appointment?.petId || 0,
      startDate: appointment ? formatLocalDate(appointment.date) : (selectedDate ? formatLocalDate(selectedDate) : ""),
      endDate: appointment?.endDate ? formatLocalDate(appointment.endDate) : "",
      locationId: appointment?.locationId || currentLocationId || 1,
      notes: appointment?.notes || "",
      price: appointment?.price || "",
      groomingServices: appointment?.groomingServices || [],
      specialRequirements: appointment?.specialRequirements || "",
      feedingInstructions: appointment?.feedingInstructions || "",
      medicationInstructions: appointment?.medicationInstructions || "",
      exerciseNotes: appointment?.exerciseNotes || "",
    },
  });

  const watchedClient = form.watch("clientId");
  const watchedStartDate = form.watch("startDate");
  const watchedEndDate = form.watch("endDate");

  // Filter pets by selected client (exclude deceased pets)
  const clientPets = pets.filter(pet => pet.clientId === watchedClient && !pet.deceased);

  // Calculate boarding days
  const boardingDays = watchedStartDate && watchedEndDate 
    ? getLocalDateDifference(watchedStartDate, watchedEndDate) + 1
    : 0;

  // Generate date range for grooming selection
  const boardingDateOptions = watchedStartDate && watchedEndDate
    ? Array.from({ length: boardingDays }, (_, i) => {
        const date = addLocalDays(watchedStartDate, i);
        return {
          value: formatLocalDate(date),
          label: format(date, "EEEE, MMM d"),
        };
      })
    : [];

  // Reset form when appointment or selectedDate changes
  useEffect(() => {
    if (appointment) {
      // Editing existing appointment
      form.reset({
        clientId: appointment.clientId || 0,
        petId: appointment.petId || 0,
        startDate: formatLocalDate(appointment.date),
        endDate: appointment.endDate ? formatLocalDate(appointment.endDate) : "",
        locationId: appointment.locationId || currentLocationId || 1,
        notes: appointment.notes || "",
        price: appointment.price || "",
        groomingServices: appointment.groomingServices || [],
        specialRequirements: appointment.specialRequirements || "",
        feedingInstructions: appointment.feedingInstructions || "",
        medicationInstructions: appointment.medicationInstructions || "",
        exerciseNotes: appointment.exerciseNotes || "",
      });
      
      if (appointment.clientId) {
        const client = clients.find(c => c.id === appointment.clientId);
        setSelectedClient(client || null);
      }
    } else if (selectedDate && open) {
      // Creating new appointment with selected date
      const nextDay = new Date(selectedDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      form.reset({
        clientId: 0,
        petId: 0,
        startDate: formatLocalDate(selectedDate),
        endDate: formatLocalDate(nextDay), // Default to next day for boarding
        locationId: currentLocationId || 1,
        notes: "",
        price: "",
        groomingServices: [],
        specialRequirements: "",
        feedingInstructions: "",
        medicationInstructions: "",
        exerciseNotes: "",
      });
      setSelectedClient(null);
    }
  }, [appointment, selectedDate, open, clients, form, locations, currentLocationId]);

  useEffect(() => {
    const client = clients.find(c => c.id === watchedClient);
    setSelectedClient(client || null);
    
    // Reset pet selection when client changes (but not during initial load)
    if (watchedClient && !appointment) {
      form.setValue("petId", 0);
    }
  }, [watchedClient, clients, form, appointment]);

  const createMutation = useMutation({
    mutationFn: async (data: BoardingFormData) => {
      // Transform the boarding form data to match appointment schema
      const appointmentData = {
        clientId: data.clientId,
        petId: data.petId,
        locationId: data.locationId,
        type: "boarding",
        date: data.startDate,
        endDate: data.endDate,
        time: "09:00", // Default check-in time for boarding
        duration: "All day",
        status: "scheduled",
        notes: [
          data.notes,
          data.specialRequirements && `Special Requirements: ${data.specialRequirements}`,
          data.feedingInstructions && `Feeding: ${data.feedingInstructions}`,
          data.medicationInstructions && `Medication: ${data.medicationInstructions}`,
          data.exerciseNotes && `Exercise: ${data.exerciseNotes}`
        ].filter(Boolean).join('\n\n'),
        price: data.price || "0.00",
        boardingDays,
        // Only include grooming services if no specific grooming date selected
        groomingServices: (!data.groomingDate && data.groomingServices) ? data.groomingServices : [],
      };
      
      let results = [];
      
      if (appointment) {
        // Update existing appointment
        const response = await apiRequest("PUT", `/api/appointments/${appointment.id}`, appointmentData);
        results.push(response.json());
      } else {
        // Create boarding appointment
        const response = await apiRequest("POST", "/api/appointments", appointmentData);
        const boardingResult = await response.json();
        results.push(boardingResult);
        
        // Create separate grooming appointment if grooming date is selected
        if (data.groomingDate && data.groomingServices && data.groomingServices.length > 0) {
          const groomingAppointmentData = {
            clientId: data.clientId,
            petId: data.petId,
            locationId: data.locationId,
            type: "grooming",
            date: data.groomingDate, // Use the selected grooming date
            time: "10:00", // Default grooming time
            duration: "60", // Default grooming duration
            status: "scheduled",
            notes: `Grooming during boarding stay (${data.startDate} - ${data.endDate})`,
            price: "0.00", // Price handled in boarding appointment
            groomingServices: data.groomingServices,
            color: "#10b981", // Green color for grooming during boarding
          };
          
          const groomingResponse = await apiRequest("POST", "/api/appointments", groomingAppointmentData);
          const groomingResult = await groomingResponse.json();
          results.push(groomingResult);
        }
      }
      
      return results[0]; // Return main boarding appointment result
    },
    onSuccess: (data) => {
      // Invalidate all appointment and kennel-related queries
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && (key.includes('/api/appointments') || key.includes('/api/kennels'));
        }
      });
      toast({ 
        title: "Success", 
        description: appointment ? "Appointment updated successfully" : "Boarding appointment created successfully" 
      });
      
      // Set client name and ID for schedule more modal
      const clientId = form.getValues("clientId");
      const clientName = clients.find(c => c.id === clientId)?.name || "Client";
      setLastCreatedClient(clientName);
      setLastCreatedClientId(clientId || null);
      
      onOpenChange(false);
      form.reset();
      
      // Show schedule more modal after successful creation (not for edits)
      if (!appointment) {
        setScheduleMoreModalOpen(true);
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || `Failed to ${appointment ? 'update' : 'create'} boarding appointment`, 
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (data: BoardingFormData) => {
    createMutation.mutate(data);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Home className="h-5 w-5" />
            {appointment ? "Edit Boarding Appointment" : "New Boarding Appointment"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Client and Pet Selection */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Client & Pet</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client</FormLabel>
                        <Popover open={clientOpen} onOpenChange={setClientOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={clientOpen}
                                className="w-full justify-between"
                              >
                                {field.value 
                                  ? clients.find(client => client.id === field.value)?.name || "Select client..."
                                  : "Select client..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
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
                                      value={client.name}
                                      onSelect={() => {
                                        field.onChange(client.id);
                                        setClientOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          field.value === client.id ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {client.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="petId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pet</FormLabel>
                        <Select 
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          disabled={!watchedClient}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select pet" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clientPets.map((pet) => (
                              <SelectItem key={pet.id} value={pet.id.toString()}>
                                {pet.name} ({pet.breed})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Location Selection */}
              <FormField
                control={form.control}
                name="locationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location *</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(parseInt(value))} 
                      value={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {locations.map((location: any) => (
                          <SelectItem key={location.id} value={location.id.toString()}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Boarding Dates */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Boarding Period
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Check-in Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="endDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Check-out Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {boardingDays > 0 && (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {boardingDays} day{boardingDays !== 1 ? 's' : ''}
                      </Badge>
                      {form.watch("price") && (
                        <Badge variant="secondary">
                          Total: ${(parseFloat(form.watch("price") || "0") * boardingDays).toFixed(2)}
                        </Badge>
                      )}
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Daily Rate ($)</FormLabel>
                        <FormControl>
                          <Input placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Kennel Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Kennel Assignment</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="kennelId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Kennel (Optional)</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Auto-assign or select kennel" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {kennels.map((kennel) => (
                            <SelectItem key={kennel.id} value={kennel.id.toString()}>
                              <div className="flex items-center gap-2">
                                <span>{kennel.kennelNumber}</span>
                                <Badge variant={kennel.kennelType === 'large' ? 'default' : 'secondary'}>
                                  {kennel.kennelType}
                                </Badge>
                                {kennel.dailyRate && (
                                  <span className="text-sm text-muted-foreground">
                                    ${kennel.dailyRate}/day
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Grooming Services During Boarding */}
            {boardingDateOptions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Scissors className="h-4 w-4" />
                    Optional Grooming During Stay
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="groomingDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Grooming Date</FormLabel>
                        <Select onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select date for grooming" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {boardingDateOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="groomingServices"
                    render={() => (
                      <FormItem>
                        <FormLabel>Grooming Services</FormLabel>
                        <div className="grid grid-cols-2 gap-3">
                          {groomingServiceOptions.map((service) => (
                            <FormField
                              key={service.value}
                              control={form.control}
                              name="groomingServices"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(service.value)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value || [], service.value])
                                          : field.onChange(
                                              field.value?.filter((value) => value !== service.value)
                                            );
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal">
                                    {service.label}
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            )}

            {/* Care Instructions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Care Instructions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="specialRequirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Special Requirements</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any special care instructions or requirements..." 
                          className="min-h-[60px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="feedingInstructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Feeding Instructions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Feeding schedule, diet requirements..." 
                            className="min-h-[60px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="medicationInstructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Medication Instructions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Medication schedule and dosages..." 
                            className="min-h-[60px]"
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
                  name="exerciseNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Exercise & Activity Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Exercise preferences, activity level, playtime notes..." 
                          className="min-h-[60px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any other important information..." 
                          className="min-h-[60px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending 
                  ? (appointment ? "Updating..." : "Creating...") 
                  : (appointment ? "Update Appointment" : "Create Boarding Appointment")
                }
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
    
    {/* Schedule More Modal */}
    <ScheduleMoreModal
      open={scheduleMoreModalOpen}
      onOpenChange={setScheduleMoreModalOpen}
      clientName={lastCreatedClient}
      onScheduleMore={() => {
        // Re-open the appointment modal with the same client pre-selected
        if (lastCreatedClientId) {
          const client = clients.find(c => c.id === lastCreatedClientId);
          setSelectedClient(client || null);
          form.setValue("clientId", lastCreatedClientId);
        }
        onOpenChange(true);
      }}
    />
    </>
  );
}