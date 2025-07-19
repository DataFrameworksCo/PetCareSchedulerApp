import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
      console.log('Tag removed successfully');
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}/tags`] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Success", description: "Tag removed from pet" });
    },
    onError: (error) => {
      console.error('Error removing tag:', error);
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
      console.error('Error updating deceased status:', error);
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
    console.log('Removing tag:', tagId, 'from pet:', pet.id);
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

  return (
    <Card className="mt-3">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CardTitle className="text-base">{pet.name}</CardTitle>
            <Badge variant="outline" className="text-xs">{pet.breed}</Badge>
            {pet.deceased && (
              <Badge variant="destructive" className="text-xs">
                <HeartOff size={10} className="mr-1" />
                Deceased
              </Badge>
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
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Pet Details */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          {(pet.age || pet.birthDate) && (
            <div>
              <span className="font-medium text-slate-600">Age:</span>
              <span className="ml-1">
                {pet.birthDate ? (
                  (() => {
                    const birthDate = new Date(pet.birthDate);
                    const today = new Date();
                    const diffTime = today.getTime() - birthDate.getTime();
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    
                    if (diffDays < 30) {
                      return `${diffDays} days`;
                    } else if (diffDays < 365) {
                      const months = Math.floor(diffDays / 30);
                      return `${months} months`;
                    } else {
                      const years = Math.floor(diffDays / 365);
                      const remainingDays = diffDays % 365;
                      const months = Math.floor(remainingDays / 30);
                      return months > 0 ? `${years} years, ${months} months` : `${years} years`;
                    }
                  })()
                ) : (
                  `${pet.age} ${pet.ageUnit || 'years'}`
                )}
              </span>
            </div>
          )}
          {pet.birthDate && (
            <div>
              <span className="font-medium text-slate-600">Birthday:</span>
              <span className="ml-1">{new Date(pet.birthDate).toLocaleDateString()}</span>
            </div>
          )}
          {pet.weight && (
            <div>
              <span className="font-medium text-slate-600">Weight:</span>
              <span className="ml-1">{pet.weight}</span>
            </div>
          )}
          {pet.deceased && pet.deceasedDate && (
            <div className="col-span-2">
              <span className="font-medium text-slate-600">Deceased:</span>
              <span className="ml-1">
                {new Date(pet.deceasedDate).toLocaleDateString()}
              </span>
            </div>
          )}
        </div>

        {/* Special Notes */}
        {pet.specialNotes && (
          <div className="text-sm">
            <span className="font-medium text-slate-600">Notes:</span>
            <p className="text-slate-700 mt-1 text-xs leading-relaxed">{pet.specialNotes}</p>
          </div>
        )}

        {/* Tags Section */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-slate-600 text-sm">Tags</span>
            <Tag size={12} className="text-slate-400" />
          </div>
          
          {/* Current Tags */}
          {Array.isArray(petTags) && petTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {petTags.map((petTag: any) => (
                <Badge
                  key={petTag.id}
                  className="text-xs flex items-center gap-1"
                  style={{ 
                    backgroundColor: petTag.tag?.color || '#6B7280',
                    color: 'white',
                    borderColor: petTag.tag?.color || '#6B7280'
                  }}
                >
                  {petTag.tag?.name || 'Unknown Tag'}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-3 w-3 p-0 hover:bg-white/20"
                    onClick={() => handleRemoveTag(petTag.tag?.id || petTag.tagId)}
                  >
                    <X size={8} />
                  </Button>
                </Badge>
              ))}
            </div>
          )}

          {/* Add New Tag */}
          {availableTags.length > 0 && (
            <div className="flex items-center gap-2">
              <Select value={selectedTagId} onValueChange={setSelectedTagId}>
                <SelectTrigger className="h-7 text-xs flex-1">
                  <SelectValue placeholder="Add tag..." />
                </SelectTrigger>
                <SelectContent>
                  {availableTags.map((tag) => (
                    <SelectItem key={tag.id} value={tag.id.toString()}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: tag.color }}
                        />
                        {tag.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                onClick={handleAddTag}
                disabled={!selectedTagId || addPetTagMutation.isPending}
                className="h-7 px-2"
              >
                <Plus size={12} />
              </Button>
            </div>
          )}

          {Array.isArray(petTags) && petTags.length === 0 && availableTags.length === 0 && (
            <p className="text-xs text-slate-500">No tags available</p>
          )}
        </div>
      </CardContent>
      
      {/* Deceased Status Dialog */}
      <Dialog open={deceasedDialogOpen} onOpenChange={setDeceasedDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Mark Pet as Deceased</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="deceased-date">Date of Death</Label>
              <Input
                id="deceased-date"
                type="date"
                value={deceasedDate}
                onChange={(e) => setDeceasedDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setDeceasedDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleMarkDeceased}
                disabled={updateDeceasedStatusMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
              >
                {updateDeceasedStatusMutation.isPending ? "Marking..." : "Mark as Deceased"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Transfer Ownership Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Transfer Pet Ownership</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="new-client">Select New Owner</Label>
              <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className={cn(
                      "w-full justify-between",
                      !selectedNewClientId && "text-muted-foreground"
                    )}
                  >
                    {selectedNewClientId
                      ? allClients.find((client: any) => client.id.toString() === selectedNewClientId)?.name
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
                        {allClients
                          .filter((client: any) => client.id !== pet.clientId)
                          .map((client: any) => (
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
            <div className="text-sm text-gray-600">
              <p>
                <strong>Note:</strong> This will transfer {pet.name} and all associated history, 
                tags, and appointments to the selected client.
              </p>
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setTransferDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleTransferOwnership}
                disabled={!selectedNewClientId || transferOwnershipMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {transferOwnershipMutation.isPending ? "Transferring..." : "Transfer Ownership"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Photo Gallery and Quick Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <PetPhotoGallery pet={pet} editable />
        <PetQuickAlerts pet={pet} editable />
      </div>
    </Card>
  );
}