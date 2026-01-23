import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { CalendarDays, ChevronsUpDown, Check } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { formatLocalDate } from "@/lib/date-utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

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

const multiServiceAppointmentSchema = z.object({
  clientId: z.number().optional(),
  petId: z.number().optional(),
  locationId: z.number().min(1, "Location is required"),
  // Simple service selection
  hasGrooming: z.boolean().default(false),
  hasBoarding: z.boolean().default(false),
  // Grooming details
  groomingDate: z.string().optional(),
  groomingTime: z.string().optional(),
  groomingType: z.enum(["full-grooming", "bath-only"]).optional(),
  groomingPrice: z.string().optional(),
  groomingNotes: z.string().optional(),
  // Boarding details
  boardingStartDate: z.string().optional(),
  boardingEndDate: z.string().optional(),
  boardingPrice: z.string().optional(),
  boardingNotes: z.string().optional(),
  // General
  notes: z.string().optional(),
  color: z.string().default("#3b82f6"),
  isWalkIn: z.boolean().default(false),
  walkInClientName: z.string().optional(),
  walkInPetName: z.string().optional(),
  walkInPetBreed: z.string().optional(),
  walkInPetGender: z.string().optional(),
  walkInContactNumber: z.string().optional(),
}).refine((data) => {
  return data.hasGrooming || data.hasBoarding;
}, {
  message: "Please select at least one service",
  path: ["hasGrooming"],
}).refine((data) => {
  if (data.hasGrooming && !data.groomingDate) {
    return false;
  }
  return true;
}, {
  message: "Grooming date is required",
  path: ["groomingDate"],
}).refine((data) => {
  if (data.hasBoarding && (!data.boardingStartDate || !data.boardingEndDate)) {
    return false;
  }
  return true;
}, {
  message: "Boarding start and end dates are required",
  path: ["boardingStartDate"],
}).refine((data) => {
  if (data.hasBoarding && data.hasGrooming && data.boardingStartDate && data.boardingEndDate && data.groomingDate) {
    const groomingDate = new Date(data.groomingDate);
    const startDate = new Date(data.boardingStartDate);
    const endDate = new Date(data.boardingEndDate);
    return groomingDate >= startDate && groomingDate <= endDate;
  }
  return true;
}, {
  message: "Grooming date must be within the boarding period",
  path: ["groomingDate"],
}).refine((data) => {
  if (data.isWalkIn && (!data.walkInContactNumber || !data.walkInPetName || !data.walkInPetBreed)) {
    return false;
  }
  return true;
}, {
  message: "Contact phone, pet name, and breed are required for walk-in appointments",
  path: ["walkInContactNumber"],
});

type MultiServiceAppointmentFormData = z.infer<typeof multiServiceAppointmentSchema>;

interface MultiServiceAppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: () => void;
  selectedDate?: string;
  initialTime?: string;
}

