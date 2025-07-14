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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertAppointmentSchema, type Client, type Pet, type AppointmentWithDetails } from "@shared/schema";

// Common dog breeds list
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

interface AppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment?: AppointmentWithDetails;
  selectedDate?: string;
}

const formSchema = insertAppointmentSchema.extend({
  clientId: z.coerce.number().optional(),
  petId: z.coerce.number().optional(),
  locationId: z.coerce.number(),
  checkInImmediately: z.boolean().optional(),
  isWalkIn: z.boolean().optional(),
  walkInPetName: z.string().optional(),
  walkInPetBreed: z.string().optional(),
  walkInPetGender: z.string().optional(),
  walkInContactNumber: z.string().optional(),
  walkInClientName: z.string().optional(),
  color: z.string().optional(),
}).omit({
  organizationId: true,
  id: true,
  createdAt: true,
  updatedAt: true,
});

type FormData = z.infer<typeof formSchema>;

export default function AppointmentModal({ open, onOpenChange, appointment, selectedDate }: AppointmentModalProps) {
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [appointmentType, setAppointmentType] = useState<"client" | "walkin">("client");
  const [breedOpen, setBreedOpen] = useState(false);
  const { toast } = useToast();

  // Fetch closure dates and business hours for validation
  const { data: closureDates = [] } = useQuery({
    queryKey: ["/api/closure-dates"],
  });

  const { data: businessHours = [] } = useQuery({
    queryKey: ["/api/business-hours"],
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      clientId: appointment?.clientId || undefined,
      petId: appointment?.petId || undefined,
      locationId: appointment?.locationId || 2, // Default to Main Location
      type: appointment?.type || "grooming",
      date: appointment?.date || selectedDate || new Date().toISOString().split('T')[0],
      time: appointment?.time || "09:00",
      duration: appointment?.duration || "1 hour",
      status: appointment?.status || "scheduled",
      notes: appointment?.notes || "",
      price: appointment?.price || "",
      checkInImmediately: false,
      isWalkIn: appointment?.isWalkIn || false,
      walkInPetName: appointment?.walkInPetName || "",
      walkInPetBreed: appointment?.walkInPetBreed || "",
      walkInPetGender: appointment?.walkInPetGender || "",
      walkInContactNumber: appointment?.walkInContactNumber || "",
      walkInClientName: appointment?.walkInClientName || "",
      color: appointment?.color || "#3b82f6",
    },
  });

  // Reset form when appointment changes and auto-detect appointment type
  useEffect(() => {
    if (appointment) {
      // Auto-detect appointment type based on existing data
      const isWalkIn = appointment.isWalkIn || (!appointment.clientId && !appointment.petId);
      setAppointmentType(isWalkIn ? "walkin" : "client");
      
      form.reset({
        clientId: appointment.clientId || undefined,
        petId: appointment.petId || undefined,
        locationId: appointment.locationId,
        type: appointment.type,
        date: appointment.date,
        time: appointment.time,
        duration: appointment.duration,
        status: appointment.status,
        notes: appointment.notes || "",
        price: appointment.price || "",
        checkInImmediately: false,
        isWalkIn: isWalkIn,
        walkInPetName: appointment.walkInPetName || "",
        walkInPetBreed: appointment.walkInPetBreed || "",
        walkInPetGender: appointment.walkInPetGender || "",
        walkInContactNumber: appointment.walkInContactNumber || "",
        walkInClientName: appointment.walkInClientName || "",
        color: appointment.color || "#3b82f6",
      });
      setSelectedClientId(appointment.clientId);
    } else if (selectedDate) {
      // New appointment - default to client type
      setAppointmentType("client");
      form.reset({
        clientId: undefined,
        petId: undefined,
        locationId: 2, // Default to Main Location
        type: "grooming",
        date: selectedDate,
        time: "09:00",
        duration: "1 hour",
        status: "scheduled",
        notes: "",
        price: "",
        checkInImmediately: false,
        isWalkIn: false,
        walkInPetName: "",
        walkInPetBreed: "",
        walkInPetGender: "",
        walkInContactNumber: "",
        walkInClientName: "",
        color: "#3b82f6",
      });
      setSelectedClientId(null);
    }
  }, [appointment, selectedDate, form]);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    enabled: open,
  });

  const { data: allPets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/pets"],
    enabled: open,
  });

  const { data: locations = [] } = useQuery({
    queryKey: ["/api/locations"],
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      console.log("Create mutation called with data:", data);
      // Remove checkInImmediately from the appointment data
      const { checkInImmediately, ...appointmentData } = data;
      
      // For walk-in appointments, validate that walk-in fields are filled
      if (appointmentData.isWalkIn) {
        if (!appointmentData.walkInPetName || !appointmentData.walkInContactNumber) {
          throw new Error("Walk-in appointments require pet name and contact number");
        }
        // Clear regular client/pet IDs for walk-ins
        appointmentData.clientId = undefined;
        appointmentData.petId = undefined;
      } else {
        // For regular appointments, ensure client and pet are selected
        if (!appointmentData.clientId || !appointmentData.petId) {
          throw new Error("Please select both client and pet for regular appointments");
        }
        // Clear walk-in fields for regular appointments
        appointmentData.walkInPetName = undefined;
        appointmentData.walkInPetBreed = undefined;
        appointmentData.walkInPetGender = undefined;
        appointmentData.walkInContactNumber = undefined;
        appointmentData.walkInClientName = undefined;
      }
      
      console.log("Sending appointment data to API:", appointmentData);
      
      // Create the appointment
      const response: any = await apiRequest("POST", "/api/appointments", appointmentData);
      
      console.log("API response:", response);
      
      // If checkInImmediately is true, immediately check in the appointment
      if (checkInImmediately && response?.id) {
        await apiRequest("POST", `/api/appointments/${response.id}/check-in`, { 
          notes: appointmentData.notes || "Walk-in appointment - checked in immediately" 
        });
      }
      
      return response;
    },
    onSuccess: (response, variables) => {
      console.log("Appointment created successfully:", response);
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      const message = variables.checkInImmediately 
        ? "Appointment created and checked in successfully" 
        : "Appointment created successfully";
      toast({ title: "Success", description: message });
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      console.error("Create appointment error:", error);
      toast({ title: "Error", description: `Failed to create appointment: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => {
      // Remove checkInImmediately from the appointment data
      const { checkInImmediately, ...appointmentData } = data;
      return apiRequest("PUT", `/api/appointments/${appointment?.id}`, appointmentData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({ title: "Success", description: "Appointment updated successfully" });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update appointment", variant: "destructive" });
    },
  });

  // Check if a date is unavailable for appointments
  const isDateUnavailable = (date: string) => {
    const selectedDate = new Date(date);
    const dayOfWeek = selectedDate.getDay();
    
    // Check if it's a closure date
    const isClosed = (closureDates as any[]).some((closure: any) => closure.date === date);
    
    // Check if business is closed on this day of week
    const dayHours = (businessHours as any[]).find((h: any) => h.dayOfWeek === dayOfWeek);
    const isBusinessClosed = dayHours && !dayHours.isOpen;
    
    return isClosed || isBusinessClosed;
  };

  const onSubmit = (data: FormData) => {
    console.log("Form submitted with data:", data);
    console.log("Form errors:", form.formState.errors);
    
    // Validate that the selected date is available
    if (isDateUnavailable(data.date)) {
      toast({
        title: "Date Unavailable",
        description: "Cannot schedule appointments on this date. Please choose a different date.",
        variant: "destructive",
      });
      return;
    }

    // Update form data based on appointment type
    const formData = {
      ...data,
      isWalkIn: appointmentType === "walkin",
    };

    console.log("Submitting appointment with data:", formData);
    console.log("Appointment type:", appointmentType);

    if (appointment) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleClientChange = (clientId: string) => {
    const id = parseInt(clientId);
    setSelectedClientId(id);
    form.setValue("clientId", id);
    form.setValue("petId", undefined); // Reset pet selection
  };

  const filteredPets = allPets.filter(pet => pet.clientId === selectedClientId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto mx-4 my-2">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">
            {appointment ? "Edit Appointment" : "Schedule New Appointment"}
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
            {/* Appointment Type Tabs */}
            <Tabs value={appointmentType} onValueChange={(value: "client" | "walkin") => {
              setAppointmentType(value);
              form.setValue("isWalkIn", value === "walkin");
            }}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="client">Client Appointment</TabsTrigger>
                <TabsTrigger value="walkin">Walk in or Phone Appt</TabsTrigger>
              </TabsList>
              
              <TabsContent value="client" className="space-y-4">
                {/* Client and Pet Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client</FormLabel>
                        <Select
                          value={field.value ? field.value.toString() : ""}
                          onValueChange={handleClientChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a client..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map((client) => (
                              <SelectItem key={client.id} value={client.id.toString()}>
                                {client.name}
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
                    name="petId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pet</FormLabel>
                        <Select
                          value={field.value ? field.value.toString() : ""}
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          disabled={!selectedClientId}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a pet..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {filteredPets.map((pet) => (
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
              </TabsContent>
              
              <TabsContent value="walkin" className="space-y-4">
                {/* Walk-in Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                  <div className="sm:col-span-2">
                    <h3 className="text-sm font-medium text-blue-900 mb-2">Walk-in Customer Information</h3>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="walkInClientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter customer name" />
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
                        <FormLabel>Contact Phone Number *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter phone number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="walkInPetName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pet Name *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter pet name" />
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

                  <FormField
                    control={form.control}
                    name="walkInPetGender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pet Gender</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="female">Female</SelectItem>
                            <SelectItem value="female_spayed">Female (Spayed)</SelectItem>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="male_neutered">Male (Neutered)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>
            </Tabs>

            {/* Location Selection (common for both types) */}
            <FormField
              control={form.control}
              name="locationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <Select
                    value={field.value ? field.value.toString() : ""}
                    onValueChange={(value) => field.onChange(parseInt(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a location..." />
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

            {/* Common appointment fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="grooming">Grooming</SelectItem>
                        <SelectItem value="boarding">Boarding</SelectItem>
                        <SelectItem value="training">Training</SelectItem>
                        <SelectItem value="veterinary">Veterinary</SelectItem>
                        <SelectItem value="daycare">Daycare</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="confirmed">Confirmed</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                        <SelectItem value="no_show">No Show</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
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
                    <FormLabel>Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select duration" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="30 minutes">30 minutes</SelectItem>
                        <SelectItem value="1 hour">1 hour</SelectItem>
                        <SelectItem value="1.5 hours">1.5 hours</SelectItem>
                        <SelectItem value="2 hours">2 hours</SelectItem>
                        <SelectItem value="2.5 hours">2.5 hours</SelectItem>
                        <SelectItem value="3 hours">3 hours</SelectItem>
                        <SelectItem value="4 hours">4 hours</SelectItem>
                        <SelectItem value="All day">All day</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="$0.00" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Color Picker */}
            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Appointment Color</FormLabel>
                  <div className="flex items-center space-x-2">
                    <FormControl>
                      <Input
                        type="color"
                        value={field.value}
                        onChange={field.onChange}
                        className="w-16 h-10 rounded border cursor-pointer"
                      />
                    </FormControl>
                    <span className="text-sm text-muted-foreground">
                      Choose a color for this appointment
                    </span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Any special notes or instructions..." rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Check-in immediately option for walk-ins */}
            {appointmentType === "walkin" && (
              <FormField
                control={form.control}
                name="checkInImmediately"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 bg-green-50">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-sm font-medium">
                        Check-in Immediately
                      </FormLabel>
                      <p className="text-xs text-muted-foreground">
                        Automatically check-in this walk-in appointment upon creation
                      </p>
                    </div>
                  </FormItem>
                )}
              />
            )}

            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="button" 
                disabled={createMutation.isPending || updateMutation.isPending}
                onClick={() => {
                  console.log("Create Appointment button clicked");
                  console.log("Form is valid:", form.formState.isValid);
                  console.log("Form errors:", form.formState.errors);
                  console.log("Form values:", form.getValues());
                  
                  // Force submit the form
                  form.handleSubmit(onSubmit)();
                }}
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : appointment
                  ? "Update Appointment"
                  : "Create Appointment"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}