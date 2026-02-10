import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MoreVertical, Plus, Search, Mail, Phone, MapPin, Edit, Trash2, PawPrint, ChevronDown, ChevronRight, Tag, X, Filter, SortAsc, Calendar, User2, Skull, RotateCcw } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ClientModal from "@/components/client-modal-fixed";
import ClientFormInline from "@/components/client-form-inline";
import PetFormInline from "@/components/pet-form-inline";
import PetModal from "@/components/pet-modal";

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
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [filterBy, setFilterBy] = useState("all");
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

  // Filter and sort clients
  const filteredAndSortedClients = useMemo(() => {
    let filtered = clients.filter(client => {
      const clientPets = pets.filter(pet => pet.clientId === client.id);
      const clientAppointments = appointments.filter(app => app.clientId === client.id);
      const upcomingAppointments = clientAppointments.filter(app => new Date(app.date) >= new Date());
      
      const matchesSearch = 
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phone.includes(searchTerm) ||
        (client.email && client.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        clientPets.some(pet => pet.name.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;

      switch (filterBy) {
        case "recent":
          return clientAppointments.some(app => {
            const daysDiff = (new Date().getTime() - new Date(app.date).getTime()) / (1000 * 3600 * 24);
            return daysDiff <= 30;
          });
        case "upcoming":
          return upcomingAppointments.length > 0;
        case "new":
          return clientAppointments.length === 0;
        default:
          return true;
      }
    });

    // Sort clients
    filtered.sort((a, b) => {
      const aPets = pets.filter(pet => pet.clientId === a.id);
      const bPets = pets.filter(pet => pet.clientId === b.id);
      const aAppointments = appointments.filter(app => app.clientId === a.id);
      const bAppointments = appointments.filter(app => app.clientId === b.id);
      
      let comparison = 0;
      
      switch (sortBy) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "pets":
          comparison = aPets.length - bPets.length;
          break;
        case "visits":
          comparison = aAppointments.length - bAppointments.length;
          break;
        case "recent":
          const aLastVisit = aAppointments.length > 0 ? Math.max(...aAppointments.map(app => new Date(app.date).getTime())) : 0;
          const bLastVisit = bAppointments.length > 0 ? Math.max(...bAppointments.map(app => new Date(app.date).getTime())) : 0;
          comparison = aLastVisit - bLastVisit;
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === "desc" ? -comparison : comparison;
    });

    return filtered;
  }, [clients, pets, appointments, searchTerm, sortBy, sortOrder, filterBy]);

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
      setSelectedPet(undefined);
      toast({ title: "Success", description: "Pet deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete pet", variant: "destructive" });
    },
  });

  const markDeceasedMutation = useMutation({
    mutationFn: (petId: number) => apiRequest("PATCH", `/api/pets/${petId}/deceased`, { 
      deceased: true, 
      deceasedDate: new Date().toISOString() 
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ 
        title: "Pet Moved to Archives", 
        description: "This pet has been marked as deceased and moved to Archives." 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to mark pet as deceased", variant: "destructive" });
    },
  });

  const unmarkDeceasedMutation = useMutation({
    mutationFn: (petId: number) => apiRequest("PATCH", `/api/pets/${petId}/deceased`, { 
      deceased: false, 
      deceasedDate: null 
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ 
        title: "Pet Restored", 
        description: "This pet has been restored and is no longer marked as deceased." 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to restore pet", variant: "destructive" });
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

  const handleMarkDeceased = async (pet: Pet) => {
    if (confirm(`Are you sure you want to mark ${pet.name} as deceased? This will move the pet to Archives.`)) {
      markDeceasedMutation.mutate(pet.id);
    }
  };

  const handleUnmarkDeceased = async (pet: Pet) => {
    if (confirm(`Are you sure you want to restore ${pet.name}? This will remove the deceased status.`)) {
      unmarkDeceasedMutation.mutate(pet.id);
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

  // Use the enhanced filtered and sorted clients instead of the old filtering logic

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
      </header>

      {/* Search and Filters */}
      <div className="space-y-4 mb-6">
        <div className="flex items-center space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
            <Input
              placeholder="Search clients, pets, or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button onClick={handleNewClient} className="shrink-0">
            <Plus className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-slate-600" />
            <Select value={filterBy} onValueChange={setFilterBy}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Clients</SelectItem>
                <SelectItem value="recent">Recent Visits</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="new">New Clients</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center space-x-2">
            <SortAsc className="h-4 w-4 text-slate-600" />
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="pets">Pet Count</SelectItem>
                <SelectItem value="visits">Visit Count</SelectItem>
                <SelectItem value="recent">Last Visit</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className="px-2"
            >
              {sortOrder === "asc" ? "↑" : "↓"}
            </Button>
          </div>
          
          <div className="text-sm text-slate-600">
            {filteredAndSortedClients.length} of {clients.length} clients
          </div>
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

      {/* Client Cards */}
      {filteredAndSortedClients.length === 0 ? (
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredAndSortedClients.map((client) => {
            const clientPets = getClientPets(client.id);
            const upcomingAppointments = getClientAppointments(client.id).filter(apt => apt.status === "scheduled");
            const totalVisits = getClientAppointments(client.id).length;
            const lastVisit = getClientAppointments(client.id)
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

            const isExpanded = expandedClients.has(client.id);
            const toggleExpanded = () => {
              const newExpanded = new Set(expandedClients);
              if (isExpanded) {
                newExpanded.delete(client.id);
              } else {
                newExpanded.add(client.id);
              }
              setExpandedClients(newExpanded);
            };

            return (
              <Collapsible key={client.id} open={isExpanded} onOpenChange={toggleExpanded}>
                <Card className="border-slate-200 hover:shadow-md transition-shadow">
                  <CollapsibleTrigger className="w-full">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <CardTitle className="text-lg font-semibold text-slate-900 truncate">
                              {client.name}
                            </CardTitle>
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              <PawPrint className="h-3 w-3 mr-1" />
                              {clientPets.length} {clientPets.length === 1 ? 'pet' : 'pets'}
                            </Badge>
                            {upcomingAppointments.length > 0 && (
                              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                <Calendar className="h-3 w-3 mr-1" />
                                {upcomingAppointments.length} upcoming
                              </Badge>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-6 w-6 p-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditClient(client)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteClient(client)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                <CardContent className="pt-0">
                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex items-center space-x-1">
                      <Phone className="h-3 w-3" />
                      <span>{client.phone}</span>
                    </div>
                    {client.email && (
                      <div className="flex items-center space-x-1">
                        <Mail className="h-3 w-3" />
                        <span className="truncate">{client.email}</span>
                      </div>
                    )}
                    {client.address && (
                      <div className="flex items-start space-x-1">
                        <MapPin className="h-3 w-3 mt-0.5 flex-shrink-0" />
                        <span className="text-xs leading-relaxed">{client.address}</span>
                      </div>
                    )}
                    
                    {/* Quick Stats */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div className="text-xs text-slate-500">
                        {totalVisits} total visits
                      </div>
                      {lastVisit && (
                        <div className="text-xs text-slate-500">
                          Last: {new Date(lastVisit.date).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    {/* Pet Summary - Clickable */}
                    {clientPets.length > 0 && (
                      <div className="pt-2">
                        <div className="text-xs font-medium text-slate-700 mb-1">Pets:</div>
                        <div className="flex flex-wrap gap-1">
                          {clientPets.map((pet) => (
                            <button
                              key={pet.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditPet(pet);
                              }}
                              className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                pet.deceased
                                  ? "bg-slate-200 text-slate-400 opacity-60"
                                  : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                              }`}
                            >
                              {pet.name} • {pet.breed}
                              {pet.deceased && <span className="ml-1 text-red-500">(Deceased)</span>}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Add Pet Button */}
                    <div className="pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddPet(client.id)}
                        className="h-7 text-xs w-full"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Pet
                      </Button>
                    </div>
                  </div>
                </CardContent>
                  
                  <CollapsibleContent>
                    <div className="px-6 pb-6">
                      <div className="border-t border-slate-100 pt-4">
                        {clientPets.length === 0 ? (
                          <div className="text-center py-6 text-slate-500">
                            <PawPrint className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No pets yet</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="text-sm font-medium text-slate-700 mb-3">Pet Details</div>
                            <div className="grid gap-2">
                              {clientPets.map((pet) => (
                                <div
                                  key={pet.id}
                                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer ${
                                    pet.deceased
                                      ? "border-slate-200 bg-slate-100 opacity-60"
                                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                                  }`}
                                  onClick={() => handleEditPet(pet)}
                                >
                                  <div className="flex items-center space-x-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${pet.deceased ? "bg-slate-300" : "bg-slate-200"}`}>
                                      <PawPrint className={`h-4 w-4 ${pet.deceased ? "text-slate-500" : "text-slate-600"}`} />
                                    </div>
                                    <div>
                                      <div className={`font-medium ${pet.deceased ? "text-slate-500" : "text-slate-900"}`}>{pet.name}</div>
                                      <div className={`text-sm ${pet.deceased ? "text-slate-400" : "text-slate-600"}`}>
                                        {pet.breed} • {pet.gender}
                                        {pet.deceased && (
                                          <Badge variant="destructive" className="ml-2 text-xs">
                                            Deceased
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEditPet(pet);
                                      }}
                                      title="Edit pet"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    {pet.deceased ? (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUnmarkDeceased(pet);
                                        }}
                                        className="text-green-600 hover:text-green-700"
                                        title="Restore pet (remove deceased status)"
                                      >
                                        <RotateCcw className="h-4 w-4" />
                                      </Button>
                                    ) : (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleMarkDeceased(pet);
                                        }}
                                        className="text-slate-600 hover:text-slate-700"
                                        title="Mark as deceased"
                                      >
                                        <Skull className="h-4 w-4" />
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeletePet(pet);
                                      }}
                                      className="text-red-600 hover:text-red-700"
                                      title="Delete pet"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            );
          })}
        </div>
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
