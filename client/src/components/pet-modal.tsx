import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Check, ChevronsUpDown, Tag, X, Plus, Upload, Camera, MoreVertical, UserMinus, Skull } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertPetSchema, type Pet, type Tag as TagType, type Client } from "@shared/schema";
import { Switch } from "@/components/ui/switch";

// Common pet colors
const PET_COLORS = [
  "Black",
  "Brown",
  "White",
  "Gray",
  "Golden",
  "Cream",
  "Tan",
  "Red",
  "Blue",
  "Silver",
  "Chocolate",
  "Sable",
  "Brindle",
  "Merle",
  "Parti-color",
  "Tri-color",
  "Mixed",
  "Other"
];

// Common dog breeds list
const DOG_BREEDS = [
  "Labrador Retriever",
  "Golden Retriever",
  "German Shepherd",
  "French Bulldog",
  "Bulldog",
  "Poodle",
  "Beagle",
  "Rottweiler",
  "German Shorthaired Pointer",
  "Yorkshire Terrier",
  "Dachshund",
  "Siberian Husky",
  "Boxer",
  "Great Dane",
  "Pomeranian",
  "Boston Terrier",
  "Australian Shepherd",
  "Shih Tzu",
  "Bernese Mountain Dog",
  "Mastiff",
  "Chihuahua",
  "Border Collie",
  "Cocker Spaniel",
  "Basset Hound",
  "Newfoundland",
  "Saint Bernard",
  "Bloodhound",
  "Bull Terrier",
  "Australian Cattle Dog",
  "Dalmatian",
  "Afghan Hound",
  "Akita",
  "Alaskan Malamute",
  "American Staffordshire Terrier",
  "Bichon Frise",
  "Brittany",
  "Cavalier King Charles Spaniel",
  "Chesapeake Bay Retriever",
  "Collie",
  "Doberman Pinscher",
  "English Springer Spaniel",
  "Havanese",
  "Irish Setter",
  "Jack Russell Terrier",
  "Maltese",
  "Miniature Schnauzer",
  "Papillon",
  "Pembroke Welsh Corgi",
  "Portuguese Water Dog",
  "Pug",
  "Rhodesian Ridgeback",
  "Samoyed",
  "Scottish Terrier",
  "Shetland Sheepdog",
  "Staffordshire Bull Terrier",
  "Standard Schnauzer",
  "Vizsla",
  "Weimaraner",
  "West Highland White Terrier",
  "Whippet",
  "Mixed Breed",
  "Other"
].sort();

interface PetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pet?: Pet;
  clientId: number;
}

type FormData = typeof insertPetSchema._type;

