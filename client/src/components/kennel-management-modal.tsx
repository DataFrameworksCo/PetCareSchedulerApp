import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Home, User2, Phone, Edit3, Save, X, Plus, Trash2, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";
import { Kennel, KennelAssignment, Pet, Client } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface KennelManagementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date | null;
}

export default function KennelManagementModal({ 
  open, 
  onOpenChange, 
  selectedDate 
}: KennelManagementModalProps) {
  const [selectedKennel, setSelectedKennel] = useState<Kennel | null>(null);
  const [editingKennel, setEditingKennel] = useState<Kennel | null>(null);
  const [showAddKennel, setShowAddKennel] = useState(false);
  const { toast } = useToast();

  const { data: kennels = [] } = useQuery<Kennel[]>({
    queryKey: ["/api/kennels"],
  });

  const { data: assignments = [] } = useQuery<(KennelAssignment & { 
    pet: Pet; 
    client: Client; 
    appointment: { id: number; startDate: string; endDate: string; };
  })[]>({
    queryKey: ["/api/kennel-assignments", selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""],
    enabled: !!selectedDate,
  });

  const updateKennelMutation = useMutation({
    mutationFn: async (kennel: Partial<Kennel>) => {
      const response = await apiRequest("PUT", `/api/kennels/${kennel.id}`, kennel);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kennels"] });
      setEditingKennel(null);
      toast({
        title: "Success",
        description: "Kennel updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createKennelMutation = useMutation({
    mutationFn: async (kennel: Omit<Kennel, 'id' | 'organizationId' | 'createdAt' | 'updatedAt'>) => {
      const response = await apiRequest("POST", "/api/kennels", kennel);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kennels"] });
      setShowAddKennel(false);
      toast({
        title: "Success",
        description: "Kennel created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteKennelMutation = useMutation({
    mutationFn: async (kennelId: number) => {
      await apiRequest("DELETE", `/api/kennels/${kennelId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kennels"] });
      setSelectedKennel(null);
      toast({
        title: "Success",
        description: "Kennel deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getKennelAssignment = (kennelId: number) => {
    return assignments.find(assignment => assignment.kennelId === kennelId);
  };

  const getKennelStatus = (kennel: Kennel) => {
    const assignment = getKennelAssignment(kennel.id);
    if (assignment) {
      return { status: 'occupied', assignment };
    }
    return { status: 'available', assignment: null };
  };

  const handleEditKennel = (kennel: Kennel) => {
    setEditingKennel(kennel);
  };

  const handleSaveKennel = (kennelData: Partial<Kennel>) => {
    if (editingKennel) {
      updateKennelMutation.mutate({ ...editingKennel, ...kennelData });
    }
  };

  const handleDeleteKennel = (kennel: Kennel) => {
    if (confirm(`Are you sure you want to delete kennel ${kennel.kennelNumber}? This action cannot be undone.`)) {
      deleteKennelMutation.mutate(kennel.id);
    }
  };

  const KennelForm = ({ kennel, onSave, onCancel, isNew = false }: {
    kennel?: Kennel;
    onSave: (data: any) => void;
    onCancel: () => void;
    isNew?: boolean;
  }) => {
    const [formData, setFormData] = useState({
      kennelNumber: kennel?.kennelNumber || '',
      kennelType: kennel?.kennelType || 'small',
      size: kennel?.size || '',
      maxCapacity: kennel?.maxCapacity || 1,
      dailyRate: kennel?.dailyRate || '',
      notes: kennel?.notes || '',
      amenities: kennel?.amenities as string[] || [],
    });

    const amenityOptions = [
      'outdoor_run',
      'heated',
      'air_conditioned',
      'private_play_area',
      'window_view',
      'elevated_bed',
      'extra_large',
      'climate_controlled'
    ];

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="kennelNumber">Kennel Number</Label>
            <Input
              id="kennelNumber"
              value={formData.kennelNumber}
              onChange={(e) => setFormData({ ...formData, kennelNumber: e.target.value })}
              placeholder="e.g., K1, Small-A, Large-1"
              required
            />
          </div>
          <div>
            <Label htmlFor="kennelType">Kennel Type</Label>
            <Select value={formData.kennelType} onValueChange={(value) => setFormData({ ...formData, kennelType: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="small">Small</SelectItem>
                <SelectItem value="large">Large</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="size">Size/Dimensions</Label>
            <Input
              id="size"
              value={formData.size}
              onChange={(e) => setFormData({ ...formData, size: e.target.value })}
              placeholder="e.g., 4x6 feet"
            />
          </div>
          <div>
            <Label htmlFor="maxCapacity">Max Capacity</Label>
            <Input
              id="maxCapacity"
              type="number"
              min="1"
              max="5"
              value={formData.maxCapacity}
              onChange={(e) => setFormData({ ...formData, maxCapacity: parseInt(e.target.value) })}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="dailyRate">Daily Rate ($)</Label>
          <Input
            id="dailyRate"
            type="number"
            step="0.01"
            min="0"
            value={formData.dailyRate}
            onChange={(e) => setFormData({ ...formData, dailyRate: e.target.value })}
            placeholder="e.g., 45.00"
          />
        </div>

        <div>
          <Label>Amenities</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {amenityOptions.map((amenity) => (
              <div key={amenity} className="flex items-center space-x-2">
                <Checkbox
                  id={amenity}
                  checked={formData.amenities.includes(amenity)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setFormData({
                        ...formData,
                        amenities: [...formData.amenities, amenity]
                      });
                    } else {
                      setFormData({
                        ...formData,
                        amenities: formData.amenities.filter(a => a !== amenity)
                      });
                    }
                  }}
                />
                <Label htmlFor={amenity} className="text-sm">
                  {amenity.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Special instructions or notes about this kennel..."
            rows={3}
          />
        </div>

        <div className="flex gap-2 pt-4">
          <Button type="submit" disabled={updateKennelMutation.isPending || createKennelMutation.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {isNew ? 'Create Kennel' : 'Save Changes'}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        </div>
      </form>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Home className="h-5 w-5" />
            Kennel Management
            {selectedDate && (
              <span className="text-sm font-normal text-muted-foreground">
                - {format(selectedDate, "MMMM d, yyyy")}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kennels Grid */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">All Kennels ({kennels.length})</h3>
              <Button onClick={() => setShowAddKennel(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Kennel
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {kennels.map((kennel) => {
                const { status, assignment } = getKennelStatus(kennel);
                const isSelected = selectedKennel?.id === kennel.id;
                
                return (
                  <Card 
                    key={kennel.id} 
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      isSelected ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => setSelectedKennel(kennel)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{kennel.kennelNumber}</CardTitle>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant={kennel.kennelType === 'large' ? 'default' : 
                                   kennel.kennelType === 'small' ? 'secondary' : 'outline'}
                          >
                            {kennel.kennelType}
                          </Badge>
                          <Badge 
                            variant={status === 'occupied' ? 'destructive' : 'default'}
                            className={status === 'available' ? 'bg-green-100 text-green-800 border-green-300' : ''}
                          >
                            {status === 'occupied' ? 'Occupied' : 'Available'}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {kennel.size && (
                          <div className="text-sm text-muted-foreground">
                            Size: {kennel.size}
                          </div>
                        )}
                        <div className="text-sm text-muted-foreground">
                          Capacity: {kennel.maxCapacity} pet(s)
                        </div>
                        {kennel.dailyRate && (
                          <div className="text-sm font-medium text-green-600">
                            ${kennel.dailyRate}/day
                          </div>
                        )}
                        
                        {assignment && (
                          <div className="pt-2 border-t">
                            <div className="flex items-center gap-2 text-sm">
                              <User2 className="h-4 w-4 text-blue-500" />
                              <span className="font-medium">{assignment.client.name}</span>
                            </div>
                            <div className="text-sm text-muted-foreground ml-6">
                              {assignment.pet.name} ({assignment.pet.breed})
                            </div>
                            <div className="text-xs text-muted-foreground ml-6 flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(assignment.startDate), "MMM d")} - {format(new Date(assignment.endDate), "MMM d")}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {kennels.length === 0 && (
              <div className="text-center py-12">
                <Home className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Kennels Found</h3>
                <p className="text-muted-foreground mb-4">
                  Get started by adding your first kennel to the system.
                </p>
                <Button onClick={() => setShowAddKennel(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Kennel
                </Button>
              </div>
            )}
          </div>

          {/* Kennel Details/Edit Panel */}
          <div className="lg:col-span-1">
            {showAddKennel ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    Add New Kennel
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <KennelForm
                    onSave={(data) => createKennelMutation.mutate(data)}
                    onCancel={() => setShowAddKennel(false)}
                    isNew={true}
                  />
                </CardContent>
              </Card>
            ) : editingKennel ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Edit3 className="h-5 w-5" />
                    Edit {editingKennel.kennelNumber}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <KennelForm
                    kennel={editingKennel}
                    onSave={(data) => handleSaveKennel(data)}
                    onCancel={() => setEditingKennel(null)}
                  />
                </CardContent>
              </Card>
            ) : selectedKennel ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Home className="h-5 w-5" />
                    {selectedKennel.kennelNumber}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Status:</span>
                      <Badge 
                        variant={getKennelStatus(selectedKennel).status === 'occupied' ? 'destructive' : 'default'}
                        className={getKennelStatus(selectedKennel).status === 'available' ? 'bg-green-100 text-green-800 border-green-300' : ''}
                      >
                        {getKennelStatus(selectedKennel).status === 'occupied' ? 'Occupied' : 'Available'}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Type:</span>
                      <Badge variant={selectedKennel.kennelType === 'large' ? 'default' : 'secondary'}>
                        {selectedKennel.kennelType}
                      </Badge>
                    </div>

                    {selectedKennel.size && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Size:</span>
                        <span className="text-sm">{selectedKennel.size}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Capacity:</span>
                      <span className="text-sm">{selectedKennel.maxCapacity} pet(s)</span>
                    </div>

                    {selectedKennel.dailyRate && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Daily Rate:</span>
                        <span className="text-sm font-medium text-green-600">${selectedKennel.dailyRate}</span>
                      </div>
                    )}

                    {selectedKennel.amenities && (selectedKennel.amenities as string[]).length > 0 && (
                      <div>
                        <span className="text-sm font-medium">Amenities:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(selectedKennel.amenities as string[]).map((amenity) => (
                            <Badge key={amenity} variant="outline" className="text-xs">
                              {amenity.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedKennel.notes && (
                      <div>
                        <span className="text-sm font-medium">Notes:</span>
                        <p className="text-sm text-muted-foreground mt-1">{selectedKennel.notes}</p>
                      </div>
                    )}
                  </div>

                  {getKennelStatus(selectedKennel).assignment && (
                    <div className="border-t pt-4">
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <User2 className="h-4 w-4" />
                        Current Guest
                      </h4>
                      {(() => {
                        const assignment = getKennelStatus(selectedKennel).assignment;
                        if (!assignment) return null;
                        
                        return (
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <div className="font-medium">{assignment.client.name}</div>
                              {assignment.client.phone && (
                                <div className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  {assignment.client.phone}
                                </div>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="text-sm font-medium">{assignment.pet.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {assignment.pet.breed} • {assignment.pet.age} years old
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="text-sm font-medium flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Stay Duration
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {format(new Date(assignment.startDate), "MMM d, yyyy")} - {format(new Date(assignment.endDate), "MMM d, yyyy")}
                              </div>
                            </div>

                            {assignment.specialRequirements && (
                              <div className="space-y-1">
                                <div className="text-sm font-medium">Special Requirements:</div>
                                <div className="text-sm text-muted-foreground">
                                  {assignment.specialRequirements}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  <Separator />

                  <div className="flex gap-2">
                    <Button onClick={() => handleEditKennel(selectedKennel)} className="flex-1">
                      <Edit3 className="h-4 w-4 mr-2" />
                      Edit Kennel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => handleDeleteKennel(selectedKennel)}
                      disabled={getKennelStatus(selectedKennel).status === 'occupied'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Home className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Select a Kennel</h3>
                  <p className="text-muted-foreground text-center">
                    Click on a kennel to view details, see current occupancy, and manage settings.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}