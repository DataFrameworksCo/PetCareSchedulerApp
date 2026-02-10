import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  Truck,
  MapPin,
  Plus,
  History,
  DollarSign,
  Navigation,
  PawPrint,
  Package,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { MileageEntry, MileageRate, Client, Pet } from "@shared/schema";
import { format } from "date-fns";

export default function PetCratePage() {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [petOpen, setPetOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    tripType: "delivery",
    petName: "",
    clientName: "",
    startLocation: "",
    endLocation: "",
    miles: "",
    notes: "",
    tripDate: format(new Date(), "yyyy-MM-dd"),
  });

  const { data: myEntries, isLoading } = useQuery<MileageEntry[]>({
    queryKey: ["/api/mileage/me"],
  });

  const { data: myRate } = useQuery<MileageRate | { ratePerMile: string }>({
    queryKey: ["/api/mileage-rate/me"],
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    enabled: showForm,
  });

  const { data: allPets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/pets"],
    enabled: showForm,
  });

  const filteredPets = useMemo(() => {
    if (selectedClientId) {
      return allPets.filter((pet) => pet.clientId === selectedClientId && !pet.deceased);
    }
    return allPets.filter((pet) => !pet.deceased);
  }, [allPets, selectedClientId]);

  const sortedClients = useMemo(() => {
    return [...clients].sort((a, b) => a.name.localeCompare(b.name));
  }, [clients]);

  const sortedPets = useMemo(() => {
    return [...filteredPets].sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredPets]);

  const handleClientSelect = (clientId: number) => {
    const client = clients.find((c) => c.id === clientId);
    setSelectedClientId(clientId);
    setFormData({ ...formData, clientName: client?.name || "" });
    setSelectedPetId(null);
    setFormData((prev) => ({ ...prev, clientName: client?.name || "", petName: "" }));
    setClientOpen(false);
  };

  const handlePetSelect = (petId: number) => {
    const pet = allPets.find((p) => p.id === petId);
    setSelectedPetId(petId);
    if (pet) {
      setFormData((prev) => ({ ...prev, petName: pet.name }));
      if (!selectedClientId && pet.clientId) {
        const client = clients.find((c) => c.id === pet.clientId);
        if (client) {
          setSelectedClientId(client.id);
          setFormData((prev) => ({ ...prev, petName: pet.name, clientName: client.name }));
        }
      }
    }
    setPetOpen(false);
  };

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await apiRequest("POST", "/api/mileage", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mileage/me"] });
      setShowForm(false);
      setSelectedClientId(null);
      setSelectedPetId(null);
      setFormData({
        tripType: "delivery",
        petName: "",
        clientName: "",
        startLocation: "",
        endLocation: "",
        miles: "",
        notes: "",
        tripDate: format(new Date(), "yyyy-MM-dd"),
      });
      toast({ title: "Trip Logged", description: "Your mileage has been recorded successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to log trip", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/mileage/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mileage/me"] });
      toast({ title: "Entry Deleted", description: "Mileage entry removed." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete entry", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.miles || parseFloat(formData.miles) <= 0) {
      toast({ title: "Error", description: "Please enter valid miles", variant: "destructive" });
      return;
    }
    createMutation.mutate(formData);
  };

  const ratePerMile = parseFloat(myRate?.ratePerMile || "0.67");
  const totalMiles = myEntries?.reduce((sum, e) => sum + parseFloat(e.miles), 0) || 0;
  const totalReimbursement = totalMiles * ratePerMile;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        <div className="text-center py-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Package className="h-8 w-8 text-amber-600" />
            <h1 className="text-2xl font-bold text-amber-800 dark:text-amber-400">Pet Crate</h1>
          </div>
          <p className="text-sm text-amber-600 dark:text-amber-500">Delivery & Pickup Mileage Tracker</p>
          {currentUser && (
            <p className="text-xs text-gray-500 mt-1">
              Logged in as {currentUser.firstName || currentUser.username}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-white dark:bg-gray-800 border-amber-200 dark:border-amber-700">
            <CardContent className="p-3 text-center">
              <Navigation className="h-5 w-5 mx-auto text-amber-600 mb-1" />
              <p className="text-lg font-bold text-amber-800 dark:text-amber-400">{totalMiles.toFixed(1)}</p>
              <p className="text-xs text-gray-500">Total Miles</p>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-gray-800 border-amber-200 dark:border-amber-700">
            <CardContent className="p-3 text-center">
              <DollarSign className="h-5 w-5 mx-auto text-green-600 mb-1" />
              <p className="text-lg font-bold text-green-700 dark:text-green-400">${totalReimbursement.toFixed(2)}</p>
              <p className="text-xs text-gray-500">Reimbursement</p>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-gray-800 border-amber-200 dark:border-amber-700">
            <CardContent className="p-3 text-center">
              <Truck className="h-5 w-5 mx-auto text-blue-600 mb-1" />
              <p className="text-lg font-bold text-blue-700 dark:text-blue-400">{myEntries?.length || 0}</p>
              <p className="text-xs text-gray-500">Total Trips</p>
            </CardContent>
          </Card>
        </div>

        {!showForm ? (
          <Button
            onClick={() => setShowForm(true)}
            className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white text-lg font-semibold rounded-xl shadow-lg"
          >
            <Plus className="h-6 w-6 mr-2" />
            Log New Trip
          </Button>
        ) : (
          <Card className="border-amber-300 dark:border-amber-700 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <PawPrint className="h-5 w-5 text-amber-600" />
                Log Trip
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Trip Type</Label>
                  <Select value={formData.tripType} onValueChange={(v) => setFormData({ ...formData, tripType: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pickup">Pickup</SelectItem>
                      <SelectItem value="delivery">Delivery</SelectItem>
                      <SelectItem value="round-trip">Round Trip (Pickup & Delivery)</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={formData.tripDate}
                    onChange={(e) => setFormData({ ...formData, tripDate: e.target.value })}
                  />
                </div>

                <div>
                  <Label>Client</Label>
                  <Popover open={clientOpen} onOpenChange={setClientOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={clientOpen}
                        className="w-full justify-between font-normal"
                      >
                        {selectedClientId
                          ? clients.find((c) => c.id === selectedClientId)?.name || "Select client..."
                          : "Select client..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search clients..." />
                        <CommandList>
                          <CommandEmpty>No client found.</CommandEmpty>
                          <CommandGroup>
                            {sortedClients.map((client) => (
                              <CommandItem
                                key={client.id}
                                value={client.name}
                                onSelect={() => handleClientSelect(client.id)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedClientId === client.id ? "opacity-100" : "opacity-0"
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

                <div>
                  <Label>Pet</Label>
                  <Popover open={petOpen} onOpenChange={setPetOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={petOpen}
                        className="w-full justify-between font-normal"
                      >
                        {selectedPetId
                          ? allPets.find((p) => p.id === selectedPetId)?.name || "Select pet..."
                          : "Select pet..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search pets..." />
                        <CommandList>
                          <CommandEmpty>No pet found.</CommandEmpty>
                          <CommandGroup>
                            {sortedPets.map((pet) => {
                              const owner = clients.find((c) => c.id === pet.clientId);
                              return (
                                <CommandItem
                                  key={pet.id}
                                  value={`${pet.name} ${owner?.name || ""}`}
                                  onSelect={() => handlePetSelect(pet.id)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedPetId === pet.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <span>{pet.name}</span>
                                  {owner && !selectedClientId && (
                                    <span className="ml-1 text-xs text-gray-400">({owner.name})</span>
                                  )}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {selectedClientId && filteredPets.length === 0 && (
                    <p className="text-xs text-gray-400 mt-1">No pets found for this client</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>From</Label>
                    <Input
                      placeholder="Start location"
                      value={formData.startLocation}
                      onChange={(e) => setFormData({ ...formData, startLocation: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>To</Label>
                    <Input
                      placeholder="End location"
                      value={formData.endLocation}
                      onChange={(e) => setFormData({ ...formData, endLocation: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Miles Driven *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="Enter miles"
                    value={formData.miles}
                    onChange={(e) => setFormData({ ...formData, miles: e.target.value })}
                    className="text-lg h-12"
                    required
                  />
                  {formData.miles && parseFloat(formData.miles) > 0 && (
                    <p className="text-xs text-green-600 mt-1">
                      Estimated reimbursement: ${(parseFloat(formData.miles) * ratePerMile).toFixed(2)} (${ratePerMile}/mi)
                    </p>
                  )}
                </div>

                <div>
                  <Label>Notes</Label>
                  <Textarea
                    placeholder="Any additional notes..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="flex-1 bg-amber-600 hover:bg-amber-700"
                  >
                    {createMutation.isPending ? "Saving..." : "Save Trip"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="border-amber-200 dark:border-amber-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="h-5 w-5 text-amber-600" />
              Recent Trips
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center text-gray-500 py-4">Loading trips...</p>
            ) : myEntries && myEntries.length > 0 ? (
              <div className="space-y-3">
                {myEntries.slice(0, 20).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between p-3 bg-amber-50 dark:bg-gray-800 rounded-lg border border-amber-100 dark:border-amber-800"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge
                          variant="outline"
                          className={
                            entry.tripType === "pickup"
                              ? "border-blue-300 text-blue-700 bg-blue-50"
                              : entry.tripType === "delivery"
                              ? "border-green-300 text-green-700 bg-green-50"
                              : entry.tripType === "round-trip"
                              ? "border-purple-300 text-purple-700 bg-purple-50"
                              : "border-gray-300 text-gray-700 bg-gray-50"
                          }
                        >
                          {entry.tripType === "round-trip" ? "Round Trip" : entry.tripType.charAt(0).toUpperCase() + entry.tripType.slice(1)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {format(new Date(entry.tripDate + "T00:00:00"), "MMM d, yyyy")}
                        </span>
                      </div>
                      {(entry.petName || entry.clientName) && (
                        <p className="text-sm font-medium">
                          {entry.petName && <span><PawPrint className="h-3 w-3 inline mr-1" />{entry.petName}</span>}
                          {entry.petName && entry.clientName && " — "}
                          {entry.clientName && <span>{entry.clientName}</span>}
                        </p>
                      )}
                      {(entry.startLocation || entry.endLocation) && (
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3" />
                          {entry.startLocation}{entry.startLocation && entry.endLocation && " → "}{entry.endLocation}
                        </p>
                      )}
                      {entry.notes && <p className="text-xs text-gray-400 mt-1">{entry.notes}</p>}
                    </div>
                    <div className="text-right ml-3 flex-shrink-0">
                      <p className="font-bold text-amber-800 dark:text-amber-400">{parseFloat(entry.miles).toFixed(1)} mi</p>
                      <p className="text-xs text-green-600">${(parseFloat(entry.miles) * ratePerMile).toFixed(2)}</p>
                      <button
                        onClick={() => {
                          if (confirm("Delete this trip entry?")) {
                            deleteMutation.mutate(entry.id);
                          }
                        }}
                        className="text-xs text-red-400 hover:text-red-600 mt-1"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Truck className="h-12 w-12 mx-auto text-amber-300 mb-3" />
                <p className="text-gray-500">No trips logged yet</p>
                <p className="text-xs text-gray-400 mt-1">Tap "Log New Trip" to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center text-xs text-gray-400 pb-4">
          Your rate: ${ratePerMile}/mile • Contact admin to update
        </div>
      </div>
    </div>
  );
}
