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
import { Checkbox } from "@/components/ui/checkbox";
import { Scissors, ChevronsUpDown, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { formatLocalDate } from "@/lib/date-utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Client, Pet } from "@shared/schema";
import ScheduleMoreModal from "@/components/schedule-more-modal";
import { useCurrentLocation } from "@/components/location-context";

const DOG_BREEDS = [
  "Labrador Retriever",
  "Golden Retriever",
  "German Shepherd",
  "French Bulldog",
  "Bulldog",
  "Poodle",
  "Beagle",
  "Rottweiler",
  "German Shorthaired Pointer",
  "Yorkshire Terrier",
  "Dachshund",
  "Siberian Husky",
  "Boxer",
  "Great Dane",
  "Pomeranian",
  "Boston Terrier",
  "Australian Shepherd",
  "Shih Tzu",
  "Bernese Mountain Dog",
  "Mastiff",
  "Chihuahua",
  "Border Collie",
  "Cocker Spaniel",
  "Basset Hound",
  "Newfoundland",
  "Saint Bernard",
  "Bloodhound",
  "Bull Terrier",
  "Australian Cattle Dog",
  "Dalmatian",
  "Afghan Hound",
  "Akita",
  "Alaskan Malamute",
  "American Staffordshire Terrier",
  "Bichon Frise",
  "Brittany",
  "Cavalier King Charles Spaniel",
  "Chesapeake Bay Retriever",
  "Collie",
  "Doberman Pinscher",
  "English Springer Spaniel",
  "Havanese",
  "Irish Setter",
  "Jack Russell Terrier",
  "Maltese",
  "Miniature Schnauzer",
  "Papillon",
  "Pembroke Welsh Corgi",
  "Portuguese Water Dog",
  "Pug",
  "Rhodesian Ridgeback",
  "Samoyed",
  "Scottish Terrier",
  "Shetland Sheepdog",
  "Staffordshire Bull Terrier",
  "Standard Schnauzer",
  "Vizsla",
  "Weimaraner",
  "West Highland White Terrier",
  "Whippet",
  "Mixed Breed",
  "Other"
].sort();

const groomingSchema = z.object({
  clientId: z.number().optional(),
  petId: z.number().optional(),
  date: z.string().min(1, "Date is required"),
  time: z.string().min(1, "Time is required"),
  locationId: z.number().min(1, "Please select a location"),
  groomingServices: z.array(z.string()).min(1, "Please select at least one service"),
  notes: z.string().optional(),
  price: z.string().optional(),
  color: z.string().default("#3b82f6"),
  isWalkIn: z.boolean().default(false),
  walkInClientName: z.string().optional(),
  walkInPetName: z.string().optional(),
  walkInPetBreed: z.string().optional(),
  walkInPetGender: z.string().optional(),
  walkInContactNumber: z.string().optional(),
  // Recurring appointment fields
  makeRecurring: z.boolean().optional().default(false),
  frequency: z.enum(["weekly", "biweekly", "monthly", "6-weeks", "8-weeks"]).optional(),
  recurringEndDate: z.string().optional(),
  dayOfWeek: z.number().min(0).max(6).optional(),
}).refine((data) => {
  if (data.isWalkIn) {
    return data.walkInClientName && data.walkInPetName && data.walkInContactNumber;
  } else {
    return data.clientId && data.petId;
  }
}, {
  message: "Walk-in appointments require client name, pet name, and contact number. Regular appointments require client and pet selection.",
  path: ["walkInClientName"],
}).refine((data) => {
  // Validate recurring fields when makeRecurring is true
  if (data.makeRecurring && !data.frequency) {
    return false;
  }
  return true;
}, {
  message: "Please select a frequency for recurring appointments",
  path: ["frequency"],
}).refine((data) => {
  // Validate recurring end date is after start date when provided
  if (data.makeRecurring && data.recurringEndDate && data.date) {
    const startDate = new Date(data.date);
    const endDate = new Date(data.recurringEndDate);
    return endDate > startDate;
  }
  return true;
}, {
  message: "Recurring end date must be after start date",
  path: ["recurringEndDate"],
});

type GroomingFormData = z.infer<typeof groomingSchema>;

interface GroomingAppointmentModalProps {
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
  { value: "de-shedding", label: "De-shedding Treatment" },
  { value: "haircut", label: "Haircut/Styling" },
];

const timeOptions = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00"
];

const colorOptions = [
  { value: "#3b82f6", label: "Blue", bg: "bg-blue-500" },
  { value: "#10b981", label: "Green", bg: "bg-green-500" },
  { value: "#f59e0b", label: "Orange", bg: "bg-orange-500" },
  { value: "#ef4444", label: "Red", bg: "bg-red-500" },
  { value: "#8b5cf6", label: "Purple", bg: "bg-purple-500" },
  { value: "#06b6d4", label: "Cyan", bg: "bg-cyan-500" },
  { value: "#84cc16", label: "Lime", bg: "bg-lime-500" },
  { value: "#ec4899", label: "Pink", bg: "bg-pink-500" },
];

