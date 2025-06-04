import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, GripVertical, Calendar, UserPlus, MapPin, Home } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { UserQuickAction, InsertUserQuickAction } from "@shared/schema";

interface QuickActionsEditorProps {
  userId: number;
}

const iconOptions = [
  { value: "UserPlus", label: "User Plus", icon: UserPlus },
  { value: "Calendar", label: "Calendar", icon: Calendar },
  { value: "MapPin", label: "Map Pin", icon: MapPin },
  { value: "Home", label: "Home", icon: Home },
];

const actionOptions = [
  { value: "add_client", label: "Add Client" },
  { value: "schedule_appointment", label: "Schedule Appointment" },
  { value: "boarding_checkout", label: "Boarding Checkout" },
  { value: "custom", label: "Custom Action" },
];

const colorOptions = [
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Green" },
  { value: "#f59e0b", label: "Yellow" },
  { value: "#ef4444", label: "Red" },
  { value: "#8b5cf6", label: "Purple" },
  { value: "#06b6d4", label: "Cyan" },
];

export function QuickActionsEditor({ userId }: QuickActionsEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<UserQuickAction | null>(null);
  const [formData, setFormData] = useState<Partial<InsertUserQuickAction>>({
    name: "",
    icon: "UserPlus",
    color: "#3b82f6",
    action: "add_client",
    enabled: true,
    order: 0,
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: quickActions = [], isLoading } = useQuery<UserQuickAction[]>({
    queryKey: [`/api/user/${userId}/quick-actions`],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Omit<InsertUserQuickAction, 'userId'>) => {
      return apiRequest("POST", `/api/user/${userId}/quick-actions`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/quick-actions`] });
      setIsOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Quick action created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create quick action",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertUserQuickAction> }) => {
      return apiRequest("PUT", `/api/quick-actions/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/quick-actions`] });
      setIsOpen(false);
      resetForm();
      setEditingAction(null);
      toast({
        title: "Success",
        description: "Quick action updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update quick action",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/quick-actions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/user/${userId}/quick-actions`] });
      toast({
        title: "Success",
        description: "Quick action deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete quick action",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      icon: "UserPlus",
      color: "#3b82f6",
      action: "add_client",
      enabled: true,
      order: quickActions.length,
    });
  };

  const handleEdit = (action: UserQuickAction) => {
    setEditingAction(action);
    setFormData({
      name: action.name,
      icon: action.icon,
      color: action.color,
      action: action.action,
      enabled: action.enabled,
      order: action.order,
    });
    setIsOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAction) {
      updateMutation.mutate({ id: editingAction.id, data: formData });
    } else {
      createMutation.mutate(formData as Omit<InsertUserQuickAction, 'userId'>);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this quick action?")) {
      deleteMutation.mutate(id);
    }
  };

  const getIconComponent = (iconName: string) => {
    const iconOption = iconOptions.find(opt => opt.value === iconName);
    return iconOption ? iconOption.icon : UserPlus;
  };

  if (isLoading) {
    return <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Quick Actions</h3>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Action
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingAction ? "Edit Quick Action" : "Add Quick Action"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="icon">Icon</Label>
                <Select value={formData.icon} onValueChange={(value) => setFormData({ ...formData, icon: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {iconOptions.map((option) => {
                      const Icon = option.icon;
                      return (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {option.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="color">Color</Label>
                <Select value={formData.color} onValueChange={(value) => setFormData({ ...formData, color: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {colorOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-4 h-4 rounded-full border"
                            style={{ backgroundColor: option.value }}
                          />
                          {option.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="action">Action Type</Label>
                <Select value={formData.action} onValueChange={(value) => setFormData({ ...formData, action: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {actionOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingAction ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {quickActions.map((action: UserQuickAction) => {
          const Icon = getIconComponent(action.icon);
          return (
            <div
              key={action.id}
              className="flex items-center justify-between p-3 border rounded-lg bg-card"
            >
              <div className="flex items-center gap-3">
                <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                <div
                  className="p-2 rounded-md"
                  style={{ backgroundColor: action.color + "20", color: action.color }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-medium">{action.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {actionOptions.find(opt => opt.value === action.action)?.label}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(action)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(action.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
        {quickActions.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No quick actions configured. Click "Add Action" to get started.
          </div>
        )}
      </div>
    </div>
  );
}