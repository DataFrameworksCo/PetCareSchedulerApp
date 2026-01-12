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
import { Check, ChevronsUpDown, Edit, LogOut, Clock, MapPin, Phone, User2, Heart, DollarSign, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertAppointmentSchema, type Client, type Pet, type AppointmentWithDetails } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatTime } from "@/lib/utils";
import { format, parse, isAfter } from "date-fns";
import { formatLocalDate } from "@/lib/date-utils";
import CheckoutModal from "./checkout-modal";
import MultiServiceAppointmentModal from "./multi-service-appointment-modal-simple";
import { useCurrentLocation } from "@/components/location-context";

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
  mode?: "view" | "edit";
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
  endDate: z.string().optional(),
  // Recurring appointment fields
  makeRecurring: z.boolean().optional().default(false),
  frequency: z.enum(["weekly", "biweekly", "monthly", "6-weeks", "8-weeks"]).optional(),
  recurringEndDate: z.string().optional(),
  dayOfWeek: z.number().min(0).max(6).optional(),
}).omit({
  organizationId: true,
  id: true,
  createdAt: true,
  updatedAt: true,
}).refine((data) => {
  // Validate endDate is after startDate for boarding appointments
  if (data.type === "boarding" && data.endDate && data.date) {
    const startDate = parse(data.date, 'yyyy-MM-dd', new Date());
    const endDate = parse(data.endDate, 'yyyy-MM-dd', new Date());
    return isAfter(endDate, startDate);
  }
  return true;
}, {
  message: "End date must be after start date",
  path: ["endDate"],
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
    const startDate = parse(data.date, 'yyyy-MM-dd', new Date());
    const endDate = parse(data.recurringEndDate, 'yyyy-MM-dd', new Date());
    return isAfter(endDate, startDate);
  }
  return true;
}, {
  message: "Recurring end date must be after start date",
  path: ["recurringEndDate"],
});

type FormData = z.infer<typeof formSchema>;

