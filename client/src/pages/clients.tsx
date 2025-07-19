import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MoreVertical, Plus, Search, Mail, Phone, MapPin, Edit, Trash2, PawPrint, ChevronDown, ChevronRight, Tag, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ClientModal from "@/components/client-modal-fixed";
import ClientFormInline from "@/components/client-form-inline";
import PetFormInline from "@/components/pet-form-inline";
import PetModal from "@/components/pet-modal";
import PetProfileDetailed from "@/components/pet-profile-detailed";
import ClientTags from "@/components/client-tags";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Client, Pet, AppointmentWithDetails, Tag as TagType } from "@shared/schema";

export default function Clients() {
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [showInlineForm, setShowInlineForm] = useState(false);
  const [showPetForm, setShowPetForm] = useState(false);
  const [petModalOpen, setPetModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | undefined>();
  const [selectedPet, setSelectedPet] = useState<Pet | undefined>();
  const [selectedClientId, setSelectedClientId] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedClients, setExpandedClients] = useState<Set<number>>(new Set());
  const { toast } = useToast();

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: pets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/pets"],
  });

  const { data: appointments = [] } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"],
  });

  const { data: tags = [] } = useQuery<TagType[]>({
    queryKey: ["/api/tags"],
  });

  // Get all client tags efficiently in a single API call
  const { data: allClientTags = [] } = useQuery({
    queryKey: ["/api/all-client-tags"],
    enabled: clients.length > 0,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Success", description: "Client deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete client", variant: "destructive" });
    },
  });

  const deletePetMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/pets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      // Clear selected pet if it was the one deleted
      setSelectedPet(undefined);
      toast({ title: "Success", description: "Pet deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete pet", variant: "destructive" });
    },
  });

  const addPetTagMutation = useMutation({
    mutationFn: ({ petId, tagId }: { petId: number; tagId: number }) => 
      apiRequest("POST", `/api/pets/${petId}/tags`, { tagId }),
    onSuccess: (_, { petId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets", petId, "tags"] });
      toast({ title: "Success", description: "Tag added to pet" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add tag", variant: "destructive" });
    },
  });

  const removePetTagMutation = useMutation({
    mutationFn: ({ petId, tagId }: { petId: number; tagId: number }) => 
      apiRequest("DELETE", `/api/pets/${petId}/tags/${tagId}`),
    onSuccess: (_, { petId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets", petId, "tags"] });
      toast({ title: "Success", description: "Tag removed from pet" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove tag", variant: "destructive" });
    },
  });

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setClientModalOpen(true);
  };

  const handleDeleteClient = async (client: Client) => {
    if (confirm(`Are you sure you want to delete ${client.name}?`)) {
      deleteMutation.mutate(client.id);
    }
  };

  const handleNewClient = () => {
    setSelectedClient(undefined);
    setShowInlineForm(true);
  };

  const handleAddPet = (clientId: number) => {
    setSelectedPet(undefined);
    setSelectedClientId(clientId);
    setShowPetForm(true);
  };

  const handleEditPet = (pet: Pet) => {
    setSelectedPet(pet);
    setSelectedClientId(pet.clientId);
    setPetModalOpen(true);
  };

  const handleDeletePet = async (pet: Pet) => {
    if (confirm(`Are you sure you want to delete ${pet.name}?`)) {
      deletePetMutation.mutate(pet.id);
    }
  };

  const handleCloseModal = (open: boolean) => {
    setClientModalOpen(open);
    if (!open) {
      setSelectedClient(undefined);
    }
  };

  const handleClosePetModal = (open: boolean) => {
    setPetModalOpen(open);
    if (!open) {
      setSelectedPet(undefined);
      setSelectedClientId(0);
    }
  };

  // Filter clients by search term and sort alphabetically
  // Enhanced filtering with tag search (more efficient than before)
  const filteredClients = clients.filter(client => {
    // Basic client information search
    const basicMatch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (client.email && client.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      client.phone.includes(searchTerm) ||
      (client.alternateContactName && client.alternateContactName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (client.alternateContactPhone && client.alternateContactPhone.includes(searchTerm));

    // Pet name search
    const clientPets = pets.filter(pet => pet.clientId === client.id);
    const petMatch = clientPets.some(pet => 
      pet.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Client tags search (now efficient with single API call)
    const clientTagsForClient = allClientTags.filter((ct: any) => ct.clientId === client.id);
    const tagMatch = clientTagsForClient.some((ct: any) => 
      ct.tag?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return basicMatch || petMatch || tagMatch;
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Get pets and appointments for each client
  const getClientPets = (clientId: number) => {
    return pets.filter(pet => pet.clientId === clientId);
  };

  const getClientAppointments = (clientId: number) => {
    return appointments.filter(apt => apt.clientId === clientId);
  };



  const toggleClientExpanded = (clientId: number) => {
    setExpandedClients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };

  const handleAddPetTag = (petId: number, tagId: number) => {
    addPetTagMutation.mutate({ petId, tagId });
  };

  const handleRemovePetTag = (petId: number, tagId: number) => {
    removePetTagMutation.mutate({ petId, tagId });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-1/4" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-48 bg-slate-200 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Clients</h2>
          <p className="text-slate-600 mt-1">Manage your client database</p>
        </div>
        <Button onClick={handleNewClient} className="flex items-center space-x-2">
          <Plus size={16} />
          <span>Add Client</span>
        </Button>
      </header>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
          <Input
            placeholder="Search clients, pets, or tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="text-2xl font-bold text-slate-900">{clients.length}</div>
            <p className="text-slate-600">Total Clients</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="text-2xl font-bold text-slate-900">{pets.length}</div>
            <p className="text-slate-600">Total Pets</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="text-2xl font-bold text-slate-900">
              {appointments.filter(apt => apt.status === "scheduled").length}
            </div>
            <p className="text-slate-600">Upcoming Appointments</p>
          </CardContent>
        </Card>
      </div>

      {/* Inline Client Form */}
      {showInlineForm && (
        <div className="mb-8">
          <ClientFormInline onClose={() => setShowInlineForm(false)} />
        </div>
      )}

      {/* Inline Pet Form */}
      {showPetForm && (
        <div className="mb-8">
          <PetFormInline 
            onClose={() => setShowPetForm(false)} 
            clientId={selectedClientId}
            clientName={clients.find(c => c.id === selectedClientId)?.name || "Client"}
          />
        </div>
      )}

      {/* Compact Clients List */}
      {filteredClients.length === 0 ? (
        <Card className="border-slate-200">
          <CardContent className="p-12 text-center">
            <p className="text-slate-500 mb-4">
              {searchTerm ? "No clients found matching your search." : "No clients yet."}
            </p>
            <Button onClick={handleNewClient}>
              <Plus size={16} className="mr-2" />
              Add Your First Client
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {filteredClients.map((client) => {
                const clientPets = getClientPets(client.id);
                const upcomingAppointments = getClientAppointments(client.id).filter(apt => apt.status === "scheduled");
                const isExpanded = expandedClients.has(client.id);

                return (
                  <Collapsible key={client.id} open={isExpanded} onOpenChange={() => toggleClientExpanded(client.id)}>
                    <CollapsibleTrigger asChild>
                      <div className="flex items-center justify-between p-4 hover:bg-slate-50 cursor-pointer transition-colors">
                        <div className="flex items-center space-x-4 flex-1">
                          <div className="flex items-center">
                            {isExpanded ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3">
                              <h3 className="font-semibold text-slate-900 truncate">{client.name}</h3>
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline" className="text-xs">
                                  {clientPets.length} {clientPets.length === 1 ? 'pet' : 'pets'}
                                </Badge>
                                {upcomingAppointments.length > 0 && (
                                  <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                    {upcomingAppointments.length} upcoming
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-4 mt-1 text-sm text-slate-600">
                              <div className="flex items-center space-x-1">
                                <Phone size={12} />
                                <span>{client.phone}</span>
                              </div>
                              {client.email && (
                                <div className="flex items-center space-x-1">
                                  <Mail size={12} />
                                  <span className="truncate max-w-48">{client.email}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-slate-100">
                                <MoreVertical size={14} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditClient(client)}>
                                <Edit size={14} className="mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleDeleteClient(client)}
                                className="text-red-600"
                              >
                                <Trash2 size={14} className="mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent className="px-4 pb-4">
                      <div className="space-y-3 pt-2">
                        {/* Contact Details */}
                        {(client.alternateContactName || client.address) && (
                          <div className="space-y-1 text-sm text-slate-600">
                            {client.alternateContactName && (
                              <div className="flex items-center space-x-1">
                                <Phone size={12} />
                                <span className="text-xs">
                                  {client.alternateContactName}
                                  {client.alternateContactPhone && ` - ${client.alternateContactPhone}`}
                                </span>
                              </div>
                            )}
                            {client.address && (
                              <div className="flex items-start space-x-1">
                                <MapPin size={12} className="mt-0.5 flex-shrink-0" />
                                <span className="text-xs leading-relaxed">{client.address}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Client Tags - Load on demand */}
                        <div className="pb-1">
                          <ClientTags client={client} />
                        </div>

                        {/* Pets Section */}
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-slate-900">
                              Pets ({clientPets.length})
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleAddPet(client.id)}
                              className="h-6 w-6 p-0"
                            >
                              <Plus size={12} />
                            </Button>
                          </div>
                          
                          {clientPets.length > 0 ? (
                            <div className="space-y-2">
                              {clientPets.map((pet) => (
                                <PetProfileDetailed
                                  key={pet.id}
                                  pet={pet}
                                  onEdit={handleEditPet}
                                  onDelete={handleDeletePet}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-3">
                              <p className="text-xs text-slate-500 mb-2">No pets registered</p>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAddPet(client.id)}
                                className="text-xs h-7"
                              >
                                <PawPrint size={12} className="mr-1" />
                                Add Pet
                              </Button>
                            </div>
                          )}
                        </div>

                        {/* Notes */}
                        {client.notes && (
                          <div className="border-t border-slate-200 pt-2">
                            <p className="text-xs text-slate-600 line-clamp-3">{client.notes}</p>
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <ClientModal
        open={clientModalOpen}
        onOpenChange={handleCloseModal}
        client={selectedClient}
      />

      <PetModal
        open={petModalOpen}
        onOpenChange={handleClosePetModal}
        pet={selectedPet}
        clientId={selectedClientId}
      />
    </div>
  );
}