export default function PetModal({ open, onOpenChange, pet, clientId }: PetModalProps) {
  const { toast } = useToast();
  const [breedOpen, setBreedOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [showCreateTag, setShowCreateTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [selectedNewClientId, setSelectedNewClientId] = useState<string>("");
  const [transferClientSearchOpen, setTransferClientSearchOpen] = useState(false);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: allTags = [] } = useQuery<TagType[]>({
    queryKey: ["/api/tags"],
  });

  const { data: petTags = [] } = useQuery({
    queryKey: ["/api/pets", pet?.id, "tags"],
    enabled: !!pet?.id,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(insertPetSchema),
    defaultValues: {
      clientId: clientId,
      name: pet?.name || "",
      breed: pet?.breed || "",
      gender: pet?.gender || "",
      color: pet?.color || "",
      age: pet?.age || undefined,
      ageUnit: pet?.ageUnit || "years",
      birthDate: pet?.birthDate || undefined,
      weight: pet?.weight || "",
      specialNotes: pet?.specialNotes || "",
      deceased: pet?.deceased || false,
      deceasedDate: pet?.deceasedDate || undefined,
    },
  });

  // Reset form when pet changes
  useEffect(() => {
    if (pet) {
      form.reset({
        clientId: pet.clientId,
        name: pet.name,
        breed: pet.breed,
        gender: pet.gender || "",
        color: pet.color || "",
        age: pet.age || undefined,
        ageUnit: pet.ageUnit || "years",
        birthDate: pet.birthDate || undefined,
        weight: pet.weight || "",
        specialNotes: pet.specialNotes || "",
        deceased: pet.deceased || false,
        deceasedDate: pet.deceasedDate || undefined,
      });
    } else {
      form.reset({
        clientId: clientId,
        name: "",
        breed: "",
        gender: "",
        color: "",
        age: undefined,
        ageUnit: "years",
        birthDate: undefined,
        weight: "",
        specialNotes: "",
        deceased: false,
        deceasedDate: undefined,
      });
      setSelectedTags([]);
    }
  }, [pet, clientId]);

  // Set selected tags for existing pet (separate useEffect)
  useEffect(() => {
    if (pet && Array.isArray(petTags) && petTags.length > 0) {
      const assignedTagIds = petTags.map((pt: any) => pt.tag?.id || pt.tagId).filter(Boolean);
      // Only update if the tags are actually different to prevent infinite loops
      setSelectedTags(prev => {
        const prevSorted = [...prev].sort();
        const newSorted = [...assignedTagIds].sort();
        if (JSON.stringify(prevSorted) !== JSON.stringify(newSorted)) {
          return assignedTagIds;
        }
        return prev;
      });
    } else if (!pet) {
      setSelectedTags(prev => prev.length > 0 ? [] : prev);
    }
  }, [pet?.id, petTags]);

  // Handle image selection
  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid File Type",
          description: "Please select a JPEG or PNG image file.",
          variant: "destructive",
        });
        return;
      }

      // Check file size (limit to 25MB)
      if (file.size > 25 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select an image under 25MB.",
          variant: "destructive",
        });
        return;
      }

      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Clear selected image
  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  // Reset image state when modal closes or pet changes
  useEffect(() => {
    if (!open) {
      setSelectedImage(null);
      setImagePreview(null);
    }
  }, [open]);

  // Set existing pet image preview if available
  useEffect(() => {
    if (pet?.photos && Array.isArray(pet.photos) && pet.photos.length > 0) {
      setImagePreview(pet.photos[0]);
    } else {
      setImagePreview(null);
    }
    setSelectedImage(null);
  }, [pet]);

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Ensure birthDate is handled properly
      const processedData = {
        ...data,
        birthDate: data.birthDate || undefined,
      };
      
      // Handle image upload
      if (selectedImage) {
        const formData = new FormData();
        formData.append('image', selectedImage);
        formData.append('petData', JSON.stringify(processedData));
        
        const response = await fetch('/api/pets/with-image', {
          method: 'POST',
          body: formData,
        });
        
        if (!response.ok) {
          throw new Error('Failed to create pet with image');
        }
        
        return response.json();
      } else {
        const response = await apiRequest("POST", "/api/pets", processedData);
        return response.json();
      }
    },
    onSuccess: async (newPet) => {
      // Add tags to the new pet
      if (selectedTags.length > 0) {
        for (const tagId of selectedTags) {
          await apiRequest("POST", `/api/pets/${newPet.id}/tags`, { tagId });
        }
      }
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Success", description: "Pet added successfully" });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to add pet", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: FormData) => {
      console.log("Update mutation started with data:", data);
      console.log("Pet ID:", pet?.id);
      
      try {
        let response: any;
        
        // Handle image upload for updates
        if (selectedImage) {
          const formData = new FormData();
          formData.append('image', selectedImage);
          formData.append('petData', JSON.stringify(data));
          
          const fetchResponse = await fetch(`/api/pets/${pet?.id}/with-image`, {
            method: 'PUT',
            body: formData,
          });
          
          if (!fetchResponse.ok) {
            throw new Error('Failed to update pet with image');
          }
          
          response = { json: () => fetchResponse.json() };
        } else {
          response = await apiRequest("PUT", `/api/pets/${pet?.id}`, data);
        }
        
        console.log("Pet update response:", response);
        
        // Update tags - remove old ones and add new ones
        const currentTagIds = Array.isArray(petTags) 
          ? petTags.map((pt: any) => pt.tag?.id || pt.tagId).filter(Boolean)
          : [];
        
        console.log("Current tag IDs:", currentTagIds);
        console.log("Selected tag IDs:", selectedTags);
        
        // Remove tags that are no longer selected
        const tagsToRemove = currentTagIds.filter((tagId: number) => !selectedTags.includes(tagId));
        console.log("Tags to remove:", tagsToRemove);
        for (const tagId of tagsToRemove) {
          await apiRequest("DELETE", `/api/pets/${pet?.id}/tags/${tagId}`);
        }
        
        // Add new tags
        const tagsToAdd = selectedTags.filter(tagId => !currentTagIds.includes(tagId));
        console.log("Tags to add:", tagsToAdd);
        for (const tagId of tagsToAdd) {
          await apiRequest("POST", `/api/pets/${pet?.id}/tags`, { tagId });
        }
        
        return response.json();
      } catch (error) {
        console.error("Update mutation error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      console.log("Update mutation successful");
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets", pet?.id, "tags"] });
      
      const formValues = form.getValues();
      if (formValues.deceased && !pet?.deceased) {
        toast({ 
          title: "Pet Moved to Archives", 
          description: "This pet has been marked as deceased and moved to Archives. You can view archived pets from the Archives section in the sidebar." 
        });
      } else {
        toast({ title: "Success", description: "Pet updated successfully" });
      }
      onOpenChange(false);
    },
    onError: (error: any) => {
      console.error("Update mutation onError:", error);
      toast({ title: "Error", description: error.message || "Failed to update pet", variant: "destructive" });
    },
  });

  const createTagMutation = useMutation({
    mutationFn: async (tagData: { name: string; color: string }) => {
      const response = await apiRequest("POST", "/api/tags", tagData);
      return response.json();
    },
    onSuccess: (newTag) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      setSelectedTags(prev => [...prev, newTag.id]);
      setShowCreateTag(false);
      setNewTagName("");
      setNewTagColor("#3b82f6");
      toast({ title: "Success", description: "Tag created and added to pet" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create tag", variant: "destructive" });
    },
  });

  const handleCreateTag = () => {
    if (newTagName.trim()) {
      createTagMutation.mutate({ name: newTagName.trim(), color: newTagColor });
    }
  };

  const transferOwnershipMutation = useMutation({
    mutationFn: (newClientId: number) => 
      apiRequest("PUT", `/api/pets/${pet?.id}/transfer`, { newClientId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ 
        title: "Success", 
        description: "Pet ownership transferred successfully"
      });
      setTransferDialogOpen(false);
      setSelectedNewClientId("");
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to transfer pet ownership",
        variant: "destructive"
      });
    },
  });

  const handleTransferOwnership = () => {
    if (selectedNewClientId) {
      transferOwnershipMutation.mutate(parseInt(selectedNewClientId));
    }
  };

  const onSubmit = (data: FormData) => {
    console.log("Form submitted with data:", data);
    console.log("Pet object:", pet);
    console.log("Form errors:", form.formState.errors);
    console.log("Form is valid:", form.formState.isValid);
    console.log("Form values:", form.getValues());
    console.log("Update mutation isPending:", updateMutation.isPending);
    
    if (pet) {
      console.log("Calling update mutation for pet ID:", pet.id);
      updateMutation.mutate(data);
    } else {
      console.log("Calling create mutation");
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-md sm:max-w-lg md:max-w-xl lg:max-w-2xl max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>
              {pet ? "Edit Pet" : "Add New Pet"}
            </DialogTitle>
            {pet && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => setTransferDialogOpen(true)}
                    className="cursor-pointer"
                  >
                    <UserMinus className="mr-2 h-4 w-4" />
                    Transfer Pet
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      // TODO: Implement mark as deceased functionality
                      toast({
                        title: "Coming Soon", 
                        description: "Mark as deceased functionality will be implemented soon.",
                      });
                    }}
                    className="cursor-pointer text-red-600 focus:text-red-600"
                  >
                    <Skull className="mr-2 h-4 w-4" />
                    Mark as Deceased
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pet Owner</FormLabel>
                  <Popover open={clientOpen} onOpenChange={setClientOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "w-full justify-between",
                            !field.value && "text-muted-foreground"
                          )}
                          data-testid="select-client"
                        >
                          {field.value
                            ? clients.find(client => client.id === field.value)?.name
                            : "Select owner"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search clients..." />
                        <CommandList>
                          <CommandEmpty>No clients found.</CommandEmpty>
                          <CommandGroup>
                            {clients.map((client) => (
                              <CommandItem
                                value={client.name}
                                key={client.id}
                                onSelect={() => {
                                  form.setValue("clientId", client.id);
                                  setClientOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    client.id === field.value
                                      ? "opacity-100"
                                      : "opacity-0"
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
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pet Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Pet name" {...field} data-testid="input-pet-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gender</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-gender">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="male neutered">Male Neutered</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="female spayed">Female Spayed</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="breed"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Breed</FormLabel>
                  <Popover open={breedOpen} onOpenChange={setBreedOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "w-full justify-between",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value || "Select breed..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search breeds..." />
                        <CommandList>
                          <CommandEmpty>No breed found.</CommandEmpty>
                          <CommandGroup>
                            {DOG_BREEDS.map((breed) => (
                              <CommandItem
                                key={breed}
                                value={breed}
                                onSelect={() => {
                                  if (breed === "Other") {
                                    // Allow custom input for "Other"
                                    const customBreed = prompt("Enter custom breed:");
                                    if (customBreed) {
                                      field.onChange(customBreed);
                                    }
                                  } else {
                                    field.onChange(breed);
                                  }
                                  setBreedOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    field.value === breed ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {breed}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color</FormLabel>
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select color" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PET_COLORS.map((color) => (
                          <SelectItem key={color} value={color.toLowerCase()}>
                            {color}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="weight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Weight</FormLabel>
                    <FormControl>
                      <Input placeholder="Weight (e.g., 25 lbs)" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid grid-cols-2 gap-2">
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="5" 
                          value={field.value?.toString() || ""}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ageUnit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="years">Years</SelectItem>
                          <SelectItem value="months">Months</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="birthDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Birth Date (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        value={field.value ? new Date(field.value).toISOString().split('T')[0] : ""}
                        onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : null)}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="specialNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Special Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any special care instructions, medical notes, or behavioral information..."
                      rows={3}
                      {...field}
                      value={field.value || ""}
                      data-testid="input-special-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Deceased Status Section */}
            <div className="space-y-4 border-t pt-4">
              <FormField
                control={form.control}
                name="deceased"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Deceased</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Mark this pet as deceased
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value || false}
                        onCheckedChange={field.onChange}
                        data-testid="switch-deceased"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {form.watch("deceased") && (
                <FormField
                  control={form.control}
                  name="deceasedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Passing (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          value={field.value ? new Date(field.value).toISOString().split('T')[0] : ""}
                          onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : null)}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                          data-testid="input-deceased-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Image Upload Section */}
            <div>
              <FormLabel className="text-sm font-medium mb-3 block">Pet Photo (Optional)</FormLabel>
              <div className="space-y-3">
                {/* Image Preview */}
                {imagePreview && (
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="Pet preview"
                      className="w-32 h-32 object-cover rounded-lg border-2 border-gray-200"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                      onClick={clearImage}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                
                {/* Upload Button */}
                {!imagePreview && (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Camera className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                    <div className="text-sm text-gray-600 mb-2">
                      Upload a photo of your pet
                    </div>
                    <div className="text-xs text-gray-500 mb-4">
                      JPEG or PNG files only (Max 5MB)
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById('pet-image-input')?.click()}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Choose File
                    </Button>
                    <input
                      id="pet-image-input"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Tags Section */}
            <div>
              <FormLabel className="text-sm font-medium mb-3 block">Tags</FormLabel>
              <div className="space-y-3">
                {/* Selected Tags */}
                {selectedTags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedTags.map((tagId) => {
                      const tag = allTags.find(t => t.id === tagId);
                      return tag ? (
                        <Badge
                          key={tagId}
                          variant="secondary"
                          className="flex items-center gap-1"
                          style={{ backgroundColor: tag.color, color: '#fff' }}
                        >
                          {tag.name}
                          <X
                            size={12}
                            className="cursor-pointer hover:bg-black/20 rounded-full p-0.5"
                            onClick={() => setSelectedTags(prev => prev.filter(id => id !== tagId))}
                          />
                        </Badge>
                      ) : null;
                    })}
                  </div>
                )}

                {/* Add Tag Dropdown */}
                <div className="flex gap-2">
                  <Select
                    value=""
                    onValueChange={(value) => {
                      const tagId = parseInt(value);
                      if (!selectedTags.includes(tagId)) {
                        setSelectedTags(prev => [...prev, tagId]);
                      }
                    }}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Add a tag..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allTags
                        .filter(tag => !selectedTags.includes(tag.id))
                        .map((tag) => (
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
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCreateTag(!showCreateTag)}
                    className="flex items-center gap-1"
                  >
                    <Plus size={14} />
                    New Tag
                  </Button>
                </div>

                {/* Create New Tag Section */}
                {showCreateTag && (
                  <div className="border rounded-lg p-3 space-y-3 bg-slate-50">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Tag name"
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="color"
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        className="w-16 h-9 p-1"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowCreateTag(false);
                          setNewTagName("");
                          setNewTagColor("#3b82f6");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleCreateTag}
                        disabled={!newTagName.trim() || createTagMutation.isPending}
                      >
                        {createTagMutation.isPending ? "Creating..." : "Create Tag"}
                      </Button>
                    </div>
                  </div>
                )}

                {allTags.length === 0 && !showCreateTag && (
                  <p className="text-sm text-muted-foreground">
                    No tags available. Create your first tag above to organize your pets.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {pet ? "Update Pet" : "Add Pet"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>

      {/* Transfer Ownership Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer {pet?.name} to New Owner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Select New Owner</label>
              <Popover open={transferClientSearchOpen} onOpenChange={setTransferClientSearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={transferClientSearchOpen}
                    className="w-full justify-between mt-2"
                  >
                    {selectedNewClientId
                      ? clients.find(c => c.id === parseInt(selectedNewClientId))?.name
                      : "Select a client..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandInput placeholder="Search clients..." />
                    <CommandList>
                      <CommandEmpty>No clients found.</CommandEmpty>
                      <CommandGroup>
                        {clients
                          .filter(c => c.id !== pet?.clientId)
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map((client) => (
                            <CommandItem
                              key={client.id}
                              value={client.name}
                              onSelect={() => {
                                setSelectedNewClientId(client.id.toString());
                                setTransferClientSearchOpen(false);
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
              <Button variant="outline" onClick={() => {
                setTransferDialogOpen(false);
                setSelectedNewClientId("");
              }}>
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
    </Dialog>
  );
}