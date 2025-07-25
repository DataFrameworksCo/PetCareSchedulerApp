import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Home, User2, Phone, Clock, Pill, Utensils, Activity } from "lucide-react";
import { format } from "date-fns";
import { Kennel, KennelAssignment, Pet, Client } from "@shared/schema";

interface KennelViewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date | null;
}

export default function KennelViewModal({ 
  open, 
  onOpenChange, 
  selectedDate 
}: KennelViewModalProps) {
  const [selectedKennel, setSelectedKennel] = useState<Kennel | null>(null);

  const { data: kennels = [] } = useQuery<Kennel[]>({
    queryKey: ["/api/kennels"],
  });

  const { data: assignments = [] } = useQuery<(KennelAssignment & { 
    pet: Pet; 
    client: Client; 
  })[]>({
    queryKey: ["/api/kennel-assignments", selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""],
    enabled: !!selectedDate,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Home className="h-5 w-5" />
            Kennel Overview
            {selectedDate && (
              <span className="text-muted-foreground font-normal">
                - {format(selectedDate, "EEEE, MMMM d, yyyy")}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kennel List */}
          <div className="lg:col-span-2">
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
                          <div className="text-sm font-medium">
                            ${kennel.dailyRate}/day
                          </div>
                        )}
                        
                        {assignment && (
                          <div className="pt-2 border-t">
                            <div className="flex items-center gap-2 text-sm">
                              <User2 className="h-4 w-4" />
                              <span className="font-medium">{assignment.client.name}</span>
                            </div>
                            <div className="text-sm text-muted-foreground ml-6">
                              Pet: {assignment.pet.name} ({assignment.pet.breed})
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
                <Home className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No kennels configured</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Set up your kennels to start managing boarding assignments
                </p>
                <Button onClick={() => onOpenChange(false)}>
                  Close
                </Button>
              </div>
            )}
          </div>

          {/* Kennel Details Panel */}
          <div className="lg:col-span-1">
            {selectedKennel ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Home className="h-5 w-5" />
                    {selectedKennel.kennelNumber}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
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
                        <span className="text-sm font-medium">${selectedKennel.dailyRate}</span>
                      </div>
                    )}
                  </div>

                  {selectedKennel.amenities && Array.isArray(selectedKennel.amenities) && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">Amenities:</h4>
                      <div className="flex flex-wrap gap-1">
                        {(selectedKennel.amenities as string[]).map((amenity: string, index: number) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {String(amenity).replace(/_/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {getKennelStatus(selectedKennel).assignment && (
                    <div className="border-t pt-4">
                      <h4 className="text-sm font-medium mb-3">Current Guest</h4>
                      {(() => {
                        const assignment = getKennelStatus(selectedKennel).assignment;
                        if (!assignment) return null;
                        
                        return (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <User2 className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <div className="font-medium">{assignment.client.name}</div>
                                {assignment.client.phone && (
                                  <div className="text-sm text-muted-foreground flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {assignment.client.phone}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="bg-gray-50 p-3 rounded-lg">
                              <div className="font-medium text-sm mb-1">
                                {assignment.pet.name}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {assignment.pet.breed} • {assignment.pet.gender}
                              </div>
                              {assignment.pet.age && (
                                <div className="text-sm text-muted-foreground">
                                  {assignment.pet.age} years old
                                </div>
                              )}
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span>
                                  {format(new Date(assignment.startDate), "MMM d")} - {format(new Date(assignment.endDate), "MMM d")}
                                </span>
                              </div>

                              {assignment.specialRequirements && (
                                <div className="text-sm">
                                  <div className="font-medium mb-1">Special Requirements:</div>
                                  <div className="text-muted-foreground bg-yellow-50 p-2 rounded text-xs">
                                    {assignment.specialRequirements}
                                  </div>
                                </div>
                              )}

                              {assignment.feedingSchedule && Array.isArray(assignment.feedingSchedule) && (
                                <div className="text-sm">
                                  <div className="flex items-center gap-1 font-medium mb-1">
                                    <Utensils className="h-3 w-3" />
                                    Feeding Schedule:
                                  </div>
                                  <div className="space-y-1">
                                    {(assignment.feedingSchedule as any[]).map((feed: any, index: number) => (
                                      <div key={index} className="text-xs text-muted-foreground bg-blue-50 p-2 rounded">
                                        {String(feed.time)}: {String(feed.amount)} {feed.notes && `(${String(feed.notes)})`}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {assignment.medicationSchedule && Array.isArray(assignment.medicationSchedule) && (
                                <div className="text-sm">
                                  <div className="flex items-center gap-1 font-medium mb-1">
                                    <Pill className="h-3 w-3" />
                                    Medication Schedule:
                                  </div>
                                  <div className="space-y-1">
                                    {(assignment.medicationSchedule as any[]).map((med: any, index: number) => (
                                      <div key={index} className="text-xs text-muted-foreground bg-red-50 p-2 rounded">
                                        {String(med.time)}: {String(med.medication)} ({String(med.dosage)})
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {assignment.exerciseSchedule && Array.isArray(assignment.exerciseSchedule) && (
                                <div className="text-sm">
                                  <div className="flex items-center gap-1 font-medium mb-1">
                                    <Activity className="h-3 w-3" />
                                    Exercise Schedule:
                                  </div>
                                  <div className="space-y-1">
                                    {(assignment.exerciseSchedule as any[]).map((exercise: any, index: number) => (
                                      <div key={index} className="text-xs text-muted-foreground bg-green-50 p-2 rounded">
                                        {String(exercise.time)}: {String(exercise.type)} ({String(exercise.duration)} min)
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {selectedKennel.notes && (
                    <div className="border-t pt-4">
                      <h4 className="text-sm font-medium mb-2">Kennel Notes:</h4>
                      <div className="text-sm text-muted-foreground bg-gray-50 p-2 rounded">
                        {selectedKennel.notes}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Home className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Select a kennel to view details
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