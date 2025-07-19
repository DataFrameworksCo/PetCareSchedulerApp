import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Plus, X, AlertCircle, Info } from "lucide-react";
import { Pet } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PetQuickAlertsProps {
  pet: Pet;
}

interface QuickAlert {
  id: string;
  text: string;
  color: string;
  priority: "low" | "medium" | "high";
  type: "medical" | "behavioral" | "grooming" | "general";
  createdAt: string;
}

const alertColors = [
  { value: "red", label: "Red", bg: "bg-red-100", text: "text-red-800", border: "border-red-200" },
  { value: "orange", label: "Orange", bg: "bg-orange-100", text: "text-orange-800", border: "border-orange-200" },
  { value: "yellow", label: "Yellow", bg: "bg-yellow-100", text: "text-yellow-800", border: "border-yellow-200" },
  { value: "blue", label: "Blue", bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200" },
  { value: "purple", label: "Purple", bg: "bg-purple-100", text: "text-purple-800", border: "border-purple-200" },
  { value: "green", label: "Green", bg: "bg-green-100", text: "text-green-800", border: "border-green-200" },
];

const alertTypes = [
  { value: "medical", label: "Medical", icon: AlertTriangle },
  { value: "behavioral", label: "Behavioral", icon: AlertCircle },
  { value: "grooming", label: "Grooming", icon: Info },
  { value: "general", label: "General", icon: Info },
];

const priorityLevels = [
  { value: "low", label: "Low", icon: "•" },
  { value: "medium", label: "Medium", icon: "•" },
  { value: "high", label: "High", icon: "•" },
];

export default function PetQuickAlerts({ pet }: PetQuickAlertsProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newAlert, setNewAlert] = useState({
    text: "",
    color: "red",
    priority: "medium" as "low" | "medium" | "high",
    type: "general" as "medical" | "behavioral" | "grooming" | "general",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Parse alerts from pet data
  const alerts: QuickAlert[] = pet.quickAlerts ? (pet.quickAlerts as QuickAlert[]) : [];

  const updatePetAlertsMutation = useMutation({
    mutationFn: async (alerts: QuickAlert[]) => {
      return await apiRequest("PATCH", `/api/pets/${pet.id}`, {
        quickAlerts: alerts
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/pets/${pet.id}`] });
      toast({
        title: "Success",
        description: "Quick alerts updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update quick alerts",
        variant: "destructive",
      });
    },
  });

  const handleAddAlert = () => {
    if (!newAlert.text.trim()) {
      toast({
        title: "Error",
        description: "Please enter alert text",
        variant: "destructive",
      });
      return;
    }

    const alert: QuickAlert = {
      id: Date.now().toString(),
      text: newAlert.text,
      color: newAlert.color,
      priority: newAlert.priority,
      type: newAlert.type,
      createdAt: new Date().toISOString(),
    };

    const updatedAlerts = [...alerts, alert];
    updatePetAlertsMutation.mutate(updatedAlerts);
    
    setNewAlert({
      text: "",
      color: "red",
      priority: "medium",
      type: "general",
    });
    setIsAddDialogOpen(false);
  };

  const handleRemoveAlert = (alertId: string) => {
    const updatedAlerts = alerts.filter(alert => alert.id !== alertId);
    updatePetAlertsMutation.mutate(updatedAlerts);
  };

  const getColorClasses = (color: string) => {
    const colorConfig = alertColors.find(c => c.value === color);
    return colorConfig || alertColors[0];
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "high":
        return <AlertTriangle className="h-3 w-3" />;
      case "medium":
        return <AlertCircle className="h-3 w-3" />;
      case "low":
        return <Info className="h-3 w-3" />;
      default:
        return <Info className="h-3 w-3" />;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5" />
          <span>Quick Alerts</span>
        </CardTitle>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Alert
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Quick Alert for {pet.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="alert-text">Alert Text</Label>
                <Input
                  id="alert-text"
                  placeholder="e.g., Aggressive when scared, Allergic to chicken"
                  value={newAlert.text}
                  onChange={(e) => setNewAlert({ ...newAlert, text: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="alert-type">Type</Label>
                  <Select
                    value={newAlert.type}
                    onValueChange={(value: any) => setNewAlert({ ...newAlert, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {alertTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="alert-priority">Priority</Label>
                  <Select
                    value={newAlert.priority}
                    onValueChange={(value: any) => setNewAlert({ ...newAlert, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {priorityLevels.map((priority) => (
                        <SelectItem key={priority.value} value={priority.value}>
                          {priority.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="alert-color">Color</Label>
                <Select
                  value={newAlert.color}
                  onValueChange={(value) => setNewAlert({ ...newAlert, color: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select color" />
                  </SelectTrigger>
                  <SelectContent>
                    {alertColors.map((color) => (
                      <SelectItem key={color.value} value={color.value}>
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${color.bg} ${color.border} border`} />
                          <span>{color.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddAlert}
                  disabled={updatePetAlertsMutation.isPending}
                >
                  {updatePetAlertsMutation.isPending ? "Adding..." : "Add Alert"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <AlertTriangle className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No alerts set for {pet.name}. Add important notes for staff!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts
              .sort((a, b) => {
                // Sort by priority (high -> medium -> low)
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                return priorityOrder[b.priority] - priorityOrder[a.priority];
              })
              .map((alert) => {
                const colorClasses = getColorClasses(alert.color);
                const typeConfig = alertTypes.find(t => t.value === alert.type);
                const TypeIcon = typeConfig?.icon || Info;
                
                return (
                  <div
                    key={alert.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${colorClasses.bg} ${colorClasses.border} group`}
                  >
                    <div className="flex items-center space-x-3 flex-1">
                      <div className={`flex items-center space-x-1 ${colorClasses.text}`}>
                        <TypeIcon className="h-4 w-4" />
                        {getPriorityIcon(alert.priority)}
                      </div>
                      <div className="flex-1">
                        <p className={`font-medium ${colorClasses.text}`}>
                          {alert.text}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {typeConfig?.label || "General"}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {alert.priority.charAt(0).toUpperCase() + alert.priority.slice(1)} Priority
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(alert.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0"
                      onClick={() => handleRemoveAlert(alert.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}