import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Pet, Tag, PetTag } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Edit, Calendar, FileText, Plus, X, Tag as TagIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PetModal from "./pet-modal";

interface PetProfileProps {
  pet: Pet;
  clientId: number;
}

export default function PetProfile({ pet, clientId }: PetProfileProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");
  const { toast } = useToast();

  // Fetch pet tags
  const { data: petTags = [], isLoading: petTagsLoading } = useQuery({
    queryKey: ["/api/pets", pet.id, "tags"],
  });

  console.log("Pet tags loading:", petTagsLoading);
  console.log("Pet tags data:", petTags);

  // Fetch all available tags
  const { data: allTags = [] } = useQuery({
    queryKey: ["/api/tags"],
  });

  // Get appointments for this pet
  const { data: appointments = [] } = useQuery({
    queryKey: ["/api/appointments", "pet", pet.id],
  });

  const addTagMutation = useMutation({
    mutationFn: (tagId: number) =>
      apiRequest("POST", `/api/pets/${pet.id}/tags`, { tagId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets", pet.id, "tags"] });
      toast({
        title: "Success",
        description: "Tag added to pet",
      });
    },
  });

  const removeTagMutation = useMutation({
    mutationFn: (tagId: number) =>
      apiRequest("DELETE", `/api/pets/${pet.id}/tags/${tagId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets", pet.id, "tags"] });
      toast({
        title: "Success",
        description: "Tag removed from pet",
      });
    },
  });

  const createTagMutation = useMutation({
    mutationFn: (tagData: { name: string; color: string; description?: string }) =>
      apiRequest("POST", "/api/tags", tagData),
    onSuccess: (newTag) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      // Automatically add the new tag to the pet
      addTagMutation.mutate((newTag as any).id);
      setShowTagModal(false);
      setNewTagName("");
      setNewTagColor("#3b82f6");
      toast({
        title: "Success",
        description: "Custom tag created and added to pet",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create tag",
        variant: "destructive",
      });
    },
  });

  const getTagColor = (color: string) => {
    return { backgroundColor: color, color: getContrastColor(color) };
  };

  const getContrastColor = (hexColor: string) => {
    const r = parseInt(hexColor.substr(1, 2), 16);
    const g = parseInt(hexColor.substr(3, 2), 16);
    const b = parseInt(hexColor.substr(5, 2), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? "#000000" : "#FFFFFF";
  };

  const availableTags = allTags.filter(
    (tag: Tag) => !petTags.some((pt: any) => pt.tag?.id === tag.id)
  );

  return (
    <>
      <Card className="bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">
              {pet.name} - {pet.breed}
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEditModal(true)}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Age</p>
              <p className="text-sm">{pet.age || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Weight</p>
              <p className="text-sm">{pet.weight || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Color</p>
              <p className="text-sm">{pet.color || "Not specified"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Gender</p>
              <p className="text-sm">{pet.gender || "Not specified"}</p>
            </div>
          </div>

          {/* Medical Info */}
          {pet.medicalNotes && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Medical Notes
              </p>
              <p className="text-sm bg-muted p-2 rounded">{pet.medicalNotes}</p>
            </div>
          )}

          {/* Special Instructions */}
          {pet.specialInstructions && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Special Instructions
              </p>
              <p className="text-sm bg-muted p-2 rounded">
                {pet.specialInstructions}
              </p>
            </div>
          )}

          {/* Tags */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-muted-foreground">Tags</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTagModal(true)}
                className="h-6 px-2 text-xs"
              >
                <TagIcon className="h-3 w-3 mr-1" />
                Create Tag
              </Button>
            </div>
            
            {/* Current Pet Tags */}
            <div className="flex flex-wrap gap-2 mb-2">
              {petTags.map((petTag: any) => (
                <Badge
                  key={petTag.id}
                  variant="secondary"
                  style={getTagColor(petTag.tag?.color || "#6b7280")}
                  className="flex items-center gap-1"
                >
                  {petTag.tag?.name || 'Unknown Tag'}
                  <button
                    onClick={() => removeTagMutation.mutate(petTag.tagId || petTag.tag?.id)}
                    className="ml-1 hover:bg-black/10 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            {availableTags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {availableTags.slice(0, 3).map((tag: Tag) => (
                  <Button
                    key={tag.id}
                    variant="outline"
                    size="sm"
                    onClick={() => addTagMutation.mutate(tag.id)}
                    className="h-6 px-2 text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    {tag.name}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Appointments</p>
                <p className="text-sm font-medium">{appointments.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Last Visit</p>
                <p className="text-sm font-medium">
                  {appointments.length > 0 ? "Recent" : "None"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <PetModal
        open={showEditModal}
        onOpenChange={setShowEditModal}
        pet={pet}
        clientId={clientId}
      />

      {/* Custom Tag Creation Modal */}
      <Dialog open={showTagModal} onOpenChange={setShowTagModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Custom Tag</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Tag Name</label>
              <Input
                placeholder="Enter tag name..."
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Tag Color</label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="w-16 h-10 p-1 border rounded"
                />
                <div 
                  className="flex-1 h-10 rounded border flex items-center px-3 text-sm"
                  style={{ backgroundColor: newTagColor, color: getContrastColor(newTagColor) }}
                >
                  {newTagName || "Tag Preview"}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTagModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => {
                if (newTagName.trim()) {
                  createTagMutation.mutate({
                    name: newTagName.trim(),
                    color: newTagColor,
                    description: `Custom tag for ${pet.name}`
                  });
                }
              }}
              disabled={!newTagName.trim() || createTagMutation.isPending}
            >
              {createTagMutation.isPending ? "Creating..." : "Create & Add Tag"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}