export default function MultiServiceAppointmentModal({ 
  open, 
  onOpenChange, 
  onComplete, 
  selectedDate, 
  initialTime 
}: MultiServiceAppointmentModalProps) {
  const { toast } = useToast();
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [breedOpen, setBreedOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);

  const form = useForm<MultiServiceAppointmentFormData>({
    resolver: zodResolver(multiServiceAppointmentSchema),
    defaultValues: {
      hasGrooming: false,
      hasBoarding: false,
      groomingDate: selectedDate || formatLocalDate(new Date()),
      groomingTime: initialTime || "10:00",
      groomingType: "full-grooming",
      groomingPrice: "",
      groomingNotes: "",
      boardingStartDate: selectedDate || formatLocalDate(new Date()),
      boardingEndDate: "",
      boardingPrice: "",
      boardingNotes: "",
      notes: "",
      color: "#3b82f6",
      isWalkIn: false,
    },
  });

  const { data: clients = [] } = useQuery({
    queryKey: ["/api/clients"],
    enabled: open && !isWalkIn,
  });

  const { data: pets = [] } = useQuery({
    queryKey: ["/api/pets"],
    enabled: open && !isWalkIn,
  });

  const { data: locations = [] } = useQuery({
    queryKey: ["/api/locations"],
    enabled: open,
  });

  const selectedClientId = form.watch("clientId");
  // Exclude deceased pets from selection
  const clientPets = pets.filter(pet => pet.clientId === selectedClientId && !pet.deceased);
  const hasGrooming = form.watch("hasGrooming");
  const hasBoarding = form.watch("hasBoarding");

  const createMultiServiceAppointmentMutation = useMutation({
    mutationFn: async (data: MultiServiceAppointmentFormData) => {
      // Convert the simplified form data to individual appointments
      const appointments = [];
      
      if (data.hasGrooming) {
        appointments.push({
          clientId: data.clientId,
          petId: data.petId,
          locationId: data.locationId,
          type: "grooming",
          date: data.groomingDate,
          time: data.groomingTime,
          duration: "60",
          price: data.groomingPrice,
          notes: data.groomingNotes,
          groomingType: data.groomingType,
          color: data.color,
          isWalkIn: data.isWalkIn,
          walkInClientName: data.walkInClientName,
          walkInPetName: data.walkInPetName,
          walkInPetBreed: data.walkInPetBreed,
          walkInPetGender: data.walkInPetGender,
          walkInContactNumber: data.walkInContactNumber,
        });
      }
      
      if (data.hasBoarding) {
        const startDate = new Date(data.boardingStartDate!);
        const endDate = new Date(data.boardingEndDate!);
        const boardingDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        
        // Calculate total boarding price (price per day * number of days)
        const pricePerDay = parseFloat(data.boardingPrice || "0");
        const totalBoardingPrice = (pricePerDay * boardingDays).toFixed(2);
        
        appointments.push({
          clientId: data.clientId,
          petId: data.petId,
          locationId: data.locationId,
          type: "boarding",
          date: data.boardingStartDate,
          endDate: data.boardingEndDate,
          boardingDays: boardingDays,
          time: "09:00",
          duration: "All day",
          price: totalBoardingPrice,
          notes: data.boardingNotes,
          color: data.color,
          isWalkIn: data.isWalkIn,
          walkInClientName: data.walkInClientName,
          walkInPetName: data.walkInPetName,
          walkInPetBreed: data.walkInPetBreed,
          walkInPetGender: data.walkInPetGender,
          walkInContactNumber: data.walkInContactNumber,
        });
      }
      
      // Create appointments individually
      const results = [];
      for (const appointment of appointments) {
        const response = await apiRequest("POST", "/api/appointments", appointment);
        results.push(response);
      }
      
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({
        title: "Success",
        description: "Appointments created successfully",
      });
      onComplete?.();
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create appointments",
        variant: "destructive",
      });
    },
  });

  const calculateBoardingDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const onSubmit = (data: MultiServiceAppointmentFormData) => {
    createMultiServiceAppointmentMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            Multi-Service Appointment
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="client" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="client">Client Info</TabsTrigger>
                <TabsTrigger value="services">Services</TabsTrigger>
              </TabsList>

              <TabsContent value="client" className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="walkIn"
                    checked={isWalkIn}
                    onCheckedChange={(checked) => {
                      setIsWalkIn(checked as boolean);
                      form.setValue("isWalkIn", checked as boolean);
                    }}
                  />
                  <Label htmlFor="walkIn">Walk-in appointment</Label>
                </div>

                {isWalkIn ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="walkInClientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client Name</FormLabel>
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
                          <FormLabel>Contact Number <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input placeholder="Enter phone number" {...field} />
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
                          <FormLabel>Pet Name <span className="text-red-500">*</span></FormLabel>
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
                          <FormLabel>Pet Breed <span className="text-red-500">*</span></FormLabel>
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
                          <Select onValueChange={field.onChange}>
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
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                          <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select pet" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {clientPets.map((pet) => (
                                <SelectItem key={pet.id} value={pet.id.toString()}>
                                  {pet.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="locationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locations.map((location) => (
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
              </TabsContent>

              <TabsContent value="services" className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Select Services</h3>
                  
                  {/* Service Selection Checkboxes */}
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="hasGrooming"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="text-base font-medium">
                              Pet Grooming
                            </FormLabel>
                            <p className="text-sm text-muted-foreground">
                              Full grooming service including bath, cut, and styling
                            </p>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="hasBoarding"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="text-base font-medium">
                              Pet Boarding
                            </FormLabel>
                            <p className="text-sm text-muted-foreground">
                              Overnight boarding with care and supervision
                            </p>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Grooming Details */}
                  {hasGrooming && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Grooming Details</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="groomingDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Grooming Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="groomingTime"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Grooming Time</FormLabel>
                                <FormControl>
                                  <Input type="time" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={form.control}
                          name="groomingType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Grooming Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select grooming type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="full-grooming">Full Grooming (Bath, Cut & Style)</SelectItem>
                                  <SelectItem value="bath-only">Bath Only</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="groomingPrice"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Price (optional)</FormLabel>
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
                          name="groomingNotes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Grooming Notes</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Special grooming instructions..." {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </CardContent>
                    </Card>
                  )}

                  {/* Boarding Details */}
                  {hasBoarding && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Boarding Details</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="boardingStartDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Start Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="boardingEndDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>End Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        {form.watch("boardingStartDate") && form.watch("boardingEndDate") && (
                          <div className="flex gap-2 flex-wrap">
                            <Badge variant="outline" className="w-fit">
                              {calculateBoardingDays(form.watch("boardingStartDate"), form.watch("boardingEndDate"))} days
                            </Badge>
                            {form.watch("boardingPrice") && (
                              <Badge variant="secondary" className="w-fit">
                                Total: ${(parseFloat(form.watch("boardingPrice")) * calculateBoardingDays(form.watch("boardingStartDate"), form.watch("boardingEndDate"))).toFixed(2)}
                              </Badge>
                            )}
                          </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="boardingPrice"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Price per day (optional)</FormLabel>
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
                          name="boardingNotes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Boarding Notes</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Special boarding instructions..." {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </CardContent>
                    </Card>
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>General Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="General notes for this appointment..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>
            </Tabs>

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createMultiServiceAppointmentMutation.isPending}
              >
                {createMultiServiceAppointmentMutation.isPending ? "Creating..." : "Create Appointments"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}