import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MoreVertical, Edit, Trash2, Tag, X, Plus } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Pet, Tag as TagType } from "@shared/schema";

interface PetProfileDetailedProps {
  pet: Pet;
  onEdit: (pet: Pet) => void;
  onDelete: (pet: Pet) => void;
}

export default function PetProfileDetailed({ pet, onEdit, onDelete }: PetProfileDetailedProps) {
  const [selectedTagId, setSelectedTagId] = useState<string>("");
  const { toast } = useToast();

  const { data: allTags = [] } = useQuery<TagType[]>({
    queryKey: ["/api/tags"],
  });

  const { data: petTags = [] } = useQuery({
    queryKey: [`/api/pets/${pet.id}/tags`],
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

  const handleAddTag = () => {
    if (selectedTagId) {
      addPetTagMutation.mutate(parseInt(selectedTagId));
    }
  };

  const handleRemoveTag = (tagId: number) => {
    console.log('Removing tag:', tagId, 'from pet:', pet.id);
    removePetTagMutation.mutate(tagId);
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
          {pet.age && (
            <div>
              <span className="font-medium text-slate-600">Age:</span>
              <span className="ml-1">{pet.age} years</span>
            </div>
          )}
          {pet.weight && (
            <div>
              <span className="font-medium text-slate-600">Weight:</span>
              <span className="ml-1">{pet.weight}</span>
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
    </Card>
  );
}