import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Plus, X, Eye } from "lucide-react";
import { Pet } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PetPhotoGalleryProps {
  pet: Pet;
}

interface Photo {
  id: string;
  url: string;
  caption?: string;
  uploadedAt: string;
}

export default function PetPhotoGallery({ pet }: PetPhotoGalleryProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newPhotoCaption, setNewPhotoCaption] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Parse photos from pet data
  const photos: Photo[] = pet.photos ? (pet.photos as Photo[]) : [];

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
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center space-x-2">
          <Camera className="h-5 w-5" />
          <span>Photo Gallery</span>
        </CardTitle>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Photo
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
      </CardHeader>
      <CardContent>
        {photos.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Camera className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No photos yet. Add the first photo of {pet.name}!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {photos.map((photo) => (
              <div key={photo.id} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                  <img
                    src={photo.url}
                    alt={photo.caption || `Photo of ${pet.name}`}
                    className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                    onClick={() => setSelectedPhoto(photo)}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk3YTNiNCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlIG5vdCBmb3VuZDwvdGV4dD48L3N2Zz4=";
                    }}
                  />
                </div>
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-6 w-6 p-0"
                    onClick={() => handleRemovePhoto(photo.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                {photo.caption && (
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {photo.caption}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {new Date(photo.uploadedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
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
      </CardContent>
    </Card>
  );
}