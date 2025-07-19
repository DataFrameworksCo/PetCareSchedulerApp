import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { MoreVertical, Edit, Trash2, Tag, X, Plus, Heart, HeartOff, UserCheck, Check, ChevronsUpDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import PetPhotoGallery from "./pet-photo-gallery";
import PetQuickAlerts from "./pet-quick-alerts";
import type { Pet, Tag as TagType } from "@shared/schema";

interface PetProfileDetailedProps {
  pet: Pet;
  onEdit: (pet: Pet) => void;
  onDelete: (pet: Pet) => void;
}

export default function PetProfileDetailed({ pet, onEdit, onDelete }: PetProfileDetailedProps) {
  const [selectedTagId, setSelectedTagId] = useState<string>("");
  const [deceasedDialogOpen, setDeceasedDialogOpen] = useState(false);
  const [deceasedDate, setDeceasedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [selectedNewClientId, setSelectedNewClientId] = useState<string>("");
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const { toast } = useToast();

  const { data: allTags = [] } = useQuery<TagType[]>({
    queryKey: ["/api/tags"],
  });

  const { data: petTags = [] } = useQuery({
    queryKey: [`/api/pets/${pet.id}/tags`],
  });

  const { data: allClients = [] } = useQuery({
    queryKey: ["/api/clients"],
  });

  const addPetTagMutation = useMutation({
    mutationFn: (tagId: number) => apiRequest("POST", `/api/pets/${pet.id}/tags`, { tagId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}/tags`] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Success", description: "Tag added to pet" });
      setSelectedTagId("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add tag", variant: "destructive" });
    },
  });

  const removePetTagMutation = useMutation({
    mutationFn: (tagId: number) => apiRequest("DELETE", `/api/pets/${pet.id}/tags/${tagId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}/tags`] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Success", description: "Tag removed from pet" });
    },
    onError: (error) => {
      toast({ title: "Error", description: "Failed to remove tag", variant: "destructive" });
    },
  });

  const updateDeceasedStatusMutation = useMutation({
    mutationFn: (data: { deceased: boolean; deceasedDate?: string }) => 
      apiRequest("PUT", `/api/pets/${pet.id}/deceased`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setDeceasedDialogOpen(false);
      toast({ 
        title: "Success", 
        description: pet.deceased ? "Pet marked as alive" : "Pet marked as deceased"
      });
    },
    onError: (error) => {
      toast({ title: "Error", description: "Failed to update pet status", variant: "destructive" });
    },
  });

  const transferOwnershipMutation = useMutation({
    mutationFn: (newClientId: number) => 
      apiRequest("PUT", `/api/pets/${pet.id}/transfer`, { newClientId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ 
        title: "Success", 
        description: "Pet ownership transferred successfully"
      });
      setTransferDialogOpen(false);
      setSelectedNewClientId("");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to transfer pet ownership",
        variant: "destructive"
      });
    },
  });

  const handleAddTag = () => {
    if (selectedTagId) {
      addPetTagMutation.mutate(parseInt(selectedTagId));
    }
  };

  const handleRemoveTag = (tagId: number) => {
    removePetTagMutation.mutate(tagId);
  };

  const handleMarkDeceased = () => {
    updateDeceasedStatusMutation.mutate({
      deceased: true,
      deceasedDate: deceasedDate
    });
  };

  const handleMarkAlive = () => {
    updateDeceasedStatusMutation.mutate({
      deceased: false
    });
  };

  const handleTransferOwnership = () => {
    if (selectedNewClientId) {
      transferOwnershipMutation.mutate(parseInt(selectedNewClientId));
    }
  };

  const assignedTagIds = Array.isArray(petTags) 
    ? petTags.map((pt: any) => pt.tag?.id || pt.tagId).filter(Boolean)
    : [];

  const availableTags = allTags.filter(tag => !assignedTagIds.includes(tag.id));

  // Calculate age from birth date
  const calculateAge = (birthDate: string) => {
    if (!birthDate) return "Unknown";
    const birth = new Date(birthDate);
    const today = new Date();
    const ageInMs = today.getTime() - birth.getTime();
    const ageInYears = ageInMs / (1000 * 60 * 60 * 24 * 365.25);
    
    if (ageInYears < 1) {
      const ageInMonths = Math.floor(ageInYears * 12);
      return ageInMonths <= 0 ? "< 1 month" : `${ageInMonths} month${ageInMonths > 1 ? 's' : ''}`;
    } else {
      const years = Math.floor(ageInYears);
      return `${years} year${years > 1 ? 's' : ''}`;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-4">
      {/* Pet Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <h3 className="text-lg font-semibold text-slate-900">{pet.name}</h3>
            <Badge variant="outline" className="text-xs">{pet.breed}</Badge>
            {pet.deceased && (
              <Badge variant="destructive" className="text-xs">
                <HeartOff size={10} className="mr-1" />
                Deceased
              </Badge>
            )}
          </div>
          
          {/* Pet Details Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-600">Age:</span>
              <span className="ml-2 font-medium">{calculateAge(pet.birthDate)}</span>
            </div>
            <div>
              <span className="text-slate-600">Gender:</span>
              <span className="ml-2 font-medium capitalize">{pet.gender || "Not specified"}</span>
            </div>
            <div>
              <span className="text-slate-600">Birth Date:</span>
              <span className="ml-2 font-medium">{formatDate(pet.birthDate)}</span>
            </div>
            <div>
              <span className="text-slate-600">Weight:</span>
              <span className="ml-2 font-medium">{pet.weight ? `${pet.weight} lbs` : "Not recorded"}</span>
            </div>
          </div>
          
          {pet.specialNotes && (
            <div className="mt-3 p-2 bg-blue-50 rounded-md border border-blue-200">
              <span className="text-xs font-medium text-blue-800">Special Notes:</span>
              <p className="text-xs text-blue-700 mt-1">{pet.specialNotes}</p>
            </div>
          )}
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreVertical size={14} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(pet)}>
              <Edit size={12} className="mr-2" />
              Edit
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={() => setTransferDialogOpen(true)}>
              <UserCheck size={12} className="mr-2" />
              Transfer Ownership
            </DropdownMenuItem>
            
            {pet.deceased ? (
              <DropdownMenuItem onClick={handleMarkAlive}>
                <Heart size={12} className="mr-2" />
                Mark as Alive
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setDeceasedDialogOpen(true)}>
                <HeartOff size={12} className="mr-2" />
                Mark as Deceased
              </DropdownMenuItem>
            )}
            
            <DropdownMenuItem 
              onClick={() => onDelete(pet)}
              className="text-red-600"
            >
              <Trash2 size={12} className="mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Tags Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Tag className="h-4 w-4 text-slate-600" />
            <span className="font-medium text-slate-700 text-sm">Tags</span>
          </div>
          
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-2">
              <div className="space-y-2">
                <Label className="text-xs">Add Tag</Label>
                <Select value={selectedTagId} onValueChange={setSelectedTagId}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Select a tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTags.map((tag) => (
                      <SelectItem key={tag.id} value={tag.id.toString()}>
                        {tag.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  size="sm" 
                  onClick={handleAddTag}
                  disabled={!selectedTagId || addPetTagMutation.isPending}
                  className="w-full h-7 text-xs"
                >
                  {addPetTagMutation.isPending ? "Adding..." : "Add Tag"}
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        
        <div className="flex flex-wrap gap-1">
          {Array.isArray(petTags) && petTags.length > 0 ? (
            petTags.map((petTag: any) => {
              const tag = petTag.tag || allTags.find(t => t.id === petTag.tagId);
              if (!tag) return null;
              
              return (
                <Badge 
                  key={tag.id}
                  variant="secondary" 
                  className="text-xs flex items-center space-x-1 pr-1"
                >
                  <span>{tag.name}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-3 w-3 p-0 hover:bg-red-100"
                    onClick={() => handleRemoveTag(tag.id)}
                  >
                    <X className="h-2 w-2" />
                  </Button>
                </Badge>
              );
            })
          ) : (
            <span className="text-xs text-slate-500">No tags assigned</span>
          )}
        </div>
      </div>

      {/* Photo Gallery */}
      <PetPhotoGallery pet={pet} />

      {/* Quick Alerts */}
      <PetQuickAlerts pet={pet} />

      {/* Deceased Dialog */}
      <Dialog open={deceasedDialogOpen} onOpenChange={setDeceasedDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark {pet.name} as Deceased</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="deceased-date">Date of Death</Label>
              <Input
                id="deceased-date"
                type="date"
                value={deceasedDate}
                onChange={(e) => setDeceasedDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setDeceasedDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleMarkDeceased}
                disabled={updateDeceasedStatusMutation.isPending}
              >
                {updateDeceasedStatusMutation.isPending ? "Updating..." : "Mark as Deceased"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transfer Ownership Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer {pet.name} to New Owner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select New Owner</Label>
              <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={clientSearchOpen}
                    className="w-full justify-between"
                  >
                    {selectedNewClientId
                      ? allClients.find((client: any) => client.id.toString() === selectedNewClientId)?.name
                      : "Select client..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandInput placeholder="Search clients..." />
                    <CommandList>
                      <CommandEmpty>No client found.</CommandEmpty>
                      <CommandGroup>
                        {allClients.map((client: any) => (
                          <CommandItem
                            key={client.id}
                            value={client.name}
                            onSelect={() => {
                              setSelectedNewClientId(client.id.toString());
                              setClientSearchOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedNewClientId === client.id.toString() ? "opacity-100" : "opacity-0"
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
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setTransferDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleTransferOwnership}
                disabled={!selectedNewClientId || transferOwnershipMutation.isPending}
              >
                {transferOwnershipMutation.isPending ? "Transferring..." : "Transfer Ownership"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}