export default function AppointmentModal({ open, onOpenChange, appointment, selectedDate, mode = "edit" }: AppointmentModalProps) {
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [appointmentType, setAppointmentType] = useState<"client" | "walkin">("client");
  const [breedOpen, setBreedOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [multiServiceMode, setMultiServiceMode] = useState(false);
  const { currentLocationId } = useCurrentLocation();
  
  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: (appointmentId: number) => 
      apiRequest("POST", `/api/appointments/${appointmentId}/check-in`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      if (currentLocationId) {
        queryClient.invalidateQueries({ queryKey: ["/api/appointments", currentLocationId] });
      }
      toast({ title: "Success", description: "Appointment checked in successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to check in appointment",
        variant: "destructive"
      });
    }
  });

  const handleCheckIn = (appointmentId: number) => {
    checkInMutation.mutate(appointmentId);
  };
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
      locationId: appointment?.locationId || currentLocationId || 1,
      type: appointment?.type || "grooming",
      date: appointment?.date || selectedDate || format(new Date(), 'yyyy-MM-dd'),
      endDate: appointment?.endDate || "",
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
      // Recurring appointment defaults
      makeRecurring: false,
      frequency: undefined,
      recurringEndDate: "",
      dayOfWeek: undefined,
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
        endDate: appointment.endDate || "",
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
        locationId: currentLocationId || 1,
        type: "grooming",
        date: selectedDate || format(new Date(), 'yyyy-MM-dd'),
        endDate: "",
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

  // Watch for service type changes to clear endDate when not boarding
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "type" && value.type !== "boarding") {
        form.setValue("endDate", "");
      } else if (name === "type" && value.type === "boarding" && value.date && !value.endDate) {
        // Auto-set endDate to the next day when boarding is selected
        const startDate = parse(value.date, 'yyyy-MM-dd', new Date());
        const nextDay = new Date(startDate);
        nextDay.setDate(nextDay.getDate() + 1);
        form.setValue("endDate", format(nextDay, 'yyyy-MM-dd'));
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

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

  // Update location when locations are loaded or current location changes
  useEffect(() => {
    if (currentLocationId && !appointment) {
      form.setValue("locationId", currentLocationId);
    } else if (locations.length > 0 && !appointment && !currentLocationId) {
      form.setValue("locationId", locations[0].id);
    }
  }, [locations, appointment, form, currentLocationId]);

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Remove checkInImmediately from the appointment data
      const { checkInImmediately, makeRecurring, frequency, recurringEndDate, dayOfWeek, ...appointmentData } = data;
      
      if (makeRecurring) {
        // Create recurring schedule instead of single appointment
        if (!appointmentData.clientId || !appointmentData.petId) {
          throw new Error("Please select both client and pet for recurring appointments");
        }
        
        // Calculate dayOfWeek from the selected date
        const selectedDate = new Date(appointmentData.date);
        const calculatedDayOfWeek = selectedDate.getDay(); // 0 = Sunday, 6 = Saturday
        
        const recurringData = {
          clientId: appointmentData.clientId,
          petId: appointmentData.petId,
          locationId: appointmentData.locationId,
          serviceTemplateId: null,
          frequency: frequency,
          dayOfWeek: dayOfWeek !== undefined ? dayOfWeek : calculatedDayOfWeek,
          preferredTime: appointmentData.time,
          startDate: appointmentData.date,
          endDate: recurringEndDate || null,
          isActive: true,
          nextScheduledDate: appointmentData.date,
          autoBook: false,
          lastBooked: null,
        };
        
        console.log("Creating recurring schedule with data:", recurringData);
        const response: any = await apiRequest("POST", "/api/recurring-schedules", recurringData);
        return response;
      }
      
      // Calculate boarding days if this is a boarding appointment with endDate
      if (appointmentData.type === "boarding" && appointmentData.endDate && appointmentData.date) {
        const startDate = new Date(appointmentData.date);
        const endDate = new Date(appointmentData.endDate);
        const timeDiff = endDate.getTime() - startDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
        appointmentData.boardingDays = daysDiff;
      }
      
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
      
      // Create the appointment
      const response: any = await apiRequest("POST", "/api/appointments", appointmentData);
      
      // Removed automatic check-in functionality - appointments must be manually checked in
      
      return response;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/recurring-schedules"] });
      if (variables.locationId) {
        queryClient.invalidateQueries({ queryKey: ["/api/appointments", variables.locationId] });
      }
      
      const isRecurring = variables.makeRecurring;
      toast({ 
        title: "Success", 
        description: isRecurring 
          ? "Recurring schedule created successfully! Appointments will appear on the calendar."
          : "Appointment created successfully" 
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      toast({ title: "Error", description: `Failed to create appointment: ${error.message}`, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => {
      // Remove checkInImmediately from the appointment data
      const { checkInImmediately, ...appointmentData } = data;
      
      // Calculate boarding days if this is a boarding appointment with endDate
      if (appointmentData.type === "boarding" && appointmentData.endDate && appointmentData.date) {
        const startDate = new Date(appointmentData.date);
        const endDate = new Date(appointmentData.endDate);
        const timeDiff = endDate.getTime() - startDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
        appointmentData.boardingDays = daysDiff;
      }
      
      return apiRequest("PUT", `/api/appointments/${appointment?.id}`, appointmentData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      if (currentLocationId) {
        queryClient.invalidateQueries({ queryKey: ["/api/appointments", currentLocationId] });
      }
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

  const filteredPets = allPets.filter(pet => 
    pet.clientId === selectedClientId && !pet.deceased
  );

  // Check if we should show edit mode or view mode
  const shouldShowEdit = mode === "edit" || !appointment || isEditing;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto mx-4 my-2">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">
              {shouldShowEdit ? (appointment ? "Edit Appointment" : "Schedule New Appointment") : "Appointment Details"}
            </DialogTitle>
          </DialogHeader>
          
          {!shouldShowEdit && appointment ? (
            // View Mode - Show appointment details with action buttons
            <div className="space-y-6">
              {/* Appointment Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-4 h-4 rounded-full" 
                    style={{ backgroundColor: appointment.color || "#3b82f6" }}
                  />
                  <div>
                    <span className="text-2xl font-bold">{formatTime(appointment.time)}</span>
                    <Badge className="ml-3 bg-purple-100 text-purple-800 border-purple-200">
                      {appointment.type === "grooming" ? "Grooming" : "Boarding"}
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={`ml-2 ${
                        appointment.status === "checked-in" ? "bg-orange-50 text-orange-700 border-orange-200" :
                        appointment.status === "completed" ? "bg-green-50 text-green-700 border-green-200" :
                        "bg-blue-50 text-blue-700 border-blue-200"
                      }`}
                    >
                      {appointment.status === "checked-in" ? "Checked In" : 
                       appointment.status === "completed" ? "Completed" :
                       "Scheduled"}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-2">
                  {(appointment.status === "scheduled" || appointment.status === "late") && (
                    <Button 
                      variant="outline" 
                      onClick={() => handleCheckIn(appointment.id)}
                      className="text-orange-700 border-orange-200 hover:bg-orange-50"
                    >
                      <Clock size={14} className="mr-1" />
                      Check In
                    </Button>
                  )}
                  {(appointment.status === "checked-in" || appointment.status === "completed") && (
                    <Button 
                      variant="outline" 
                      onClick={() => setCheckoutModalOpen(true)}
                      className="text-green-700 border-green-200 hover:bg-green-50"
                    >
                      <LogOut size={14} className="mr-1" />
                      {appointment.status === "completed" ? "Update Checkout" : "Check Out"}
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(true)}
                    className="text-blue-700 border-blue-200 hover:bg-blue-50"
                  >
                    <Edit size={14} className="mr-1" />
                    Edit
                  </Button>
                </div>
              </div>

              {/* Client Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone size={16} />
                    Client Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-600">Name</p>
                      <p className="font-medium">
                        {appointment.client?.name || appointment.walkInClientName || "Walk-in Customer"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Phone</p>
                      <p className="font-medium">
                        {appointment.client?.phone || appointment.walkInContactNumber || "N/A"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Pet Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart size={16} />
                    Pet Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-600">Name</p>
                      <p className="font-medium">
                        {appointment.pet?.name || appointment.walkInPetName || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Breed</p>
                      <p className="font-medium">
                        {appointment.pet?.breed || appointment.walkInPetBreed || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Gender</p>
                      <p className="font-medium">
                        {appointment.pet?.gender?.replace("_", " ") || appointment.walkInPetGender?.replace("_", " ") || "N/A"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Appointment Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock size={16} />
                    Appointment Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-slate-600">Date</p>
                      <p className="font-medium">{new Date(appointment.date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Duration</p>
                      <p className="font-medium">{appointment.duration}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Location</p>
                      <p className="font-medium">{appointment.location?.name || "Main Location"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign size={16} />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-slate-600">Price</p>
                      <p className="font-medium">${appointment.price}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Payment Status</p>
                      <p className="font-medium">{appointment.paymentStatus || "Pending"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Payment Method</p>
                      <p className="font-medium">{appointment.paymentMethod || "Not set"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Activity Log */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText size={16} />
                    Activity Log
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {appointment.checkedInAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                        <span>Checked in at {new Date(appointment.checkedInAt).toLocaleString()}</span>
                      </div>
                    )}
                    {appointment.checkedOutAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Checked out at {new Date(appointment.checkedOutAt).toLocaleString()}</span>
                      </div>
                    )}
                    {appointment.serviceNotes && (
                      <div className="mt-4">
                        <p className="text-sm text-slate-600">Service Notes</p>
                        <p className="text-sm bg-slate-50 p-2 rounded">{appointment.serviceNotes}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            // Edit Mode - Show form
            <div className="space-y-4">
              {/* Multi-Service Toggle */}
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border">
                <div>
                  <p className="text-sm font-medium">Multi-Service Appointment</p>
                  <p className="text-xs text-gray-600">Book multiple services or boarding with grooming</p>
                </div>
                <Button
                  type="button"
                  variant={multiServiceMode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMultiServiceMode(!multiServiceMode)}
                >
                  {multiServiceMode ? "Switch to Single Service" : "Switch to Multi-Service"}
                </Button>
              </div>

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
                                        handleClientChange(client.id.toString());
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
            <div className={`grid grid-cols-1 gap-4 ${form.watch("type") === "boarding" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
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
                    <FormLabel>{form.watch("type") === "boarding" ? "Start Date" : "Date"}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch("type") === "boarding" && (
                <FormField
                  control={form.control}
                  name="endDate"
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
              )}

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

            {/* Recurring Appointment Section */}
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
                          Automatically schedule future appointments based on a repeating schedule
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
                        <FormItem>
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

            {/* Check-in immediately option for walk-ins - defaults to unchecked */}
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
                        Check this box to automatically check-in this walk-in appointment upon creation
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
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : appointment
                  ? "Update Appointment"
                  : "Create Appointment"}
              </Button>
            </div>
                </form>
              </Form>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Checkout Modal */}
      <CheckoutModal
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        appointment={appointment}
      />

      {/* Multi-Service Modal */}
      <MultiServiceAppointmentModal
        open={multiServiceMode}
        onOpenChange={setMultiServiceMode}
        selectedDate={selectedDate}
        initialTime={form.watch("time")}
        onComplete={() => {
          setMultiServiceMode(false);
          onOpenChange?.(false);
        }}
      />
    </>
  );
}