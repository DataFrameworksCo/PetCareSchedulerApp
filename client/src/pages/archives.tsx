import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Archive, 
  PawPrint,
  Calendar,
  User
} from "lucide-react";

interface Pet {
  id: number;
  name: string;
  breed?: string;
  species?: string;
  deceased?: boolean;
  deceasedDate?: string;
  clientId: number;
}

interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
}

export default function ArchivesPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: pets = [], isLoading: petsLoading } = useQuery<Pet[]>({
    queryKey: ["/api/pets"]
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"]
  });

  const deceasedPets = pets.filter(pet => pet.deceased);

  const filteredDeceasedPets = deceasedPets.filter(pet => {
    const client = clients.find(c => c.id === pet.clientId);
    const matchesSearch = !searchTerm || 
      pet.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pet.breed?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client?.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => a.name.localeCompare(b.name));

  const getClientName = (clientId: number) => {
    const client = clients.find(c => c.id === clientId);
    return client?.name || 'Unknown Client';
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Archive className="h-8 w-8 text-slate-600" />
            Archives
          </h1>
          <p className="text-muted-foreground">
            View archived and deceased pets
          </p>
        </div>
      </div>

      <Tabs defaultValue="deceased" className="space-y-4">
        <TabsList>
          <TabsTrigger value="deceased" className="flex items-center gap-2">
            <PawPrint className="h-4 w-4" />
            Deceased Pets ({deceasedPets.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="deceased" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deceased Pets</CardTitle>
              <CardDescription>
                Pets that have been marked as deceased are archived here for record keeping
              </CardDescription>
              <div className="relative mt-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search by pet name, breed, or owner..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardHeader>
            <CardContent>
              {petsLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : filteredDeceasedPets.length === 0 ? (
                <div className="text-center py-12">
                  <Archive className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">
                    {searchTerm ? 'No deceased pets match your search' : 'No deceased pets in archives'}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredDeceasedPets.map((pet) => (
                    <Card key={pet.id} className="border-slate-200 bg-slate-50 opacity-70">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-full bg-slate-200 flex items-center justify-center">
                              <PawPrint className="h-6 w-6 text-slate-400" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-slate-600">{pet.name}</h3>
                              <p className="text-sm text-muted-foreground">{pet.breed || 'Unknown breed'}</p>
                            </div>
                          </div>
                          <Badge variant="destructive" className="text-xs">
                            Deceased
                          </Badge>
                        </div>
                        <div className="mt-4 space-y-2 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <User className="h-4 w-4" />
                            <span>Owner: {getClientName(pet.clientId)}</span>
                          </div>
                          {pet.deceasedDate && (
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              <span>Passed: {formatDate(pet.deceasedDate)}</span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