export default function GroomingAppointmentModal({ 
  open, 
  onOpenChange, 
  selectedDate,
  appointment 
}: GroomingAppointmentModalProps) {
  const { toast } = useToast();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientOpen, setClientOpen] = useState(false);
  const [petOpen, setPetOpen] = useState(false);
  const [breedOpen, setBreedOpen] = useState(false);
  const [scheduleMoreModalOpen, setScheduleMoreModalOpen] = useState(false);
  const [lastCreatedClient, setLastCreatedClient] = useState<string>("");
  const [lastCreatedClientId, setLastCreatedClientId] = useState<number | null>(null);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: pets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/pets"],
  });

  const { data: locations = [] } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  const { currentLocationId } = useCurrentLocation();
  
  const form = useForm<GroomingFormData>({
    resolver: zodResolver(groomingSchema),
    defaultValues: {
      clientId: appointment?.clientId || undefined,
      petId: appointment?.petId || undefined,
      date: appointment ? formatLocalDate(appointment.date) : (selectedDate ? formatLocalDate(selectedDate) : ""),
      time: appointment?.time || "",
      locationId: appointment?.locationId || currentLocationId || (locations.length > 0 ? locations[0].id : 0),
      groomingServices: appointment?.groomingServices || [],
      notes: appointment?.notes || "",
      price: appointment?.price || "",
      color: appointment?.color || "#3b82f6",
      isWalkIn: appointment?.isWalkIn || false,
      walkInClientName: appointment?.walkInClientName || "",
      walkInPetName: appointment?.walkInPetName || "",
      walkInPetBreed: appointment?.walkInPetBreed || "",
      walkInPetGender: appointment?.walkInPetGender || "",
      walkInContactNumber: appointment?.walkInContactNumber || "",
      // Recurring appointment defaults
      makeRecurring: false,
      frequency: undefined,
      recurringEndDate: "",
      dayOfWeek: undefined,
    },
  });

  const watchedClient = form.watch("clientId");
  const watchedIsWalkIn = form.watch("isWalkIn");

  // Filter pets by selected client (exclude deceased pets)
  const clientPets = pets.filter(pet => pet.clientId === watchedClient && !pet.deceased);

  // Reset form when appointment or selectedDate changes
  useEffect(() => {
    if (appointment) {
      // Editing existing appointment
      form.reset({
        clientId: appointment.clientId || undefined,
        petId: appointment.petId || undefined,
        date: formatLocalDate(appointment.date),
        time: appointment.time || "",
        locationId: appointment.locationId || currentLocationId || (locations.length > 0 ? locations[0].id : 0),
        groomingServices: appointment.groomingServices || [],
        notes: appointment.notes || "",
        price: appointment.price || "",
        color: appointment.color || "#3b82f6",
        isWalkIn: appointment.isWalkIn || false,
        walkInClientName: appointment.walkInClientName || "",
        walkInPetName: appointment.walkInPetName || "",
        walkInPetBreed: appointment.walkInPetBreed || "",
        walkInPetGender: appointment.walkInPetGender || "",
        walkInContactNumber: appointment.walkInContactNumber || "",
      });
      
      if (appointment.clientId) {
        const client = clients.find(c => c.id === appointment.clientId);
        setSelectedClient(client || null);
      }
    } else if (selectedDate && open) {
      // Creating new appointment with selected date
      form.reset({
        clientId: undefined,
        petId: undefined,
        date: formatLocalDate(selectedDate),
        time: "",
        locationId: currentLocationId || (locations.length > 0 ? locations[0].id : 0),
        groomingServices: [],
        notes: "",
        price: "",
        color: "#3b82f6",
        isWalkIn: false,
        walkInClientName: "",
        walkInPetName: "",
        walkInPetBreed: "",
        walkInPetGender: "",
        walkInContactNumber: "",
      });
      setSelectedClient(null);
    }
  }, [appointment, selectedDate, open, clients, form]);

  // Reset pet selection when client changes (but not during initial load)
  useEffect(() => {
    if (watchedClient && !appointment) {
      const client = clients.find(c => c.id === watchedClient);
      setSelectedClient(client || null);
      form.setValue("petId", undefined);
    }
  }, [watchedClient, clients, form, appointment]);

  const createMutation = useMutation({
    mutationFn: async (data: GroomingFormData) => {
      if (appointment) {
        // Update existing appointment
        const appointmentData = {
          clientId: data.isWalkIn ? undefined : data.clientId,
          petId: data.isWalkIn ? undefined : data.petId,
          locationId: data.locationId,
          type: "grooming",
          date: data.date,
          time: data.time,
          duration: "60", // Default grooming duration
          status: "scheduled",
          notes: data.notes || "",
          price: data.price || "0.00",
          groomingServices: data.groomingServices,
          color: data.color,
          isWalkIn: data.isWalkIn,
          walkInClientName: data.walkInClientName,
          walkInPetName: data.walkInPetName,
          walkInPetBreed: data.walkInPetBreed,
          walkInPetGender: data.walkInPetGender,
          walkInContactNumber: data.walkInContactNumber,
        };
        const response = await apiRequest("PUT", `/api/appointments/${appointment.id}`, appointmentData);
        return response.json();
      } else if (data.makeRecurring) {
        // Create recurring schedule
        // Calculate dayOfWeek from the selected date
        const selectedDate = new Date(data.date);
        const calculatedDayOfWeek = selectedDate.getDay(); // 0 = Sunday, 6 = Saturday
        
        const recurringData = {
          clientId: data.clientId,
          petId: data.petId,
          locationId: data.locationId,
          serviceTemplateId: null,
          frequency: data.frequency,
          dayOfWeek: data.dayOfWeek !== undefined ? data.dayOfWeek : calculatedDayOfWeek,
          preferredTime: data.time,
          startDate: data.date,
          endDate: data.recurringEndDate || null,
          isActive: true,
          nextScheduledDate: data.date,
          autoBook: false,
          lastBooked: null,
        };
        
        console.log("Creating recurring schedule with data:", recurringData);
        const response = await apiRequest("POST", "/api/recurring-schedules", recurringData);
        return response.json();
      } else {
        // Create single appointment  
        const appointmentData = {
          clientId: data.isWalkIn ? undefined : data.clientId,
          petId: data.isWalkIn ? undefined : data.petId,
          locationId: data.locationId,
          type: "grooming",
          date: data.date,
          time: data.time,
          duration: "60", // Default grooming duration
          status: "scheduled",
          notes: data.notes || "",
          price: data.price || "0.00",
          groomingServices: data.groomingServices,
          color: data.color,
          isWalkIn: data.isWalkIn,
          walkInClientName: data.walkInClientName,
          walkInPetName: data.walkInPetName,
          walkInPetBreed: data.walkInPetBreed,
          walkInPetGender: data.walkInPetGender,
          walkInContactNumber: data.walkInContactNumber,
        };
        const response = await apiRequest("POST", "/api/appointments", appointmentData);
        return response.json();
      }
    },
    onSuccess: (data) => {
      // Invalidate all appointment-related queries
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/appointments');
        }
      });
      queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"] });
      
      const isRecurring = form.getValues("makeRecurring");
      toast({ 
        title: "Success", 
        description: appointment 
          ? "Appointment updated successfully" 
          : isRecurring 
            ? "Recurring schedule created successfully! Appointments will appear on the calendar."
            : "Grooming appointment created successfully" 
      });
      
      // Set client name and ID for schedule more modal
      const clientId = form.getValues("clientId");
      const clientName = form.getValues("isWalkIn") 
        ? form.getValues("walkInClientName") || "Walk-in Client"
        : clients.find(c => c.id === clientId)?.name || "Client";
      
      setLastCreatedClient(clientName);
      setLastCreatedClientId(clientId || null);
      onOpenChange(false);
      form.reset();
      
      // Show schedule more modal after successful creation (not for edits or recurring)
      if (!appointment && !isRecurring) {
        setScheduleMoreModalOpen(true);
      }
    },
    onError: (error: any) => {
      console.error("Appointment operation error:", error);
      toast({ 
        title: "Error", 
        description: error.message || `Failed to ${appointment ? 'update' : 'create'} grooming appointment`, 
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (data: GroomingFormData) => {
    console.log("Form submitted with data:", data);
    createMutation.mutate(data);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scissors className="h-5 w-5" />
            {appointment ? "Edit Grooming Appointment" : "New Grooming Appointment"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Walk-in Toggle */}
            <FormField
              control={form.control}
              name="isWalkIn"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Walk-in Appointment</FormLabel>
                  </div>
                </FormItem>
              )}
            />

            {!watchedIsWalkIn ? (
              /* Regular Client Selection */
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="clientId"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Client *</FormLabel>
                      <Popover open={clientOpen} onOpenChange={setClientOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "justify-between",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value
                                ? clients.find(client => client.id === field.value)?.name
                                : "Select client"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0">
                          <Command>
                            <CommandInput placeholder="Search clients..." />
                            <CommandList>
                              <CommandEmpty>No clients found.</CommandEmpty>
                              <CommandGroup>
                                {clients.map((client) => (
                                  <CommandItem
                                    value={client.name}
                                    key={client.id}
                                    onSelect={() => {
                                      form.setValue("clientId", client.id);
                                      setClientOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        client.id === field.value
                                          ? "opacity-100"
                                          : "opacity-0"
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
                      <FormLabel>Pet *</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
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
              </div>
            ) : (
              /* Walk-in Information */
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="walkInClientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter client name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="walkInContactNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Number *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter phone number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="walkInPetName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pet Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter pet name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="walkInPetBreed"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pet Breed</FormLabel>
                        <Popover open={breedOpen} onOpenChange={setBreedOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={breedOpen}
                                className="w-full justify-between"
                              >
                                {field.value || "Select or type breed..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-full p-0">
                            <Command>
                              <CommandInput 
                                placeholder="Search breeds..." 
                                onValueChange={(value) => {
                                  if (value && !DOG_BREEDS.includes(value)) {
                                    field.onChange(value);
                                  }
                                }}
                              />
                              <CommandList>
                                <CommandEmpty>
                                  <div className="p-2">
                                    <p className="text-sm text-muted-foreground mb-2">No breed found.</p>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        const customBreed = (document.querySelector('[placeholder="Search breeds..."]') as HTMLInputElement)?.value;
                                        if (customBreed) {
                                          field.onChange(customBreed);
                                          setBreedOpen(false);
                                        }
                                      }}
                                    >
                                      Use custom breed
                                    </Button>
                                  </div>
                                </CommandEmpty>
                                <CommandGroup>
                                  {DOG_BREEDS.map((breed) => (
                                    <CommandItem
                                      key={breed}
                                      value={breed}
                                      onSelect={() => {
                                        field.onChange(breed);
                                        setBreedOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          field.value === breed ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {breed}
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
                </div>

                <FormField
                  control={form.control}
                  name="walkInPetGender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pet Gender</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="male_neutered">Male (Neutered)</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="female_spayed">Female (Spayed)</SelectItem>
                          <SelectItem value="unknown">Unknown</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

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

            {/* Date and Time */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time *</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Grooming Services */}
            <FormField
              control={form.control}
              name="groomingServices"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Grooming Services *</FormLabel>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {groomingServiceOptions.map((service) => (
                      <FormField
                        key={service.value}
                        control={form.control}
                        name="groomingServices"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={service.value}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(service.value)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, service.value])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== service.value
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                {service.label}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Color Selection */}
            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Appointment Color</FormLabel>
                  <FormControl>
                    <div className="flex gap-2 flex-wrap">
                      {colorOptions.map((colorOption) => (
                        <button
                          key={colorOption.value}
                          type="button"
                          className={cn(
                            "w-8 h-8 rounded-full border-2 border-gray-200 transition-all",
                            colorOption.bg,
                            field.value === colorOption.value && "ring-2 ring-gray-400 ring-offset-2"
                          )}
                          onClick={() => field.onChange(colorOption.value)}
                          title={colorOption.label}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Price and Notes */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input placeholder="0.00" {...field} />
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
                    <Textarea placeholder="Additional notes..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Recurring Appointment Section - Only show for new appointments */}
            {!appointment && (
              <div className="space-y-4 p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                <FormField
                  control={form.control}
                  name="makeRecurring"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-make-recurring"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-sm font-medium text-purple-900">
                          Make this a recurring appointment
                        </FormLabel>
                        <p className="text-xs text-purple-700">
                          Automatically schedule future grooming appointments based on a repeating schedule
                        </p>
                      </div>
                    </FormItem>
                  )}
                />

                {form.watch("makeRecurring") && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    <FormField
                      control={form.control}
                      name="frequency"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Frequency</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger data-testid="select-frequency">
                                <SelectValue placeholder="Select frequency" />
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
                          <FormLabel>Preferred Day (Optional)</FormLabel>
                          <Select 
                            value={field.value?.toString()} 
                            onValueChange={(value) => field.onChange(value === "flexible" ? undefined : parseInt(value))}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-day-of-week">
                                <SelectValue placeholder="Flexible" />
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

                    <FormField
                      control={form.control}
                      name="recurringEndDate"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-2">
                          <FormLabel>End Date (Optional)</FormLabel>
                          <FormControl>
                            <Input 
                              type="date" 
                              {...field} 
                              data-testid="input-recurring-end-date"
                              placeholder="Leave empty for no end date"
                            />
                          </FormControl>
                          <p className="text-xs text-purple-600">
                            Leave empty to continue indefinitely
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createMutation.isPending}
              >
                {createMutation.isPending 
                  ? (appointment ? "Updating..." : "Creating...") 
                  : (appointment ? "Update Appointment" : "Create Appointment")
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