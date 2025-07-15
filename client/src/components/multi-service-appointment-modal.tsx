import { useState } from "react";
import { format, addDays, isSameDay } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, Clock, PawPrint, MapPin, User2, Plus, Trash2, AlertCircle } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const multiServiceAppointmentSchema = z.object({
  clientId: z.number().optional(),
  petId: z.number().optional(),
  locationId: z.number().min(1, "Location is required"),
  services: z.array(z.object({
    type: z.string().min(1, "Service type is required"),
    date: z.string().min(1, "Date is required"),
    time: z.string().min(1, "Time is required"),
    duration: z.string().min(1, "Duration is required"),
    endDate: z.string().optional(), // For boarding services
    boardingDays: z.number().optional(),
    price: z.string().optional(),
    notes: z.string().optional(),
    // For boarding services with grooming on specific days
    groomingDays: z.array(z.object({
      date: z.string(),
      time: z.string(),
      services: z.array(z.string()), // Array of grooming service types
    })).optional(),
  })).min(1, "At least one service is required"),
  notes: z.string().optional(),
  isWalkIn: z.boolean().default(false),
  walkInClientName: z.string().optional(),
  walkInPetName: z.string().optional(),
  walkInPetBreed: z.string().optional(),
  walkInPetGender: z.string().optional(),
  walkInContactNumber: z.string().optional(),
});

type MultiServiceAppointmentFormData = z.infer<typeof multiServiceAppointmentSchema>;

interface MultiServiceAppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: () => void;
  selectedDate?: string;
  initialTime?: string;
}

const SERVICE_TYPES = [
  { value: "grooming", label: "Pet Grooming", duration: "60", hasDateRange: false },
  { value: "boarding", label: "Pet Boarding", duration: "1440", hasDateRange: true }, // 24 hours
  { value: "veterinary", label: "Veterinary Care", duration: "30", hasDateRange: false },
  { value: "daycare", label: "Pet Daycare", duration: "480", hasDateRange: false }, // 8 hours
  { value: "training", label: "Pet Training", duration: "60", hasDateRange: false },
  { value: "checkup", label: "Health Checkup", duration: "30", hasDateRange: false },
  { value: "vaccination", label: "Vaccination", duration: "15", hasDateRange: false },
  { value: "surgery", label: "Surgery", duration: "120", hasDateRange: false },
];

const GROOMING_SERVICES = [
  { value: "full-grooming", label: "Full Grooming" },
  { value: "bath-only", label: "Bath Only" },
  { value: "nail-trim", label: "Nail Trim" },
  { value: "teeth-cleaning", label: "Teeth Cleaning" },
  { value: "ear-cleaning", label: "Ear Cleaning" },
  { value: "flea-treatment", label: "Flea Treatment" },
];

