import { useState } from "react";
import { Pet } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Plus, X, Eye } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Photo {
  id: string;
  url: string;
  caption?: string;
  uploadedAt: string;
}

interface PetPhotoGalleryProps {
  pet: Pet;
}

export default function PetPhotoGallery({ pet }: PetPhotoGalleryProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newPhotoCaption, setNewPhotoCaption] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const photos: Photo[] = pet.photos ? JSON.parse(pet.photos) : [];

  const updatePetPhotosMutation = useMutation({
    mutationFn: async (photos: Photo[]) => {
      return await apiRequest("PATCH", `/api/pets/${pet.id}`, {
        photos: photos
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}`] });
      toast({
        title: "Success",
        description: "Photo gallery updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update photo gallery",
        variant: "destructive",
      });
    },
  });

  const handleAddPhoto = () => {
    if (!newPhotoUrl.trim()) {
      toast({
        title: "Error",
        description: "Please enter a photo URL",
        variant: "destructive",
      });
      return;
    }

    const newPhoto: Photo = {
      id: Date.now().toString(),
      url: newPhotoUrl,
      caption: newPhotoCaption,
      uploadedAt: new Date().toISOString(),
    };

    const updatedPhotos = [...photos, newPhoto];
    updatePetPhotosMutation.mutate(updatedPhotos);
    
    setNewPhotoUrl("");
    setNewPhotoCaption("");
    setIsAddDialogOpen(false);
  };

  const handleRemovePhoto = (photoId: string) => {
    const updatedPhotos = photos.filter(photo => photo.id !== photoId);
    updatePetPhotosMutation.mutate(updatedPhotos);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Camera className="h-4 w-4 text-slate-600" />
          <span className="font-medium text-slate-700 text-sm">Photos</span>
          {photos.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {photos.length}
            </Badge>
          )}
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">
              <Plus className="h-3 w-3 mr-1" />
              Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Photo for {pet.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="photo-url">Photo URL</Label>
                <Input
                  id="photo-url"
                  placeholder="Enter image URL"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="photo-caption">Caption (optional)</Label>
                <Input
                  id="photo-caption"
                  placeholder="Add a caption for this photo"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddPhoto}
                  disabled={updatePetPhotosMutation.isPending}
                >
                  {updatePetPhotosMutation.isPending ? "Adding..." : "Add Photo"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      {photos.length === 0 ? (
        <div className="text-center py-4 text-muted-foreground bg-slate-50 rounded-lg border border-dashed">
          <Camera className="h-6 w-6 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No photos yet</p>
        </div>
      ) : (
        <div className="flex space-x-2 overflow-x-auto pb-2">
          {photos.slice(0, 4).map((photo) => (
            <div key={photo.id} className="relative group flex-shrink-0">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-100 border">
                <img
                  src={photo.url}
                  alt={photo.caption || `Photo of ${pet.name}`}
                  className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setSelectedPhoto(photo)}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iOCIgZmlsbD0iIzk3YTNiNCIgb3BhY2l0eT0iMC41Ii8+PC9zdmc+";
                  }}
                />
              </div>
              <div className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-5 w-5 p-0 rounded-full"
                  onClick={() => handleRemovePhoto(photo.id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
          {photos.length > 4 && (
            <div className="flex-shrink-0 w-16 h-16 rounded-lg bg-slate-100 border border-dashed flex items-center justify-center cursor-pointer hover:bg-slate-200 transition-colors">
              <span className="text-xs text-slate-600">+{photos.length - 4}</span>
            </div>
          )}
        </div>
      )}

      {/* Photo viewer modal */}
      {selectedPhoto && (
        <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <Eye className="h-5 w-5" />
                <span>{selectedPhoto.caption || `Photo of ${pet.name}`}</span>
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.caption || `Photo of ${pet.name}`}
                className="w-full rounded-lg"
              />
              <div className="text-sm text-muted-foreground">
                <p>Uploaded: {new Date(selectedPhoto.uploadedAt).toLocaleString()}</p>
                {selectedPhoto.caption && <p>Caption: {selectedPhoto.caption}</p>}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}