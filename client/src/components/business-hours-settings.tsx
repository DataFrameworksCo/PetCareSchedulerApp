import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, X, Plus } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" }
];

const CLOSURE_TYPES = [
  { value: "vacation", label: "Vacation", color: "bg-blue-100 text-blue-800" },
  { value: "holiday", label: "Holiday", color: "bg-green-100 text-green-800" },
  { value: "maintenance", label: "Maintenance", color: "bg-orange-100 text-orange-800" },
  { value: "emergency", label: "Emergency", color: "bg-red-100 text-red-800" }
];

export default function BusinessHoursSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newClosureDate, setNewClosureDate] = useState("");
  const [newClosureReason, setNewClosureReason] = useState("");
  const [newClosureType, setNewClosureType] = useState("vacation");
  const [isClosureDialogOpen, setIsClosureDialogOpen] = useState(false);

  // Fetch business hours
  const { data: businessHours = [] } = useQuery({
    queryKey: ["/api/business-hours"],
  });

  // Fetch closure dates
  const { data: closureDates = [] } = useQuery({
    queryKey: ["/api/closure-dates"],
  });

  // Update business hours mutation
  const updateHoursMutation = useMutation({
    mutationFn: ({ dayOfWeek, hours }: { dayOfWeek: number; hours: any }) =>
      apiRequest("PUT", `/api/business-hours/${dayOfWeek}`, hours),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-hours"] });
      toast({
        title: "Success",
        description: "Business hours updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update business hours",
        variant: "destructive",
      });
    },
  });

  // Create closure date mutation
  const createClosureMutation = useMutation({
    mutationFn: (closure: any) => apiRequest("POST", "/api/closure-dates", closure),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/closure-dates"] });
      setIsClosureDialogOpen(false);
      setNewClosureDate("");
      setNewClosureReason("");
      setNewClosureType("vacation");
      toast({
        title: "Success",
        description: "Closure date added successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add closure date",
        variant: "destructive",
      });
    },
  });

  // Delete closure date mutation
  const deleteClosureMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/closure-dates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/closure-dates"] });
      toast({
        title: "Success",
        description: "Closure date removed successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove closure date",
        variant: "destructive",
      });
    },
  });

  const updateBusinessHours = (dayOfWeek: number, field: string, value: any) => {
    const currentHours = businessHours.find((h: any) => h.dayOfWeek === dayOfWeek) || {
      dayOfWeek,
      isOpen: true,
      openTime: "09:00",
      closeTime: "17:00"
    };

    updateHoursMutation.mutate({
      dayOfWeek,
      hours: { ...currentHours, [field]: value }
    });
  };

  const addClosureDate = () => {
    if (!newClosureDate || !newClosureReason) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    createClosureMutation.mutate({
      date: newClosureDate,
      reason: newClosureReason,
      type: newClosureType
    });
  };

  const getClosureTypeStyle = (type: string) => {
    return CLOSURE_TYPES.find(t => t.value === type)?.color || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      {/* Business Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Business Hours
          </CardTitle>
          <CardDescription>
            Set your regular business hours for each day of the week
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="space-y-4">
            {DAYS_OF_WEEK.map((day) => {
              const hours = businessHours.find((h: any) => h.dayOfWeek === day.value);
              const isOpen = hours?.isOpen ?? true;
              const openTime = hours?.openTime ?? "09:00";
              const closeTime = hours?.closeTime ?? "17:00";

              return (
                <div key={day.value} className="border-b last:border-b-0 pb-4 last:pb-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Label className="font-medium text-sm sm:text-base">{day.label}</Label>
                      <Switch
                        checked={isOpen}
                        onCheckedChange={(checked) => updateBusinessHours(day.value, "isOpen", checked)}
                      />
                    </div>
                    
                    {isOpen && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <Input
                          type="time"
                          value={openTime}
                          onChange={(e) => updateBusinessHours(day.value, "openTime", e.target.value)}
                          className="w-24 sm:w-32 text-sm"
                        />
                        <span className="text-muted-foreground text-sm">to</span>
                        <Input
                          type="time"
                          value={closeTime}
                          onChange={(e) => updateBusinessHours(day.value, "closeTime", e.target.value)}
                          className="w-24 sm:w-32 text-sm"
                        />
                      </div>
                    )}
                    
                    {!isOpen && (
                      <Badge variant="secondary" className="w-fit">Closed</Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Closure Dates */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Closure Dates
              </CardTitle>
              <CardDescription>
                Mark specific dates when your business will be closed
              </CardDescription>
            </div>
            <Dialog open={isClosureDialogOpen} onOpenChange={setIsClosureDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Closure
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Closure Date</DialogTitle>
                  <DialogDescription>
                    Schedule a day when your business will be closed
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="closure-date">Date</Label>
                    <Input
                      id="closure-date"
                      type="date"
                      value={newClosureDate}
                      onChange={(e) => setNewClosureDate(e.target.value)}
                      min={format(new Date(), "yyyy-MM-dd")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="closure-reason">Reason</Label>
                    <Input
                      id="closure-reason"
                      placeholder="e.g., Christmas Day, Staff training"
                      value={newClosureReason}
                      onChange={(e) => setNewClosureReason(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="closure-type">Type</Label>
                    <Select value={newClosureType} onValueChange={setNewClosureType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CLOSURE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsClosureDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={addClosureDate} disabled={createClosureMutation.isPending}>
                    Add Closure
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {closureDates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No closure dates scheduled</p>
              <p className="text-sm">Add closure dates to prevent appointments on specific days</p>
            </div>
          ) : (
            <div className="space-y-2">
              {closureDates.map((closure: any) => (
                <div key={closure.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Badge className={getClosureTypeStyle(closure.type)}>
                      {CLOSURE_TYPES.find(t => t.value === closure.type)?.label}
                    </Badge>
                    <div>
                      <p className="font-medium">{format(new Date(closure.date + 'T00:00:00'), "EEEE, MMMM d, yyyy")}</p>
                      <p className="text-sm text-muted-foreground">{closure.reason}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteClosureMutation.mutate(closure.id)}
                    disabled={deleteClosureMutation.isPending}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}