import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  "Mixed Breed"
].sort();

interface BreedSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function BreedSelector({ value, onChange, placeholder = "Select breed...", className }: BreedSelectorProps) {
  const [open, setOpen] = useState(false);
  const [customBreedInput, setCustomBreedInput] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch custom breeds
  const { data: customBreeds = [] } = useQuery({
    queryKey: ["/api/custom-breeds"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/custom-breeds");
      return response.json();
    },
  });

  // Create custom breed mutation
  const createCustomBreedMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest("POST", "/api/custom-breeds", { name });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-breeds"] });
      toast({
        title: "Custom breed created",
        description: "The custom breed has been saved for future use.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating custom breed",
        description: error.message || "Failed to create custom breed",
        variant: "destructive",
      });
    },
  });

  // Combine all breeds
  const allBreeds = [
    ...DOG_BREEDS,
    ...customBreeds.map((breed: any) => breed.name),
  ].sort();

  // Filter breeds based on search
  const [searchValue, setSearchValue] = useState("");
  const filteredBreeds = allBreeds
    .filter(breed => breed.toLowerCase().includes(searchValue.toLowerCase()))
    .sort((a, b) => a.localeCompare(b));

  const handleCreateCustomBreed = async () => {
    if (!customBreedInput.trim()) return;

    try {
      await createCustomBreedMutation.mutateAsync(customBreedInput.trim());
      onChange(customBreedInput.trim());
      setCustomBreedInput("");
      setShowCustomInput(false);
      setOpen(false);
    } catch (error) {
      console.error("Error creating custom breed:", error);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between", !value && "text-muted-foreground", className)}
        >
          {value || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput
            placeholder="Search breeds..."
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList>
            <CommandEmpty>
              <div className="p-2">
                <p className="text-sm text-muted-foreground mb-2">No breed found.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomInput(true)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Custom Breed
                </Button>
              </div>
            </CommandEmpty>
            <CommandGroup>
              {filteredBreeds.map((breed) => (
                <CommandItem
                  key={breed}
                  value={breed}
                  onSelect={() => {
                    onChange(breed);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === breed ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {breed}
                  {customBreeds.some((custom: any) => custom.name === breed) && (
                    <span className="ml-auto text-xs text-blue-600">Custom</span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
        
        {showCustomInput && (
          <div className="p-3 border-t">
            <Label htmlFor="custom-breed" className="text-sm font-medium">
              Custom Breed Name
            </Label>
            <div className="flex gap-2 mt-2">
              <Input
                id="custom-breed"
                value={customBreedInput}
                onChange={(e) => setCustomBreedInput(e.target.value)}
                placeholder="Enter breed name..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateCustomBreed();
                  }
                }}
              />
              <Button
                size="sm"
                onClick={handleCreateCustomBreed}
                disabled={!customBreedInput.trim() || createCustomBreedMutation.isPending}
              >
                {createCustomBreedMutation.isPending ? "Adding..." : "Add"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowCustomInput(false);
                  setCustomBreedInput("");
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}