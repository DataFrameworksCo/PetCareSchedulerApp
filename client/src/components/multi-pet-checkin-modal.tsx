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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { User2, PawPrint, Phone, Mail, LogIn, Printer, Check, ChevronsUpDown } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Pet, Client } from "@shared/schema";

const checkInSchema = z.object({
  pets: z.array(z.object({
    petId: z.number(),
    notes: z.string().optional(),
    healthNotes: z.string().optional(),
    emergencyContact: z.string().optional(),
    selected: z.boolean(),
  })).refine((pets) => pets.some(pet => pet.selected), {
    message: "Please select at least one pet to check in",
  }),
  globalNotes: z.string().optional(),
  globalHealthNotes: z.string().optional(),
  globalEmergencyContact: z.string().optional(),
});

type CheckInFormData = z.infer<typeof checkInSchema>;

interface MultiPetCheckinModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client | null;
  onSuccess?: () => void;
  appointmentType?: 'grooming' | 'boarding';
}

export default function MultiPetCheckinModal({
  open,
  onOpenChange,
  client,
  onSuccess,
  appointmentType = 'grooming'
}: MultiPetCheckinModalProps) {
  const { toast } = useToast();
  const [selectedPets, setSelectedPets] = useState<Set<number>>(new Set());
  const [selectedClient, setSelectedClient] = useState<Client | null>(client);
  const [clientOpen, setClientOpen] = useState(false);

  // Fetch all clients for selection when no client is pre-selected
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    enabled: !client,
  });

  // Fetch client's pets
  const { data: pets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/clients", selectedClient?.id, "pets"],
    queryFn: async () => {
      if (!selectedClient?.id) return [];
      const response = await fetch(`/api/clients/${selectedClient.id}/pets`);
      if (!response.ok) throw new Error('Failed to fetch pets');
      return response.json();
    },
    enabled: !!selectedClient?.id,
  });

  // Filter out deceased pets
  const activePets = pets.filter(pet => !pet.deceased);

  // Update selected client when modal opens with a pre-selected client
  useEffect(() => {
    if (open) {
      setSelectedClient(client);
    }
  }, [open, client]);

  const form = useForm<CheckInFormData>({
    resolver: zodResolver(checkInSchema),
    defaultValues: {
      pets: [],
      globalNotes: "",
      globalHealthNotes: "",
      globalEmergencyContact: "",
    },
  });

  // Initialize form when pets data loads
  useEffect(() => {
    if (activePets.length > 0 && selectedClient) {
      const petFormData = activePets.map(pet => ({
        petId: pet.id,
        notes: "",
        healthNotes: "",
        emergencyContact: selectedClient.phone || "",
        selected: false,
      }));
      form.setValue("pets", petFormData);
      form.setValue("globalEmergencyContact", selectedClient.phone || "");
    }
  }, [activePets, selectedClient, form]);

  // Generate multi-pet check-in receipt
  const generateMultiPetReceipt = (appointments: any[]) => {
    const organizationName = 'Purrfectlea Pampered Pets';
    const currentTime = new Date().toLocaleDateString() + ' at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    
    const clientName = selectedClient?.name || 'Unknown Client';
    const phoneNumber = selectedClient?.phone || 'Not provided';

    const appointmentRows = appointments.map((apt, index) => {
      // Use pet data from appointment response (AppointmentWithDetails includes pet)
      const pet = apt.pet;
      const petName = pet?.name || 'Unknown Pet';
      const checkInTime = apt.checkedInAt ? new Date(apt.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : currentTime;
      
      return `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${index + 1}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;"><strong>${petName}</strong></td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${pet?.breed || 'Unknown'}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${checkInTime}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${apt.healthNotes || 'None'}</td>
        </tr>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Multi-Pet Check-In Receipt</title>
          <style>
            @page { margin: 0.5in; size: letter; }
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #333;
              margin: 0;
              padding: 20px;
            }
            .header {
              text-align: center;
              margin-bottom: 20px;
              padding-bottom: 15px;
              border-bottom: 2px solid #2563eb;
            }
            .header h1 {
              margin: 0 0 5px 0;
              font-size: 24px;
              color: #2563eb;
              font-weight: bold;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 15px;
            }
            th {
              background-color: #f3f4f6;
              padding: 10px;
              text-align: left;
              border-bottom: 2px solid #2563eb;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${organizationName}</h1>
            <p style="margin: 0; font-size: 14px;">Multi-Pet Check-In Receipt</p>
            <p style="margin: 5px 0 0 0; font-size: 11px; color: #666;">Generated on ${currentTime}</p>
          </div>
          
          <div style="margin-bottom: 20px;">
            <p style="margin: 5px 0;"><strong>Client:</strong> ${clientName}</p>
            <p style="margin: 5px 0;"><strong>Phone:</strong> ${phoneNumber}</p>
            <p style="margin: 5px 0;"><strong>Total Pets Checked In:</strong> ${appointments.length}</p>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Pet Name</th>
                <th>Breed</th>
                <th>Check-In Time</th>
                <th>Health Notes</th>
              </tr>
            </thead>
            <tbody>
              ${appointmentRows}
            </tbody>
          </table>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 11px; color: #666;">
            <p>Thank you for choosing ${organizationName}!</p>
          </div>
        </body>
      </html>
    `;
  };

  const showPrintReceipt = (appointments: any[]) => {
    const content = generateMultiPetReceipt(appointments);
    const newWindow = window.open('', '_blank', 'width=800,height=600');
    if (newWindow) {
      newWindow.document.write(content);
      newWindow.document.close();
      
      // Focus the window and trigger print dialog
      setTimeout(() => {
        newWindow.focus();
        newWindow.print();
      }, 500);
    } else {
      toast({
        title: "Print Window Blocked",
        description: "Unable to open print window. Please check your browser's popup blocker settings.",
        variant: "destructive"
      });
    }
  };

  const checkInMutation = useMutation({
    mutationFn: async (data: CheckInFormData) => {
      const selectedPetData = data.pets.filter(pet => pet.selected);
      
      // Create appointments for each selected pet
      const appointments = await Promise.all(
        selectedPetData.map(async (petData) => {
          const pet = activePets.find(p => p.id === petData.petId);
          if (!pet) throw new Error(`Pet not found: ${petData.petId}`);

          // Create appointment
          const appointmentResponse = await apiRequest("POST", "/api/appointments", {
            clientId: selectedClient?.id,
            petId: pet.id,
            locationId: 1, // Default location
            type: appointmentType,
            date: new Date().toISOString().split('T')[0],
            time: new Date().toTimeString().slice(0, 5),
            duration: appointmentType === 'boarding' ? "24 hours" : "60 minutes",
            status: "scheduled",
            notes: petData.notes || data.globalNotes || "",
            price: "0.00",
            isWalkIn: true,
          });

          const appointment = await appointmentResponse.json();

          // Check in the appointment - returns AppointmentWithDetails including pet data
          const checkInResponse = await apiRequest("POST", `/api/appointments/${appointment.id}/check-in`, {
            notes: petData.notes || data.globalNotes || "",
            healthNotes: petData.healthNotes || data.globalHealthNotes || "",
            emergencyContact: petData.emergencyContact || data.globalEmergencyContact || selectedClient?.phone || "",
          });

          return checkInResponse.json();
        })
      );

      return appointments;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      
      // Extract appointments array from response (handles both wrapped and unwrapped structures)
      const appointments = (data as any).appointments || (Array.isArray(data) ? data : []);
      
      // Show print receipt with appointment details (includes pet data from AppointmentWithDetails)
      showPrintReceipt(appointments);
      
      toast({ 
        title: "Success", 
        description: `Successfully checked in ${appointments.length} pet${appointments.length > 1 ? 's' : ''}` 
      });
      onOpenChange(false);
      form.reset();
      setSelectedPets(new Set());
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to check in pets", 
        variant: "destructive" 
      });
    },
  });

  const handlePetToggle = (petId: number, checked: boolean) => {
    const newSelectedPets = new Set(selectedPets);
    if (checked) {
      newSelectedPets.add(petId);
    } else {
      newSelectedPets.delete(petId);
    }
    setSelectedPets(newSelectedPets);

    // Update form data
    const currentPets = form.getValues("pets");
    const updatedPets = currentPets.map(pet => 
      pet.petId === petId ? { ...pet, selected: checked } : pet
    );
    form.setValue("pets", updatedPets);
  };

  const handleSubmit = (data: CheckInFormData) => {
    checkInMutation.mutate(data);
  };

  const handleApplyGlobal = (field: 'notes' | 'healthNotes' | 'emergencyContact') => {
    const globalValue = form.getValues(`global${field.charAt(0).toUpperCase() + field.slice(1)}` as keyof CheckInFormData) as string;
    const currentPets = form.getValues("pets");
    const updatedPets = currentPets.map(pet => ({
      ...pet,
      [field]: globalValue
    }));
    form.setValue("pets", updatedPets);
    toast({ 
      title: "Applied", 
      description: `${field === 'healthNotes' ? 'Health notes' : field === 'emergencyContact' ? 'Emergency contact' : 'Notes'} applied to all pets` 
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LogIn className="h-5 w-5" />
            Multi-Pet Check In{selectedClient ? ` - ${selectedClient.name}` : ''}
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
                <CardTitle className="text-base">Global Settings (Apply to All Pets)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalNotes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Previous Service Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              placeholder="Any observations from previous visits or general notes..."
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
                      name="globalHealthNotes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Service Requirements</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              placeholder="Health conditions, medications, behavioral notes, special requirements..."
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
                      onClick={() => handleApplyGlobal('healthNotes')}
                    >
                      Apply to All
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="globalEmergencyContact"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Emergency Contact (Optional)</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="Emergency contact name and phone number"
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
                      onClick={() => handleApplyGlobal('emergencyContact')}
                    >
                      Apply to All
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pet Selection - only show when client is selected */}
            {selectedClient && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <PawPrint className="h-4 w-4" />
                    Select Pets to Check In ({selectedPets.size} selected)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activePets.length === 0 ? (
                    <p className="text-muted-foreground">No active pets found for this client.</p>
                  ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activePets.map((pet, index) => (
                      <Card key={pet.id} className={`border-2 ${selectedPets.has(pet.id) ? 'border-primary bg-primary/5' : 'border-border'}`}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedPets.has(pet.id)}
                              onCheckedChange={(checked) => handlePetToggle(pet.id, !!checked)}
                            />
                            <div className="flex-1">
                              <h4 className="font-medium">{pet.name}</h4>
                              <div className="flex gap-2 text-xs text-muted-foreground">
                                <Badge variant="outline">{pet.breed}</Badge>
                                {pet.gender && <Badge variant="outline">{pet.gender}</Badge>}
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        {selectedPets.has(pet.id) && (
                          <CardContent className="pt-0 space-y-3">
                            <FormField
                              control={form.control}
                              name={`pets.${index}.notes`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">Previous Service Notes (Optional)</FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      {...field} 
                                      placeholder="Any observations from previous visits or general notes..."
                                      rows={2}
                                      className="text-xs"
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`pets.${index}.healthNotes`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">Current Service Requirements</FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      {...field} 
                                      placeholder="Health conditions, medications, behavioral notes, special requirements..."
                                      rows={2}
                                      className="text-xs"
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`pets.${index}.emergencyContact`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">Emergency Contact (Optional)</FormLabel>
                                  <FormControl>
                                    <Input 
                                      {...field} 
                                      placeholder="Emergency contact name and phone number"
                                      className="text-xs"
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                          </CardContent>
                        )}
                      </Card>
                    ))}
                  </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Separator />

            {/* Form Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={checkInMutation.isPending || selectedPets.size === 0 || !selectedClient}
                className="flex items-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                {checkInMutation.isPending 
                  ? "Checking In..." 
                  : `Check In ${selectedPets.size} Pet${selectedPets.size !== 1 ? 's' : ''}`
                }
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}