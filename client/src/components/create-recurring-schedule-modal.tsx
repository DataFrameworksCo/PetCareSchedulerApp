import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Calendar, Clock, User, Heart, Check, ChevronsUpDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Client, Pet as PetType, Location } from "@shared/schema";
import { cn } from "@/lib/utils";

const recurringScheduleSchema = z.object({
  clientId: z.number().min(1, "Please select a client"),
  petId: z.number().min(1, "Please select a pet"),
  locationId: z.number().min(1, "Please select a location"),
  serviceType: z.string().default("grooming"),
  duration: z.string().default("60"),
  price: z.string().optional(),
  frequency: z.enum(["weekly", "biweekly", "monthly", "6-weeks", "8-weeks"]),
  dayOfWeek: z.number().min(0).max(6).nullable(),
  time: z.string().min(1, "Time is required"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
});

type CreateRecurringScheduleFormData = z.infer<typeof recurringScheduleSchema>;

interface CreateRecurringScheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateRecurringScheduleModal({ 
  open, 
  onOpenChange 
}: CreateRecurringScheduleModalProps) {
  const { toast } = useToast();
  const [watchedClient, setWatchedClient] = useState<number | null>(null);
  const [clientOpen, setClientOpen] = useState(false);

  // Fetch clients and pets
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: pets = [] } = useQuery<PetType[]>({
    queryKey: ["/api/pets"],
  });

  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  // Filter pets by selected client (exclude deceased pets)
  const clientPets = pets.filter(pet => pet.clientId === watchedClient && !pet.deceased);

  const form = useForm<CreateRecurringScheduleFormData>({
    resolver: zodResolver(recurringScheduleSchema),
    defaultValues: {
      clientId: 0,
      petId: 0,
      locationId: 0,
      serviceType: "grooming",
      duration: "60",
      frequency: "weekly",
      dayOfWeek: null,
      time: "10:00",
      startDate: "",
      endDate: "",
      notes: "",
      isActive: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CreateRecurringScheduleFormData) => {
      const response = await apiRequest("POST", "/api/recurring-schedules", data);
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
        title: "Recurring schedule created",
        description: "The recurring schedule has been created and appointments have been generated.",
      });
      onOpenChange(false);
      form.reset();
      setWatchedClient(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error creating schedule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (data: CreateRecurringScheduleFormData) => {
    createMutation.mutate(data);
  };

  // Watch client changes to update pet options
  const clientId = form.watch("clientId");
  if (clientId !== watchedClient) {
    setWatchedClient(clientId);
    if (clientId && clientId > 0) {
      form.setValue("petId", 0); // Reset pet selection when client changes
    }
  }

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case "weekly": return "Every week";
      case "biweekly": return "Every 2 weeks";  
      case "monthly": return "Every month";
      case "6-weeks": return "Every 6 weeks";
      case "8-weeks": return "Every 8 weeks";
      default: return frequency;
    }
  };

  const getDayName = (dayOfWeek: number) => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[dayOfWeek];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Create Recurring Schedule
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Client and Pet Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Client
                    </FormLabel>
                    <Popover open={clientOpen} onOpenChange={setClientOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={clientOpen}
                            className="w-full justify-between"
                            data-testid="select-client"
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
                                  data-testid={`option-client-${client.id}`}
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
                    <FormLabel className="flex items-center gap-2">
                      <Heart className="h-4 w-4" />
                      Pet
                    </FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(parseInt(value, 10))}
                      disabled={!watchedClient || clientPets.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-pet">
                          <SelectValue placeholder="Select pet" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clientPets.map((pet) => (
                          <SelectItem 
                            key={pet.id} 
                            value={pet.id.toString()}
                            data-testid={`option-pet-${pet.id}`}
                          >
                            {pet.name} ({pet.breed})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Location Selection */}
            <FormField
              control={form.control}
              name="locationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location (Calendar)
                  </FormLabel>
                  <Select 
                    onValueChange={(value) => field.onChange(parseInt(value, 10))}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-location">
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {locations.map((location) => (
                        <SelectItem 
                          key={location.id} 
                          value={location.id.toString()}
                          data-testid={`option-location-${location.id}`}
                        >
                          {location.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Schedule Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frequency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-frequency">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="weekly">Every week</SelectItem>
                        <SelectItem value="biweekly">Every 2 weeks</SelectItem>
                        <SelectItem value="monthly">Every month</SelectItem>
                        <SelectItem value="6-weeks">Every 6 weeks</SelectItem>
                        <SelectItem value="8-weeks">Every 8 weeks</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dayOfWeek"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred Day</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(value === "flexible" ? null : parseInt(value, 10))}
                      value={field.value?.toString() || "flexible"}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-day-of-week">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="flexible">Flexible</SelectItem>
                        <SelectItem value="0">Sunday</SelectItem>
                        <SelectItem value="1">Monday</SelectItem>
                        <SelectItem value="2">Tuesday</SelectItem>
                        <SelectItem value="3">Wednesday</SelectItem>
                        <SelectItem value="4">Thursday</SelectItem>
                        <SelectItem value="5">Friday</SelectItem>
                        <SelectItem value="6">Saturday</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Time
                    </FormLabel>
                    <FormControl>
                      <Input 
                        type="time" 
                        {...field} 
                        data-testid="input-time"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field} 
                        data-testid="input-start-date"
                      />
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
                    <FormLabel>End Date (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field} 
                        data-testid="input-end-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Special instructions or notes for this recurring schedule..." 
                      {...field} 
                      data-testid="textarea-notes"
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createMutation.isPending}
                data-testid="button-create-schedule"
              >
                {createMutation.isPending ? "Creating..." : "Create Schedule"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}