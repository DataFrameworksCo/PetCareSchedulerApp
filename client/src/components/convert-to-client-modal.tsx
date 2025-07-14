import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { AppointmentWithDetails } from "@shared/schema";

interface ConvertToClientModalProps {
  appointment: AppointmentWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ConvertToClientModal({
  appointment,
  open,
  onOpenChange,
}: ConvertToClientModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    clientAddress: '',
    clientNotes: '',
    petName: '',
    petBreed: '',
    petGender: '',
    petAge: '',
    petWeight: '',
    petSpecialNotes: '',
  });

  // Pre-populate form with appointment data when modal opens
  useEffect(() => {
    if (appointment && open) {
      setFormData({
        clientName: appointment.walkInClientName || '',
        clientEmail: '',
        clientPhone: appointment.walkInContactNumber || '',
        clientAddress: '',
        clientNotes: appointment.notes ? `From appointment: ${appointment.notes}` : '',
        petName: appointment.walkInPetName || '',
        petBreed: appointment.walkInPetBreed || '',
        petGender: appointment.walkInPetGender || '',
        petAge: '',
        petWeight: '',
        petSpecialNotes: appointment.serviceNotes ? `From appointment: ${appointment.serviceNotes}` : '',
      });
    }
  }, [appointment, open]);

  const convertMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      // Create client first
      const clientResponse = await apiRequest("POST", "/api/clients", {
        name: data.clientName,
        email: data.clientEmail,
        phone: data.clientPhone,
        address: data.clientAddress,
        notes: data.clientNotes,
      });
      
      const client = await clientResponse.json();
      
      // Create pet
      const petResponse = await apiRequest("POST", "/api/pets", {
        clientId: client.id,
        name: data.petName,
        breed: data.petBreed,
        gender: data.petGender,
        age: data.petAge ? parseInt(data.petAge) : undefined,
        weight: data.petWeight,
        specialNotes: data.petSpecialNotes,
      });
      
      const pet = await petResponse.json();
      
      // Update appointment to link with client and pet
      const appointmentResponse = await apiRequest("PUT", `/api/appointments/${appointment?.id}`, {
        clientId: client.id,
        petId: pet.id,
        isWalkIn: false,
        walkInClientName: null,
        walkInPetName: null,
        walkInPetBreed: null,
        walkInPetGender: null,
        walkInContactNumber: null,
      });
      
      return appointmentResponse.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Walk-in customer converted to registered client successfully!",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      
      onOpenChange(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to convert to client",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      clientAddress: '',
      clientNotes: '',
      petName: '',
      petBreed: '',
      petGender: '',
      petAge: '',
      petWeight: '',
      petSpecialNotes: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.clientName || !formData.petName) {
      toast({
        title: "Error",
        description: "Client name and pet name are required",
        variant: "destructive",
      });
      return;
    }
    
    convertMutation.mutate(formData);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Convert Walk-in to Registered Client</DialogTitle>
          <DialogDescription>
            Create a new client profile and pet record for this walk-in customer. 
            Information from the appointment has been pre-filled where available.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Client Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Client Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="clientName">Client Name *</Label>
                <Input
                  id="clientName"
                  value={formData.clientName}
                  onChange={(e) => handleInputChange('clientName', e.target.value)}
                  placeholder="Enter client name"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="clientPhone">Phone Number</Label>
                <Input
                  id="clientPhone"
                  value={formData.clientPhone}
                  onChange={(e) => handleInputChange('clientPhone', e.target.value)}
                  placeholder="Phone number"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="clientEmail">Email</Label>
                <Input
                  id="clientEmail"
                  type="email"
                  value={formData.clientEmail}
                  onChange={(e) => handleInputChange('clientEmail', e.target.value)}
                  placeholder="Email address"
                />
              </div>
              
              <div>
                <Label htmlFor="clientAddress">Address</Label>
                <Input
                  id="clientAddress"
                  value={formData.clientAddress}
                  onChange={(e) => handleInputChange('clientAddress', e.target.value)}
                  placeholder="Street address"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="clientNotes">Client Notes</Label>
              <Textarea
                id="clientNotes"
                value={formData.clientNotes}
                onChange={(e) => handleInputChange('clientNotes', e.target.value)}
                placeholder="Any notes about the client"
                rows={3}
              />
              {appointment?.notes && (
                <p className="text-xs text-slate-500 mt-1">
                  Note: Appointment notes have been pre-filled above
                </p>
              )}
            </div>
          </div>

          {/* Pet Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Pet Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="petName">Pet Name *</Label>
                <Input
                  id="petName"
                  value={formData.petName}
                  onChange={(e) => handleInputChange('petName', e.target.value)}
                  placeholder="Pet name"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="petBreed">Breed</Label>
                <Input
                  id="petBreed"
                  value={formData.petBreed}
                  onChange={(e) => handleInputChange('petBreed', e.target.value)}
                  placeholder="Pet breed"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="petGender">Gender</Label>
                <Select
                  value={formData.petGender}
                  onValueChange={(value) => handleInputChange('petGender', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="female_spayed">Female (Spayed)</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="male_neutered">Male (Neutered)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="petAge">Age</Label>
                <Input
                  id="petAge"
                  type="number"
                  value={formData.petAge}
                  onChange={(e) => handleInputChange('petAge', e.target.value)}
                  placeholder="Age in years"
                />
              </div>
              
              <div>
                <Label htmlFor="petWeight">Weight</Label>
                <Input
                  id="petWeight"
                  value={formData.petWeight}
                  onChange={(e) => handleInputChange('petWeight', e.target.value)}
                  placeholder="Weight (e.g., 25 lbs)"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="petSpecialNotes">Special Notes</Label>
              <Textarea
                id="petSpecialNotes"
                value={formData.petSpecialNotes}
                onChange={(e) => handleInputChange('petSpecialNotes', e.target.value)}
                placeholder="Any special notes about the pet (medical conditions, behavior, etc.)"
                rows={3}
              />
              {appointment?.serviceNotes && (
                <p className="text-xs text-slate-500 mt-1">
                  Note: Service notes from appointment have been pre-filled above
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={convertMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={convertMutation.isPending}
            >
              {convertMutation.isPending ? 'Converting...' : 'Convert to Client'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}