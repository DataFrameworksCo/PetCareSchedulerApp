import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { X, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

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

interface PetFormInlineProps {
  onClose: () => void;
  clientId: number;
  clientName: string;
}

export default function PetFormInline({ onClose, clientId, clientName }: PetFormInlineProps) {
  const { toast } = useToast();
  const [breedOpen, setBreedOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    breed: "",
    gender: "",
    color: "",
    age: "",
    weight: "",
    specialNotes: "",
    tags: [] as number[],
    clientId: clientId,
  });

  const { data: tags } = useQuery({
    queryKey: ["/api/tags"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      console.log("Creating pet with data:", data);
      // Convert age to number if it's a string
      const processedData = {
        ...data,
        age: data.age ? parseInt(data.age) : null,
      };
      const response = await apiRequest("POST", "/api/pets", processedData);
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
      }
      const result = await response.json();
      console.log("Pet creation response:", result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Success", description: "Pet added successfully" });
      onClose();
      setFormData({ name: "", breed: "", gender: "", color: "", age: "", weight: "", specialNotes: "", tags: [], clientId: clientId });
    },
    onError: (error: any) => {
      console.error("Pet creation error:", error);
      toast({ title: "Error", description: error.message || "Failed to add pet", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Form submitted with data:", formData);
    
    if (!formData.name || !formData.breed) {
      toast({ title: "Error", description: "Please fill in name and breed", variant: "destructive" });
      return;
    }
    
    createMutation.mutate(formData);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Add Pet for {clientName}</CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium mb-1">
              Pet Name *
            </label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Pet name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Breed *
            </label>
            <Popover open={breedOpen} onOpenChange={setBreedOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className={cn(
                    "w-full justify-between",
                    !formData.breed && "text-muted-foreground"
                  )}
                >
                  {formData.breed || "Select breed..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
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
                              const customBreed = prompt("Enter custom breed:");
                              if (customBreed) {
                                setFormData({ ...formData, breed: customBreed });
                              }
                            } else {
                              setFormData({ ...formData, breed: breed });
                            }
                            setBreedOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.breed === breed ? "opacity-100" : "opacity-0"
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
          </div>

          <div>
            <label htmlFor="gender" className="block text-sm font-medium mb-1">
              Gender
            </label>
            <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="male neutered">Male Neutered</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="female spayed">Female Spayed</SelectItem>
                <SelectItem value="unknown">Unknown</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="color" className="block text-sm font-medium mb-1">
              Color
            </label>
            <Input
              id="color"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              placeholder="e.g., Golden, Black, Brown"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="age" className="block text-sm font-medium mb-1">
                Age (years)
              </label>
              <Input
                id="age"
                type="number"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                placeholder="3"
                min="0"
                max="30"
              />
            </div>

            <div>
              <label htmlFor="weight" className="block text-sm font-medium mb-1">
                Weight
              </label>
              <Input
                id="weight"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                placeholder="25 lbs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="specialNotes" className="block text-sm font-medium mb-1">
              Special Notes
            </label>
            <Textarea
              id="specialNotes"
              value={formData.specialNotes}
              onChange={(e) => setFormData({ ...formData, specialNotes: e.target.value })}
              placeholder="Any special notes about the pet..."
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Tags</label>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {tags?.map((tag: any) => (
                <div key={tag.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`tag-${tag.id}`}
                    checked={formData.tags.includes(tag.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setFormData({ ...formData, tags: [...formData.tags, tag.id] });
                      } else {
                        setFormData({ ...formData, tags: formData.tags.filter(id => id !== tag.id) });
                      }
                    }}
                  />
                  <label htmlFor={`tag-${tag.id}`} className="text-sm cursor-pointer">
                    {tag.name}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createMutation.isPending}
              onClick={() => console.log("Submit button clicked")}
            >
              {createMutation.isPending ? "Adding..." : "Add Pet"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}