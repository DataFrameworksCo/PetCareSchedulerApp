import { useState } from "react";
import { Pet } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Plus, X, AlertCircle, Info } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PetAlert {
  id: string;
  type: "medical" | "behavioral" | "care" | "emergency";
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  createdAt: string;
}

interface PetQuickAlertsProps {
  pet: Pet;
}

const ALERT_TYPES = [
  { value: "medical", label: "Medical", icon: AlertTriangle },
  { value: "behavioral", label: "Behavioral", icon: AlertCircle },
  { value: "care", label: "Care", icon: Info },
  { value: "emergency", label: "Emergency", icon: AlertTriangle }
];

const PRIORITY_COLORS = {
  low: "bg-blue-100 text-blue-800 border-blue-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200", 
  high: "bg-red-100 text-red-800 border-red-200"
};

export default function PetQuickAlerts({ pet }: PetQuickAlertsProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newAlert, setNewAlert] = useState({
    type: "care" as PetAlert["type"],
    title: "",
    description: "",
    priority: "medium" as PetAlert["priority"]
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const alerts: PetAlert[] = pet.quickAlerts ? JSON.parse(pet.quickAlerts) : [];

  const updatePetAlertsMutation = useMutation({
    mutationFn: async (alerts: PetAlert[]) => {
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
    if (!newAlert.title.trim()) {
      toast({
        title: "Error",
        description: "Please enter an alert title",
        variant: "destructive",
      });
      return;
    }

    const alert: PetAlert = {
      id: Date.now().toString(),
      ...newAlert,
      createdAt: new Date().toISOString(),
    };

    const updatedAlerts = [...alerts, alert];
    updatePetAlertsMutation.mutate(updatedAlerts);
    
    setNewAlert({
      type: "care",
      title: "",
      description: "",
      priority: "medium"
    });
    setIsAddDialogOpen(false);
  };

  const handleRemoveAlert = (alertId: string) => {
    const updatedAlerts = alerts.filter(alert => alert.id !== alertId);
    updatePetAlertsMutation.mutate(updatedAlerts);
  };

  const getAlertIcon = (type: string) => {
    const alertType = ALERT_TYPES.find(t => t.value === type);
    return alertType ? alertType.icon : Info;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 text-slate-600" />
          <span className="font-medium text-slate-700 text-sm">Quick Alerts</span>
          {alerts.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {alerts.length}
            </Badge>
          )}
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">
              <Plus className="h-3 w-3 mr-1" />
              Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Alert for {pet.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="alert-type">Type</Label>
                <Select value={newAlert.type} onValueChange={(value: PetAlert["type"]) => setNewAlert(prev => ({ ...prev, type: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALERT_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="alert-title">Title</Label>
                <Input
                  id="alert-title"
                  placeholder="Brief alert title"
                  value={newAlert.title}
                  onChange={(e) => setNewAlert(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="alert-description">Description</Label>
                <Textarea
                  id="alert-description"
                  placeholder="Detailed description of the alert"
                  value={newAlert.description}
                  onChange={(e) => setNewAlert(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="alert-priority">Priority</Label>
                <Select value={newAlert.priority} onValueChange={(value: PetAlert["priority"]) => setNewAlert(prev => ({ ...prev, priority: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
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
      </div>
      
      {alerts.length === 0 ? (
        <div className="text-center py-4 text-muted-foreground bg-slate-50 rounded-lg border border-dashed">
          <AlertTriangle className="h-6 w-6 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No alerts set</p>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.slice(0, 3).map((alert) => {
            const IconComponent = getAlertIcon(alert.type);
            return (
              <div key={alert.id} className={`flex items-start space-x-2 p-2 rounded-md border text-xs ${PRIORITY_COLORS[alert.priority]}`}>
                <IconComponent className="h-3 w-3 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{alert.title}</div>
                  {alert.description && (
                    <div className="text-xs opacity-80 truncate">{alert.description}</div>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-4 w-4 p-0 opacity-70 hover:opacity-100"
                  onClick={() => handleRemoveAlert(alert.id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            );
          })}
          {alerts.length > 3 && (
            <div className="text-xs text-slate-600 text-center py-1">
              +{alerts.length - 3} more alerts
            </div>
          )}
        </div>
      )}
    </div>
  );
}