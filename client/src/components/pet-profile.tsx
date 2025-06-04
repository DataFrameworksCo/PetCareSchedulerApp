import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Plus, Calendar, MapPin, Clock, DollarSign, Package } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Pet, Tag, PetTag } from "@shared/schema";

interface PetProfileProps {
  pet: Pet;
  clientId: number;
}

export default function PetProfile({ pet, clientId }: PetProfileProps) {
  const [showCreateTagModal, setShowCreateTagModal] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");
  const { toast } = useToast();

  // Fetch pet tags with proper typing
  const { data: petTags = [] } = useQuery<(PetTag & { tag: Tag })[]>({
    queryKey: [`/api/pets/${pet.id}/tags`],
  });

  // Fetch all available tags with proper typing
  const { data: allTags = [] } = useQuery<Tag[]>({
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
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}/tags`] });
      toast({
        title: "Success",
        description: "Tag added to pet",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add tag to pet",
        variant: "destructive",
      });
    },
  });

  const removeTagMutation = useMutation({
    mutationFn: (tagId: number) =>
      apiRequest("DELETE", `/api/pets/${pet.id}/tags/${tagId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}/tags`] });
      toast({
        title: "Success",
        description: "Tag removed from pet",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove tag from pet",
        variant: "destructive",
      });
    },
  });

  const createTagMutation = useMutation({
    mutationFn: (tagData: { name: string; color: string; description?: string }) =>
      apiRequest("POST", "/api/tags", tagData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      setShowCreateTagModal(false);
      setNewTagName("");
      setNewTagColor("#3b82f6");
      toast({
        title: "Success",
        description: "Tag created successfully",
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

  const handleAddTag = (tagId: number) => {
    addTagMutation.mutate(tagId);
  };

  const handleRemoveTag = (tagId: number) => {
    console.log('Removing tag with ID:', tagId);
    if (!tagId || isNaN(tagId)) {
      toast({
        title: "Error",
        description: "Invalid tag ID",
        variant: "destructive",
      });
      return;
    }
    removeTagMutation.mutate(tagId);
  };

  const handleCreateTag = () => {
    if (!newTagName.trim()) return;
    
    createTagMutation.mutate({
      name: newTagName.trim(),
      color: newTagColor,
      description: `Custom tag for ${pet.name}`,
    });
  };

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

  // Filter out tags that are already added to this pet
  const availableTags = allTags.filter(
    (tag: Tag) => !petTags.some((pt) => pt.tag?.id === tag.id)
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
              onClick={() => window.history.back()}
            >
              Back to Client
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Breed
              </Label>
              <p className="text-sm">{pet.breed}</p>
            </div>
            {pet.age && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Age
                </Label>
                <p className="text-sm">{pet.age} years</p>
              </div>
            )}
            {pet.weight && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Weight
                </Label>
                <p className="text-sm">{pet.weight}</p>
              </div>
            )}
          </div>

          {/* Special Notes */}
          {pet.specialNotes && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Special Notes
              </Label>
              <p className="text-sm bg-muted p-3 rounded-md">
                {pet.specialNotes}
              </p>
            </div>
          )}

          {/* Tags Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium text-muted-foreground">
                Tags
              </Label>
              <div className="flex gap-2">
                <Dialog open={showCreateTagModal} onOpenChange={setShowCreateTagModal}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="h-4 w-4 mr-1" />
                      Create Tag
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Tag</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="tagName">Tag Name</Label>
                        <Input
                          id="tagName"
                          value={newTagName}
                          onChange={(e) => setNewTagName(e.target.value)}
                          placeholder="Enter tag name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="tagColor">Color</Label>
                        <div className="flex gap-2 items-center">
                          <Input
                            id="tagColor"
                            type="color"
                            value={newTagColor}
                            onChange={(e) => setNewTagColor(e.target.value)}
                            className="w-16 h-10"
                          />
                          <span className="text-sm text-muted-foreground">
                            {newTagColor}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setShowCreateTagModal(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleCreateTag}
                          disabled={!newTagName.trim() || createTagMutation.isPending}
                        >
                          {createTagMutation.isPending ? "Creating..." : "Create Tag"}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Current Pet Tags */}
            <div className="flex flex-wrap gap-2 mb-3">
              {petTags.map((petTag) => (
                <Badge
                  key={petTag.id}
                  style={getTagColor(petTag.tag.color)}
                  className="px-3 py-1 text-xs font-medium flex items-center gap-1"
                >
                  {petTag.tag.name}
                  <button
                    onClick={() => handleRemoveTag(petTag.tag.id)}
                    className="ml-1 hover:bg-black/10 rounded-full p-0.5"
                    disabled={removeTagMutation.isPending}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>

            {/* Available Tags to Add */}
            {availableTags.length > 0 && (
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">
                  Available Tags (click to add):
                </Label>
                <div className="flex flex-wrap gap-2">
                  {availableTags.slice(0, 5).map((tag) => (
                    <Badge
                      key={tag.id}
                      style={getTagColor(tag.color)}
                      className="px-3 py-1 text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => handleAddTag(tag.id)}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      {tag.name}
                    </Badge>
                  ))}
                  {availableTags.length > 5 && (
                    <Badge variant="secondary" className="px-3 py-1 text-xs">
                      +{availableTags.length - 5} more
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Recent Appointments */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground mb-3 block">
              Recent Appointments
            </Label>
            {Array.isArray(appointments) && appointments.length > 0 ? (
              <div className="space-y-2">
                {appointments
                  .filter((apt: any) => apt.petId === pet.id)
                  .slice(0, 3)
                  .map((appointment: any) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-3 border rounded-lg bg-muted/30"
                    >
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">
                            {new Date(appointment.date).toLocaleDateString()}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {appointment.time}
                            </span>
                            <span className="flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              {appointment.service}
                            </span>
                            {appointment.totalAmount && (
                              <span className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3" />
                                ${appointment.totalAmount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant={
                          appointment.status === "completed"
                            ? "default"
                            : appointment.status === "checked-in"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {appointment.status}
                      </Badge>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No appointments found for this pet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}