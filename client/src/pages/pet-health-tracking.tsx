import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Heart, 
  Plus, 
  Syringe, 
  Scale, 
  Activity, 
  FileText, 
  Calendar,
  AlertTriangle,
  Camera,
  Search,
  Filter
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PetHealthRecord, Pet, Client } from "@shared/schema";

type PetWithHealth = Pet & {
  client: Client;
  healthRecords: PetHealthRecord[];
  latestWeight: number | null;
  vaccinesUpToDate: boolean;
  nextDue: string | null;
};

export default function PetHealthTrackingPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPet, setSelectedPet] = useState<number | null>(null);
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [filterType, setFilterType] = useState("all");

  const { data: pets, isLoading } = useQuery<PetWithHealth[]>({
    queryKey: ["/api/pets/health"],
  });

  const { data: healthRecord } = useQuery<PetHealthRecord[]>({
    queryKey: ["/api/pets", selectedPet, "health"],
    enabled: !!selectedPet,
  });

  const addHealthRecordMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/pets/health-records", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets/health"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets", selectedPet, "health"] });
      setShowAddRecord(false);
      toast({
        title: "Health record added",
        description: "Pet health record added successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error adding record",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredPets = pets?.filter(pet => {
    const matchesSearch = pet.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         pet.client.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterType === "all" || 
                         (filterType === "vaccines_due" && !pet.vaccinesUpToDate) ||
                         (filterType === "recent_visits" && pet.healthRecords.some(r => 
                           new Date(r.createdAt).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000));
    
    return matchesSearch && matchesFilter;
  });

  const getRecordTypeColor = (type: string) => {
    switch (type) {
      case "vaccination": return "bg-green-100 text-green-800";
      case "checkup": return "bg-blue-100 text-blue-800";
      case "treatment": return "bg-orange-100 text-orange-800";
      case "surgery": return "bg-red-100 text-red-800";
      case "medication": return "bg-purple-100 text-purple-800";
      case "weight": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getRecordTypeIcon = (type: string) => {
    switch (type) {
      case "vaccination": return <Syringe className="h-4 w-4" />;
      case "checkup": return <Heart className="h-4 w-4" />;
      case "weight": return <Scale className="h-4 w-4" />;
      case "treatment": return <Activity className="h-4 w-4" />;
      case "surgery": return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pet Health Tracking</h1>
          <p className="text-muted-foreground">
            Monitor pet health records, vaccinations, and wellness
          </p>
        </div>
        <Button onClick={() => setShowAddRecord(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Health Record
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search pets or owners..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full md:w-48">
            <SelectValue placeholder="Filter pets" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Pets</SelectItem>
            <SelectItem value="vaccines_due">Vaccines Due</SelectItem>
            <SelectItem value="recent_visits">Recent Visits</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Pet Health Cards */}
      {filteredPets?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Heart className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No pet health records</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start tracking pet health by adding vaccination and checkup records
            </p>
            <Button onClick={() => setShowAddRecord(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add First Health Record
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredPets?.map((pet) => (
            <Card key={pet.id} className={!pet.vaccinesUpToDate ? 'border-yellow-200 bg-yellow-50' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      {pet.name}
                      <span className="text-muted-foreground">•</span>
                      <span className="text-lg font-normal">{pet.client.name}</span>
                    </CardTitle>
                    <CardDescription>
                      {pet.breed} • {pet.gender} • {pet.birthDate ? 
                        `${Math.floor((Date.now() - new Date(pet.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))} years old` 
                        : 'Age unknown'}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {!pet.vaccinesUpToDate && (
                      <Badge variant="destructive" className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Vaccines Due
                      </Badge>
                    )}
                    {pet.vaccinesUpToDate && (
                      <Badge variant="default" className="bg-green-100 text-green-800">
                        Up to Date
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Health Summary */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Current Weight</p>
                    <p className="text-lg font-semibold">
                      {pet.latestWeight ? `${pet.latestWeight} lbs` : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Health Records</p>
                    <p className="text-lg font-semibold">{pet.healthRecords.length}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Last Visit</p>
                    <p className="text-sm">
                      {pet.healthRecords.length > 0 ? 
                        new Date(pet.healthRecords[0].createdAt).toLocaleDateString() : 
                        'No visits recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Next Due</p>
                    <p className="text-sm">
                      {pet.nextDue ? new Date(pet.nextDue).toLocaleDateString() : 'None scheduled'}
                    </p>
                  </div>
                </div>

                {/* Recent Health Records */}
                {pet.healthRecords.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-sm">Recent Health Records</h4>
                    {pet.healthRecords.slice(0, 3).map((record) => (
                      <div key={record.id} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={getRecordTypeColor(record.recordType)}>
                              {getRecordTypeIcon(record.recordType)}
                              {record.recordType}
                            </Badge>
                            <span className="text-sm font-medium">{record.title}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {new Date(record.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        
                        {record.description && (
                          <p className="text-sm text-gray-600 mb-2">{record.description}</p>
                        )}
                        
                        {record.recordType === 'weight' && record.weight && (
                          <div className="bg-blue-50 border border-blue-200 rounded p-2">
                            <p className="text-sm font-medium text-blue-900">
                              Weight: {record.weight} lbs
                            </p>
                          </div>
                        )}

                        {record.recordType === 'vaccination' && record.vaccineType && (
                          <div className="bg-green-50 border border-green-200 rounded p-2">
                            <p className="text-sm font-medium text-green-900">
                              Vaccine: {record.vaccineType}
                              {record.nextDueDate && (
                                <span className="text-green-700 ml-2">
                                  • Next due: {new Date(record.nextDueDate).toLocaleDateString()}
                                </span>
                              )}
                            </p>
                          </div>
                        )}

                        {record.medications && record.medications.length > 0 && (
                          <div className="bg-purple-50 border border-purple-200 rounded p-2">
                            <p className="text-sm font-medium text-purple-900">
                              Medications: {record.medications.join(', ')}
                            </p>
                          </div>
                        )}

                        {record.veterinarianNotes && (
                          <div className="bg-gray-50 border border-gray-200 rounded p-2 mt-2">
                            <p className="text-sm font-medium text-gray-900">Vet Notes:</p>
                            <p className="text-sm text-gray-700">{record.veterinarianNotes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                    
                    {pet.healthRecords.length > 3 && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedPet(pet.id)}
                      >
                        View All {pet.healthRecords.length} Records
                      </Button>
                    )}
                  </div>
                )}

                {pet.healthRecords.length === 0 && (
                  <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
                    <Heart className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No health records yet</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2"
                      onClick={() => {
                        setSelectedPet(pet.id);
                        setShowAddRecord(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Record
                    </Button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t mt-4">
                  <div className="text-sm text-muted-foreground">
                    {pet.notes && (
                      <span>Notes: {pet.notes.substring(0, 50)}{pet.notes.length > 50 ? '...' : ''}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedPet(pet.id)}
                    >
                      <FileText className="h-4 w-4 mr-1" />
                      View Full History
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedPet(pet.id);
                        setShowAddRecord(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Record
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Health Alerts */}
      {pets?.some(pet => !pet.vaccinesUpToDate || pet.nextDue) && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-900">
              <AlertTriangle className="h-5 w-5" />
              Health Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pets?.filter(pet => !pet.vaccinesUpToDate).map(pet => (
                <div key={`vaccine-${pet.id}`} className="text-sm text-yellow-800">
                  <strong>{pet.name}</strong> ({pet.client.name}) - Vaccinations overdue
                </div>
              ))}
              {pets?.filter(pet => pet.nextDue && new Date(pet.nextDue).getTime() < Date.now() + 7 * 24 * 60 * 60 * 1000).map(pet => (
                <div key={`due-${pet.id}`} className="text-sm text-yellow-800">
                  <strong>{pet.name}</strong> ({pet.client.name}) - Health check due {new Date(pet.nextDue!).toLocaleDateString()}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}