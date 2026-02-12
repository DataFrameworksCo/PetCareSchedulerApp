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
  PawPrint,
  Package,
  Check,
  ChevronsUpDown,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { MileageEntry, Client, Pet } from "@shared/schema";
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
    notes: "",
    tripDate: format(new Date(), "yyyy-MM-dd"),
  });

  const { data: myEntries, isLoading } = useQuery<MileageEntry[]>({
    queryKey: ["/api/mileage/me"],
  });

  const { data: myRate } = useQuery<any>({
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
        notes: "",
        tripDate: format(new Date(), "yyyy-MM-dd"),
      });
      toast({ title: "Trip Logged", description: "Your trip has been recorded successfully." });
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
      toast({ title: "Entry Deleted", description: "Trip entry removed." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete entry", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const costPerTrip = parseFloat(myRate?.effectiveCostPerTrip || "0");
  const totalTrips = myEntries?.length || 0;
  const totalCost = totalTrips * costPerTrip;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/80 to-orange-50/60">
      <div className="max-w-lg mx-auto p-4 space-y-5">
        <div className="text-center py-5">
          <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-200/50">
            <Package className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Pet Crate</h1>
          <p className="text-sm text-amber-600/80 mt-1">Delivery & Pickup Trip Tracker</p>
          {currentUser && (
            <p className="text-xs text-slate-400 mt-1">
              Logged in as {currentUser.firstName || currentUser.username}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-white/90 backdrop-blur-sm border-blue-100 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Truck className="h-4 w-4 text-blue-600" />
              </div>
              <p className="text-xl font-bold text-slate-800">{totalTrips}</p>
              <p className="text-[11px] text-slate-400 font-medium">Total Trips</p>
            </CardContent>
          </Card>
          <Card className="bg-white/90 backdrop-blur-sm border-amber-100 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                <DollarSign className="h-4 w-4 text-amber-600" />
              </div>
              <p className="text-xl font-bold text-amber-700">${costPerTrip.toFixed(2)}</p>
              <p className="text-[11px] text-slate-400 font-medium">Per Trip</p>
            </CardContent>
          </Card>
          <Card className="bg-white/90 backdrop-blur-sm border-emerald-100 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="text-xl font-bold text-emerald-700">${totalCost.toFixed(2)}</p>
              <p className="text-[11px] text-slate-400 font-medium">Total Cost</p>
            </CardContent>
          </Card>
        </div>

        {!showForm ? (
          <Button
            onClick={() => setShowForm(true)}
            className="w-full h-13 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-base font-semibold rounded-xl shadow-lg shadow-amber-200/50 transition-all duration-200"
          >
            <Plus className="h-5 w-5 mr-2" />
            Log New Trip
          </Button>
        ) : (
          <Card className="border-amber-200/60 shadow-lg bg-white/95 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                  <PawPrint className="h-4 w-4 text-amber-600" />
                </div>
                Log Trip
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Trip Type</Label>
                    <Select value={formData.tripType} onValueChange={(v) => setFormData({ ...formData, tripType: v })}>
                      <SelectTrigger className="mt-1.5 h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pickup">Pickup</SelectItem>
                        <SelectItem value="delivery">Delivery</SelectItem>
                        <SelectItem value="round-trip">Round Trip</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-xs font-medium text-slate-600">Date</Label>
                    <Input
                      type="date"
                      value={formData.tripDate}
                      onChange={(e) => setFormData({ ...formData, tripDate: e.target.value })}
                      className="mt-1.5 h-10"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-medium text-slate-600">Client</Label>
                  <Popover open={clientOpen} onOpenChange={setClientOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={clientOpen}
                        className="w-full justify-between font-normal mt-1.5 h-10"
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
                  <Label className="text-xs font-medium text-slate-600">Pet</Label>
                  <Popover open={petOpen} onOpenChange={setPetOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={petOpen}
                        className="w-full justify-between font-normal mt-1.5 h-10"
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
                                    <span className="ml-1 text-xs text-slate-400">({owner.name})</span>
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
                    <p className="text-xs text-slate-400 mt-1">No pets found for this client</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-medium text-slate-600">From</Label>
                    <Input
                      placeholder="Start location"
                      value={formData.startLocation}
                      onChange={(e) => setFormData({ ...formData, startLocation: e.target.value })}
                      className="mt-1.5 h-10"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">To</Label>
                    <Input
                      placeholder="End location"
                      value={formData.endLocation}
                      onChange={(e) => setFormData({ ...formData, endLocation: e.target.value })}
                      className="mt-1.5 h-10"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-medium text-slate-600">Notes</Label>
                  <Textarea
                    placeholder="Any additional notes..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    className="mt-1.5"
                  />
                </div>

                <div className="flex gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                    className="flex-1 h-11"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="flex-1 h-11 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-sm font-semibold"
                  >
                    {createMutation.isPending ? "Saving..." : "Save Trip"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="border-slate-200/60 shadow-sm bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-slate-700">
              <History className="h-4 w-4 text-amber-600" />
              Recent Trips
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-amber-300 border-t-amber-600 rounded-full animate-spin" />
              </div>
            ) : myEntries && myEntries.length > 0 ? (
              <div className="space-y-2.5">
                {myEntries.slice(0, 20).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between p-3.5 bg-slate-50/80 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-md",
                            entry.tripType === "pickup"
                              ? "border-blue-200 text-blue-700 bg-blue-50"
                              : entry.tripType === "delivery"
                              ? "border-emerald-200 text-emerald-700 bg-emerald-50"
                              : entry.tripType === "round-trip"
                              ? "border-purple-200 text-purple-700 bg-purple-50"
                              : "border-slate-200 text-slate-600 bg-slate-50"
                          )}
                        >
                          {entry.tripType === "round-trip" ? "Round Trip" : entry.tripType.charAt(0).toUpperCase() + entry.tripType.slice(1)}
                        </Badge>
                        <span className="text-[11px] text-slate-400">
                          {format(new Date(entry.tripDate + "T00:00:00"), "MMM d, yyyy")}
                        </span>
                      </div>
                      {(entry.petName || entry.clientName) && (
                        <p className="text-sm font-medium text-slate-700">
                          {entry.petName && <span><PawPrint className="h-3 w-3 inline mr-1 text-amber-500" />{entry.petName}</span>}
                          {entry.petName && entry.clientName && <span className="text-slate-300 mx-1">&mdash;</span>}
                          {entry.clientName && <span className="text-slate-500">{entry.clientName}</span>}
                        </p>
                      )}
                      {(entry.startLocation || entry.endLocation) && (
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{entry.startLocation}{entry.startLocation && entry.endLocation && " → "}{entry.endLocation}</span>
                        </p>
                      )}
                      {entry.notes && <p className="text-[11px] text-slate-400 mt-1 truncate">{entry.notes}</p>}
                    </div>
                    <div className="text-right ml-3 flex-shrink-0">
                      {parseFloat(entry.miles) > 0 && (
                        <p className="text-xs text-slate-500">{parseFloat(entry.miles).toFixed(1)} mi</p>
                      )}
                      <p className="font-bold text-emerald-600 text-sm">${costPerTrip.toFixed(2)}</p>
                      <button
                        onClick={() => {
                          if (confirm("Delete this trip entry?")) {
                            deleteMutation.mutate(entry.id);
                          }
                        }}
                        className="mt-1.5 p-1 rounded-md text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Truck className="h-7 w-7 text-amber-300" />
                </div>
                <p className="text-sm text-slate-500 font-medium">No trips logged yet</p>
                <p className="text-xs text-slate-400 mt-1">Tap "Log New Trip" to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        {costPerTrip > 0 && (
          <div className="text-center text-xs text-slate-400 pb-6 pt-1">
            Cost per trip: ${costPerTrip.toFixed(2)}
          </div>
        )}
      </div>
    </div>
  );
}