export default function MultiServiceAppointmentModal({ 
  open, 
  onOpenChange, 
  onComplete,
  selectedDate,
  initialTime 
}: MultiServiceAppointmentModalProps) {
  const { toast } = useToast();
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [selectedServiceDates, setSelectedServiceDates] = useState<{ [key: number]: { startDate: Date | null, endDate: Date | null } }>({});

  const form = useForm<MultiServiceAppointmentFormData>({
    resolver: zodResolver(multiServiceAppointmentSchema),
    defaultValues: {
      services: [{
        type: "grooming",
        date: selectedDate || format(new Date(), "yyyy-MM-dd"),
        time: initialTime || "10:00",
        duration: "60",
        price: "",
        notes: "",
      }],
      notes: "",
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
  const clientPets = pets.filter(pet => pet.clientId === selectedClientId);
  const services = form.watch("services");

  const createMultiServiceAppointmentMutation = useMutation({
    mutationFn: async (data: MultiServiceAppointmentFormData) => {
      const response = await apiRequest("POST", "/api/appointments/multi-service", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({
        title: "Success",
        description: "Multi-service appointment created successfully",
      });
      onComplete?.();
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create appointment",
        variant: "destructive",
      });
    },
  });

  const addService = () => {
    const newService = {
      type: "grooming",
      date: format(new Date(), "yyyy-MM-dd"),
      time: "10:00",
      duration: "60",
      price: "",
      notes: "",
    };
    form.setValue("services", [...services, newService]);
  };

  const removeService = (index: number) => {
    if (services.length > 1) {
      const newServices = services.filter((_, i) => i !== index);
      form.setValue("services", newServices);
    }
  };

  const updateServiceType = (index: number, type: string) => {
    const serviceType = SERVICE_TYPES.find(s => s.value === type);
    if (serviceType) {
      const updatedServices = [...services];
      updatedServices[index] = {
        ...updatedServices[index],
        type,
        duration: serviceType.duration,
      };
      form.setValue("services", updatedServices);
    }
  };

  const calculateBoardingDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getBoardingDatesArray = (startDate: string, endDate: string) => {
    const dates = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
      dates.push(format(new Date(dt), "yyyy-MM-dd"));
    }
    return dates;
  };

  const addGroomingDay = (serviceIndex: number, date: string) => {
    const updatedServices = [...services];
    const service = updatedServices[serviceIndex];
    
    if (!service.groomingDays) {
      service.groomingDays = [];
    }
    
    service.groomingDays.push({
      date,
      time: "10:00",
      services: ["full-grooming"]
    });
    
    form.setValue("services", updatedServices);
  };

  const removeGroomingDay = (serviceIndex: number, groomingDayIndex: number) => {
    const updatedServices = [...services];
    const service = updatedServices[serviceIndex];
    
    if (service.groomingDays) {
      service.groomingDays.splice(groomingDayIndex, 1);
    }
    
    form.setValue("services", updatedServices);
  };

  const updateGroomingDay = (serviceIndex: number, groomingDayIndex: number, field: string, value: any) => {
    const updatedServices = [...services];
    const service = updatedServices[serviceIndex];
    
    if (service.groomingDays && service.groomingDays[groomingDayIndex]) {
      service.groomingDays[groomingDayIndex] = {
        ...service.groomingDays[groomingDayIndex],
        [field]: value
      };
    }
    
    form.setValue("services", updatedServices);
  };

  const onSubmit = (data: MultiServiceAppointmentFormData) => {
    // Calculate boarding days for boarding services
    const processedServices = data.services.map(service => {
      if (service.type === 'boarding' && service.endDate) {
        return {
          ...service,
          boardingDays: calculateBoardingDays(service.date, service.endDate),
        };
      }
      return service;
    });

    const processedData = {
      ...data,
      services: processedServices,
    };

    createMultiServiceAppointmentMutation.mutate(processedData);
  };

  const handleDateRangeSelect = (serviceIndex: number, dates: { from: Date | undefined, to: Date | undefined }) => {
    if (dates.from) {
      const service = services[serviceIndex];
      const updatedServices = [...services];
      updatedServices[serviceIndex] = {
        ...service,
        date: format(dates.from, "yyyy-MM-dd"),
        endDate: dates.to ? format(dates.to, "yyyy-MM-dd") : undefined,
      };
      form.setValue("services", updatedServices);
    }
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
                          <FormLabel>Contact Number</FormLabel>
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
                          <FormLabel>Pet Name</FormLabel>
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
                          <FormControl>
                            <Input placeholder="Enter pet breed" {...field} />
                          </FormControl>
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
                          <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select client" />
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
                          <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select pet" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {clientPets.map((pet) => (
                                <SelectItem key={pet.id} value={pet.id.toString()}>
                                  {pet.name} - {pet.breed}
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

              <TabsContent value="services" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Services</h3>
                  <Button
                    type="button"
                    onClick={addService}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Service
                  </Button>
                </div>

                {services.map((service, index) => {
                  const serviceType = SERVICE_TYPES.find(s => s.value === service.type);
                  const isBoardingService = service.type === 'boarding';
                  
                  return (
                    <Card key={index} className="relative">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Service {index + 1}</CardTitle>
                          {services.length > 1 && (
                            <Button
                              type="button"
                              onClick={() => removeService(index)}
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Service Type</Label>
                            <Select 
                              value={service.type} 
                              onValueChange={(value) => updateServiceType(index, value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {SERVICE_TYPES.map((type) => (
                                  <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div>
                            <Label>Duration (minutes)</Label>
                            <Input 
                              value={service.duration} 
                              onChange={(e) => {
                                const updatedServices = [...services];
                                updatedServices[index] = { ...service, duration: e.target.value };
                                form.setValue("services", updatedServices);
                              }}
                            />
                          </div>
                        </div>

                        {isBoardingService ? (
                          <div className="space-y-4">
                            <div className="space-y-3">
                              <Label>Boarding Date Range</Label>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-sm text-gray-600">Start Date</Label>
                                  <Input
                                    type="date"
                                    value={service.date}
                                    onChange={(e) => {
                                      const updatedServices = [...services];
                                      updatedServices[index] = { ...service, date: e.target.value };
                                      form.setValue("services", updatedServices);
                                    }}
                                  />
                                </div>
                                <div>
                                  <Label className="text-sm text-gray-600">End Date</Label>
                                  <Input
                                    type="date"
                                    value={service.endDate || ""}
                                    onChange={(e) => {
                                      const updatedServices = [...services];
                                      updatedServices[index] = { ...service, endDate: e.target.value };
                                      form.setValue("services", updatedServices);
                                    }}
                                  />
                                </div>
                              </div>
                              {service.endDate && (
                                <Badge variant="outline" className="w-fit">
                                  {calculateBoardingDays(service.date, service.endDate)} days
                                </Badge>
                              )}
                            </div>

                            {/* Grooming Services During Boarding */}
                            {service.date && service.endDate && (
                              <div className="space-y-3 border-t pt-4">
                                <div className="flex items-center justify-between">
                                  <Label className="text-sm font-medium">Add Grooming Services During Boarding</Label>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const availableDates = getBoardingDatesArray(service.date, service.endDate!);
                                      const usedDates = service.groomingDays?.map(gd => gd.date) || [];
                                      const nextAvailableDate = availableDates.find(date => !usedDates.includes(date));
                                      if (nextAvailableDate) {
                                        addGroomingDay(index, nextAvailableDate);
                                      }
                                    }}
                                    className="flex items-center gap-1"
                                  >
                                    <Plus className="h-3 w-3" />
                                    Add Grooming Day
                                  </Button>
                                </div>
                                
                                {service.groomingDays && service.groomingDays.length > 0 && (
                                  <div className="space-y-2">
                                    {service.groomingDays.map((groomingDay, groomingIndex) => (
                                      <Card key={groomingIndex} className="p-3 bg-blue-50">
                                        <div className="space-y-3">
                                          <div className="flex items-center justify-between">
                                            <Label className="text-sm font-medium">
                                              Grooming Day {groomingIndex + 1}
                                            </Label>
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => removeGroomingDay(index, groomingIndex)}
                                              className="text-red-500 hover:text-red-700 h-6 w-6 p-0"
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </Button>
                                          </div>
                                          
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                              <Label className="text-xs text-gray-600">Date</Label>
                                              <Select
                                                value={groomingDay.date}
                                                onValueChange={(value) => updateGroomingDay(index, groomingIndex, 'date', value)}
                                              >
                                                <SelectTrigger className="h-8">
                                                  <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                  {getBoardingDatesArray(service.date, service.endDate!).map(date => (
                                                    <SelectItem key={date} value={date}>
                                                      {format(new Date(date), "MMM dd, yyyy")}
                                                    </SelectItem>
                                                  ))}
                                                </SelectContent>
                                              </Select>
                                            </div>
                                            <div>
                                              <Label className="text-xs text-gray-600">Time</Label>
                                              <Input
                                                type="time"
                                                value={groomingDay.time}
                                                onChange={(e) => updateGroomingDay(index, groomingIndex, 'time', e.target.value)}
                                                className="h-8"
                                              />
                                            </div>
                                          </div>
                                          
                                          <div>
                                            <Label className="text-xs text-gray-600">Grooming Services</Label>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                              {GROOMING_SERVICES.map(groomingService => (
                                                <div key={groomingService.value} className="flex items-center space-x-1">
                                                  <Checkbox
                                                    id={`grooming-${index}-${groomingIndex}-${groomingService.value}`}
                                                    checked={groomingDay.services.includes(groomingService.value)}
                                                    onCheckedChange={(checked) => {
                                                      const currentServices = groomingDay.services;
                                                      let newServices;
                                                      if (checked) {
                                                        newServices = [...currentServices, groomingService.value];
                                                      } else {
                                                        newServices = currentServices.filter(s => s !== groomingService.value);
                                                      }
                                                      updateGroomingDay(index, groomingIndex, 'services', newServices);
                                                    }}
                                                  />
                                                  <Label 
                                                    htmlFor={`grooming-${index}-${groomingIndex}-${groomingService.value}`}
                                                    className="text-xs"
                                                  >
                                                    {groomingService.label}
                                                  </Label>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        </div>
                                      </Card>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label>Date</Label>
                              <Input
                                type="date"
                                value={service.date}
                                onChange={(e) => {
                                  const updatedServices = [...services];
                                  updatedServices[index] = { ...service, date: e.target.value };
                                  form.setValue("services", updatedServices);
                                }}
                              />
                            </div>
                            <div>
                              <Label>Time</Label>
                              <Input
                                type="time"
                                value={service.time}
                                onChange={(e) => {
                                  const updatedServices = [...services];
                                  updatedServices[index] = { ...service, time: e.target.value };
                                  form.setValue("services", updatedServices);
                                }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Price (optional)</Label>
                            <Input
                              placeholder="0.00"
                              value={service.price}
                              onChange={(e) => {
                                const updatedServices = [...services];
                                updatedServices[index] = { ...service, price: e.target.value };
                                form.setValue("services", updatedServices);
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <Label>Service Notes</Label>
                          <Textarea
                            placeholder="Special instructions for this service..."
                            value={service.notes || ""}
                            onChange={(e) => {
                              const updatedServices = [...services];
                              updatedServices[index] = { ...service, notes: e.target.value };
                              form.setValue("services", updatedServices);
                            }}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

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
                {createMultiServiceAppointmentMutation.isPending ? "Creating..." : "Create Multi-Service Appointment"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}