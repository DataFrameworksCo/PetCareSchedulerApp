import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Bell, Clock, DollarSign, User, Building, Users, LogOut, Moon, Sun, Tag, Plus, Edit, Trash2, MapPin, Settings as SettingsIcon, Shield, QrCode, Mail, Smartphone, Key, AlertTriangle, Eye, EyeOff, Check, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import BusinessHoursSettings from "@/components/business-hours-settings";
import { QuickActionsEditor } from "@/components/quick-actions-editor";
import { TwoFactorSettings } from "@/components/two-factor-settings";
import { TwoFactorSetup } from "@/components/two-factor-setup";
import LocationWizard from "@/components/location-wizard";
import BusinessSetupWizard from "@/components/business-setup-wizard";
import type { Tag as TagType, Location } from "@shared/schema";

// Business Information Card Component
function BusinessInfoCard() {
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const [businessInfo, setBusinessInfo] = useState({
    name: "",
    phone: "",
    address: "",
    email: "",
    website: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load current organization data
  useEffect(() => {
    console.log("Organization data:", organization);
    if (organization) {
      setBusinessInfo({
        name: organization.name || "",
        phone: organization.phone || "",
        address: organization.address || "",
        email: organization.email || "",
        website: organization.website || ""
      });
    }
  }, [organization]);

  const handleInputChange = (field: keyof typeof businessInfo, value: string) => {
    setBusinessInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      console.log("Saving business info:", businessInfo);
      const response = await apiRequest("PUT", "/api/organization/business-info", businessInfo);
      console.log("Save response:", response);
      toast({
        title: "Success",
        description: "Business information updated successfully",
      });
      // Refresh auth data to show updated info
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    } catch (error: any) {
      console.error("Save error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update business information",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Building className="h-5 w-5 mr-2" />
          Business Information
        </CardTitle>
        <CardDescription>
          Configure your business details
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="business-name">Business Name</Label>
            <Input 
              id="business-name" 
              value={businessInfo.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              placeholder="Enter business name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="business-phone">Phone Number</Label>
            <Input 
              id="business-phone" 
              value={businessInfo.phone}
              onChange={(e) => handleInputChange("phone", e.target.value)}
              placeholder="(555) 123-4567"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="business-address">Address</Label>
          <Input 
            id="business-address" 
            value={businessInfo.address}
            onChange={(e) => handleInputChange("address", e.target.value)}
            placeholder="123 Pet Street, Grooming City, PC 12345"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="business-email">Email</Label>
          <Input 
            id="business-email" 
            type="email" 
            value={businessInfo.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            placeholder="info@yourbusiness.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="business-website">Website</Label>
          <Input 
            id="business-website" 
            value={businessInfo.website}
            onChange={(e) => handleInputChange("website", e.target.value)}
            placeholder="https://yourbusiness.com"
          />
        </div>
        <div className="pt-4">
          <Button 
            onClick={handleSave}
            disabled={isSaving}
            className="w-full md:w-auto"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Sidebar Settings Card Component
function SidebarSettingsCard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: sidebarSettings, isLoading } = useQuery<{
    dashboard: boolean;
    calendar: boolean;
    clients: boolean;
    appointments: boolean;
    reports: boolean;
    recurringSchedules: boolean;
    timeClock: boolean;
    sparky: boolean;
  }>({
    queryKey: ["/api/organization/sidebar-settings"],
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: Record<string, boolean>) => {
      const response = await apiRequest("PUT", "/api/organization/sidebar-settings", settings);
      if (!response.ok) {
        throw new Error("Failed to save sidebar settings");
      }
      return response.json();
    },
    onSuccess: async (data) => {
      queryClient.setQueryData(["/api/organization/sidebar-settings"], data);
      await queryClient.invalidateQueries({ queryKey: ["/api/organization/sidebar-settings"], refetchType: 'active' });
      toast({
        title: "Settings saved",
        description: "Sidebar visibility updated successfully",
      });
    },
    onError: (error) => {
      queryClient.invalidateQueries({ queryKey: ["/api/organization/sidebar-settings"], refetchType: 'active' });
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save sidebar settings",
        variant: "destructive",
      });
    },
  });

  const defaultSettings = {
    dashboard: true,
    calendar: true,
    clients: true,
    appointments: true,
    reports: true,
    recurringSchedules: true,
    timeClock: true,
    sparky: true
  };

  const settings = sidebarSettings || defaultSettings;

  const handleToggle = (key: string, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    updateSettingsMutation.mutate(newSettings);
  };

  const menuItems = [
    { key: "dashboard", label: "Dashboard", description: "Main overview and stats" },
    { key: "calendar", label: "Calendar", description: "Appointment calendar view" },
    { key: "clients", label: "Clients", description: "Client management" },
    { key: "appointments", label: "Appointments", description: "Appointment list view" },
    { key: "reports", label: "Reports", description: "Business reports" },
    { key: "recurringSchedules", label: "Recurring Schedules", description: "Recurring appointment templates" },
    { key: "timeClock", label: "Time Clock", description: "Staff time tracking" },
    { key: "sparky", label: "Sparky AI", description: "AI assistant (experimental)" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <SettingsIcon className="h-5 w-5 mr-2" />
          Sidebar Menu
        </CardTitle>
        <CardDescription>
          Choose which menu items appear in the sidebar navigation
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {menuItems.map((item) => (
              <div key={item.key} className="flex items-center justify-between py-2 border-b last:border-b-0">
                <div className="space-y-0.5">
                  <Label className="font-medium">{item.label}</Label>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                <Switch
                  checked={settings[item.key as keyof typeof settings] !== false}
                  onCheckedChange={(checked) => handleToggle(item.key, checked)}
                  disabled={updateSettingsMutation.isPending}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Password Change Form Component
function PasswordChangeForm() {
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validatePassword = (password: string) => {
    if (password.length < 12) return false;
    if (!/[A-Z]/.test(password)) return false;
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return false;
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }

    if (!validatePassword(newPassword)) {
      toast({
        title: "Error",
        description: "Password must be at least 12 characters long, contain uppercase letters, and special characters",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest("POST", "/api/auth/change-password", {
        currentPassword,
        newPassword,
      });
      
      toast({
        title: "Success",
        description: "Password changed successfully",
      });
      
      // Reset form
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="current-password">Current Password</Label>
        <div className="relative">
          <Input
            id="current-password"
            type={showCurrentPassword ? "text" : "password"}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter your current password"
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
          >
            {showCurrentPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="new-password">New Password</Label>
        <div className="relative">
          <Input
            id="new-password"
            type={showNewPassword ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter your new password"
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
            onClick={() => setShowNewPassword(!showNewPassword)}
          >
            {showNewPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
        <div className="space-y-1">
          <div className="flex items-center text-sm">
            {newPassword.length >= 12 ? (
              <Check className="h-4 w-4 text-green-600 mr-1" />
            ) : (
              <X className="h-4 w-4 text-red-600 mr-1" />
            )}
            <span className={newPassword.length >= 12 ? "text-green-600" : "text-red-600"}>
              At least 12 characters
            </span>
          </div>
          <div className="flex items-center text-sm">
            {/[A-Z]/.test(newPassword) ? (
              <Check className="h-4 w-4 text-green-600 mr-1" />
            ) : (
              <X className="h-4 w-4 text-red-600 mr-1" />
            )}
            <span className={/[A-Z]/.test(newPassword) ? "text-green-600" : "text-red-600"}>
              Contains uppercase letter
            </span>
          </div>
          <div className="flex items-center text-sm">
            {/[!@#$%^&*(),.?":{}|<>]/.test(newPassword) ? (
              <Check className="h-4 w-4 text-green-600 mr-1" />
            ) : (
              <X className="h-4 w-4 text-red-600 mr-1" />
            )}
            <span className={/[!@#$%^&*(),.?":{}|<>]/.test(newPassword) ? "text-green-600" : "text-red-600"}>
              Contains special character
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm New Password</Label>
        <div className="relative">
          <Input
            id="confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm your new password"
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
        {confirmPassword && (
          <div className="flex items-center text-sm">
            {newPassword === confirmPassword ? (
              <Check className="h-4 w-4 text-green-600 mr-1" />
            ) : (
              <X className="h-4 w-4 text-red-600 mr-1" />
            )}
            <span className={newPassword === confirmPassword ? "text-green-600" : "text-red-600"}>
              Passwords match
            </span>
          </div>
        )}
      </div>

      <Button 
        type="submit" 
        disabled={isSubmitting || !validatePassword(newPassword) || newPassword !== confirmPassword}
        className="w-full"
      >
        {isSubmitting ? "Changing Password..." : "Change Password"}
      </Button>
    </form>
  );
}

export default function Settings() {
  const { user, permissions, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#6B7280");
  const [newTagDescription, setNewTagDescription] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  
  // Location management state
  const [locationWizardOpen, setLocationWizardOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [businessSetupWizardOpen, setBusinessSetupWizardOpen] = useState(false);
  const [show2FASetup, setShow2FASetup] = useState(false);

  const { data: tags = [], isLoading: tagsLoading } = useQuery<TagType[]>({
    queryKey: ["/api/tags"],
  });

  const { data: locations = [], isLoading: locationsLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const createTagMutation = useMutation({
    mutationFn: (tagData: { name: string; color: string; description?: string }) => 
      apiRequest("POST", "/api/tags", tagData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      setNewTagName("");
      setNewTagColor("#6B7280");
      setNewTagDescription("");
      toast({ title: "Success", description: "Tag created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create tag", variant: "destructive" });
    },
  });

  const deleteTagMutation = useMutation({
    mutationFn: (tagId: number) => apiRequest("DELETE", `/api/tags/${tagId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/client-tags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pet-tags"] });
      toast({ title: "Success", description: "Tag deleted successfully" });
    },
    onError: (error) => {
      console.error("Error deleting tag:", error);
      toast({ title: "Error", description: "Failed to delete tag", variant: "destructive" });
    },
  });

  const openLocationWizard = (location?: Location) => {
    setEditingLocation(location || null);
    setLocationWizardOpen(true);
  };

  const closeLocationWizard = () => {
    setLocationWizardOpen(false);
    setEditingLocation(null);
  };

  const deleteLocationMutation = useMutation({
    mutationFn: (locationId: number) => apiRequest("DELETE", `/api/locations/${locationId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Success", description: "Location deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete location", variant: "destructive" });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", "/api/auth/delete-account"),
    onSuccess: () => {
      toast({ 
        title: "Account deleted", 
        description: "Your account and all data have been permanently deleted." 
      });
      // Clear all queries and logout after successful deletion
      queryClient.clear();
      logout();
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to delete account. Please try again.", 
        variant: "destructive" 
      });
    },
  });

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setIsDarkMode(isDark);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    
    toast({
      title: "Theme Updated",
      description: `Switched to ${newMode ? 'dark' : 'light'} mode`,
    });
  };

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      logout();
    }
  };

  const handleCreateTag = () => {
    if (!newTagName.trim()) {
      toast({ title: "Error", description: "Tag name is required", variant: "destructive" });
      return;
    }
    createTagMutation.mutate({
      name: newTagName.trim(),
      color: newTagColor,
      description: newTagDescription.trim() || undefined,
    });
  };

  const handleDeleteTag = (tagId: number) => {
    if (confirm("Are you sure you want to delete this tag?")) {
      deleteTagMutation.mutate(tagId);
    }
  };

  const handleLocationWizardComplete = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
    closeLocationWizard();
  };

  const handleDeleteLocation = (locationId: number) => {
    if (locations.length <= 1) {
      toast({ 
        title: "Cannot Delete", 
        description: "At least one location must remain", 
        variant: "destructive" 
      });
      return;
    }
    
    if (confirm("Are you sure you want to delete this location? This action cannot be undone.")) {
      deleteLocationMutation.mutate(locationId);
    }
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmText !== "DELETE") {
      toast({ 
        title: "Error", 
        description: "You must type 'DELETE' to confirm account deletion", 
        variant: "destructive" 
      });
      return;
    }
    
    deleteAccountMutation.mutate();
    setIsDeleteDialogOpen(false);
    setDeleteConfirmText("");
  };

  const handleCreateInitialTags = () => {
    const initialTags = [
      { name: "Grooming", color: "#FFFF00", description: "Grooming services appointment" },
      { name: "Boarding", color: "#00FF00", description: "Boarding services appointment" },
      { name: "VIP Client", color: "#FFD700", description: "Premium client requiring special attention" },
      { name: "Aggressive", color: "#FF4444", description: "Requires careful handling" },
      { name: "Anxious", color: "#FFA500", description: "Nervous pet, needs calming approach" },
      { name: "Senior Pet", color: "#8B4513", description: "Older pet requiring gentle care" },
      { name: "Medical Condition", color: "#FF69B4", description: "Has ongoing medical issues" },
      { name: "Regular Client", color: "#32CD32", description: "Loyal returning customer" },
    ];

    initialTags.forEach(tag => {
      createTagMutation.mutate(tag);
    });
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your application preferences and account settings
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="tags">Tags</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          {permissions?.users?.view && (
            <TabsTrigger value="users">Users</TabsTrigger>
          )}
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                User Preferences
              </CardTitle>
              <CardDescription>
                Customize your application experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center">
                    {isDarkMode ? <Moon className="h-4 w-4 mr-2" /> : <Sun className="h-4 w-4 mr-2" />}
                    Dark Mode
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Switch between light and dark themes
                  </p>
                </div>
                <Switch checked={isDarkMode} onCheckedChange={toggleDarkMode} />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Input id="timezone" defaultValue="Eastern Time (UTC-5)" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <SettingsIcon className="h-5 w-5 mr-2" />
                Quick Actions
              </CardTitle>
              <CardDescription>
                Customize your dashboard quick actions for faster workflows
              </CardDescription>
            </CardHeader>
            <CardContent>
              {user && <QuickActionsEditor userId={user.id} />}
            </CardContent>
          </Card>

          <SidebarSettingsCard />
        </TabsContent>

        <TabsContent value="tags" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Tag className="h-5 w-5 mr-2" />
                Tag Management
              </CardTitle>
              <CardDescription>
                Create and manage tags for clients, pets, and appointments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Create New Tag */}
              <div className="space-y-4 border rounded-lg p-4">
                <h4 className="font-medium">Create New Tag</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tag-name">Tag Name</Label>
                    <Input
                      id="tag-name"
                      placeholder="e.g., VIP Client"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tag-color">Color</Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="tag-color"
                        type="color"
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        className="w-16 h-10"
                      />
                      <Input
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        placeholder="#6B7280"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tag-description">Description (Optional)</Label>
                    <Input
                      id="tag-description"
                      placeholder="Brief description"
                      value={newTagDescription}
                      onChange={(e) => setNewTagDescription(e.target.value)}
                    />
                  </div>
                </div>
                <Button 
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim() || createTagMutation.isPending}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Tag
                </Button>
              </div>

              {/* Existing Tags */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Existing Tags ({tags.length})</h4>
                  {tags.length === 0 && (
                    <Button onClick={handleCreateInitialTags} variant="outline">
                      Create Sample Tags
                    </Button>
                  )}
                </div>
                
                {tagsLoading ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-sm text-muted-foreground mt-2">Loading tags...</p>
                  </div>
                ) : tags.length === 0 ? (
                  <div className="text-center py-8 border rounded-lg">
                    <Tag className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground mb-4">No tags created yet</p>
                    <Button onClick={handleCreateInitialTags} variant="outline">
                      Create Sample Tags
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {tags.map((tag) => (
                      <Card key={tag.id} className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <Badge
                            style={{ 
                              backgroundColor: tag.color,
                              color: 'white',
                              borderColor: tag.color
                            }}
                          >
                            {tag.name}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTag(tag.id)}
                            className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                          >
                            <Trash2 size={12} />
                          </Button>
                        </div>
                        {tag.description && (
                          <p className="text-xs text-muted-foreground">{tag.description}</p>
                        )}
                        <div className="mt-2 flex items-center space-x-2">
                          <div 
                            className="w-4 h-4 rounded-full border" 
                            style={{ backgroundColor: tag.color }}
                          />
                          <span className="text-xs font-mono">{tag.color}</span>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="business" className="space-y-6">
          <BusinessHoursSettings />
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="h-5 w-5 mr-2" />
                Business Locations
              </CardTitle>
              <CardDescription>
                Manage multiple business locations for appointments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Business Setup and Location Management */}
              <div className="space-y-4 border rounded-lg p-4 bg-gradient-to-r from-blue-50 to-purple-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-gray-900">Business Configuration</h4>
                    <p className="text-sm text-gray-600 mt-1">Set up your business details and manage locations</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button 
                      onClick={() => setBusinessSetupWizardOpen(true)}
                      variant="outline"
                      className="flex items-center space-x-2"
                    >
                      <SettingsIcon size={16} />
                      <span>Run Setup Wizard</span>
                    </Button>
                    <Button 
                      onClick={() => openLocationWizard()}
                      className="flex items-center space-x-2"
                    >
                      <Plus size={16} />
                      <span>Add Location</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Existing Locations */}
              <div className="space-y-4">
                <h4 className="font-medium">Current Locations ({locations.length})</h4>
                {locationsLoading ? (
                  <div className="space-y-2">
                    <div className="h-16 bg-slate-100 rounded animate-pulse" />
                    <div className="h-16 bg-slate-100 rounded animate-pulse" />
                  </div>
                ) : locations.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No locations found. Add your first location above.</p>
                ) : (
                  <div className="space-y-3">
                    {locations.map((location) => (
                      <div key={location.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <h5 className="font-medium">{location.name}</h5>
                            <p className="text-sm text-slate-600">{location.address}</p>
                            {location.phone && (
                              <p className="text-sm text-slate-500">Phone: {location.phone}</p>
                            )}
                            {location.email && (
                              <p className="text-sm text-slate-500">Email: {location.email}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openLocationWizard(location)}
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <Edit size={14} />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteLocation(location.id)}
                              disabled={locations.length <= 1 || deleteLocationMutation.isPending}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                        {locations.length <= 1 && (
                          <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                            This is your only location and cannot be deleted.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <BusinessInfoCard />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Scheduling Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="open-time">Opening Time</Label>
                  <Input id="open-time" type="time" defaultValue="08:00" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="close-time">Closing Time</Label>
                  <Input id="close-time" type="time" defaultValue="18:00" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="slot-duration">Default Appointment Duration</Label>
                <Input id="slot-duration" defaultValue="1 hour" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Weekend Scheduling</Label>
                  <p className="text-sm text-muted-foreground">Allow appointments on weekends</p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Default Pricing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="grooming-price">Grooming (per session)</Label>
                  <Input id="grooming-price" defaultValue="$75" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="boarding-price">Boarding (per day)</Label>
                  <Input id="boarding-price" defaultValue="$45" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                Notifications
              </CardTitle>
              <CardDescription>
                Configure how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Reminders</Label>
                  <p className="text-sm text-muted-foreground">Send appointment reminders to clients</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>SMS Notifications</Label>
                  <p className="text-sm text-muted-foreground">Send text message confirmations</p>
                </div>
                <Switch />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Daily Summary</Label>
                  <p className="text-sm text-muted-foreground">Receive daily appointment summaries</p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {permissions?.users?.view && (
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  User Management
                </CardTitle>
                <CardDescription>
                  Manage system users and permissions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/user-management">
                  <Button className="w-full">
                    <Users className="h-4 w-4 mr-2" />
                    Open User Management
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                Account Information
              </CardTitle>
              <CardDescription>
                Your account details and security settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Username</Label>
                <Input value={user?.username || ""} disabled />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={user?.email || "No email set"} disabled />
              </div>
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={`${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Not set"} disabled />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Key className="h-5 w-5 mr-2" />
                Change Password
              </CardTitle>
              <CardDescription>
                Update your account password
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PasswordChangeForm />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                Two-Factor Authentication
              </CardTitle>
              <CardDescription>
                Add an extra layer of security to your account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${user?.twoFactorEnabled ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span className="font-medium">
                      {user?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <Badge variant={user?.twoFactorEnabled ? 'default' : 'secondary'}>
                    {user?.twoFactorEnabled ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                {!user?.twoFactorEnabled ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                        <Shield className="h-4 w-4" />
                        <span className="font-medium">Enable Two-Factor Authentication</span>
                      </div>
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Secure your account with an extra layer of protection. Choose your preferred method below.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-medium">Choose Authentication Method:</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Button
                          variant="outline"
                          className="flex items-center gap-2 h-20 flex-col"
                          onClick={() => setShow2FASetup(true)}
                        >
                          <QrCode className="h-6 w-6" />
                          <span className="text-sm">Authenticator App</span>
                        </Button>
                        
                        <Button
                          variant="outline"
                          className="flex items-center gap-2 h-20 flex-col"
                          onClick={() => setShow2FASetup(true)}
                        >
                          <Mail className="h-6 w-6" />
                          <span className="text-sm">Email</span>
                        </Button>
                        
                        <Button
                          variant="outline"
                          className="flex items-center gap-2 h-20 flex-col"
                          onClick={() => setShow2FASetup(true)}
                        >
                          <Smartphone className="h-6 w-6" />
                          <span className="text-sm">SMS</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                        <Shield className="h-4 w-4" />
                        <span className="font-medium">Two-Factor Authentication Enabled</span>
                      </div>
                      <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                        Your account is protected with two-factor authentication.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          toast({
                            title: "Coming soon",
                            description: "Backup codes will be available soon",
                          });
                        }}
                      >
                        <Key className="h-4 w-4 mr-2" />
                        View Backup Codes
                      </Button>
                      
                      <Button
                        variant="destructive"
                        onClick={() => {
                          toast({
                            title: "Coming soon",
                            description: "2FA disable will be available soon",
                          });
                        }}
                      >
                        <Shield className="h-4 w-4 mr-2" />
                        Disable 2FA
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Irreversible actions that will affect your account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="destructive" onClick={() => logout()}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Log Out
                </Button>
                
                <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="destructive" className="bg-red-600 hover:bg-red-700">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Account
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-destructive">
                        <AlertTriangle className="h-5 w-5" />
                        Delete Account
                      </DialogTitle>
                      <DialogDescription className="text-base">
                        This action cannot be undone. This will permanently delete your account and all associated data.
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4">
                      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <div className="flex items-center gap-2 text-red-800 dark:text-red-200 mb-2">
                          <AlertTriangle className="h-4 w-4" />
                          <span className="font-medium">Warning: This action is permanent</span>
                        </div>
                        <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
                          <li>• All your data will be permanently deleted</li>
                          <li>• All active subscriptions will be cancelled</li>
                          <li>• Your organization and all associated records will be removed</li>
                          <li>• There are no recovery options available</li>
                        </ul>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="delete-confirm" className="text-sm font-medium">
                          Type <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded">DELETE</span> to confirm:
                        </Label>
                        <Input
                          id="delete-confirm"
                          value={deleteConfirmText}
                          onChange={(e) => setDeleteConfirmText(e.target.value)}
                          placeholder="Type DELETE to confirm"
                          className="font-mono"
                        />
                      </div>
                    </div>
                    
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsDeleteDialogOpen(false);
                          setDeleteConfirmText("");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={handleDeleteAccount}
                        disabled={deleteConfirmText !== "DELETE" || deleteAccountMutation.isPending}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        {deleteAccountMutation.isPending ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Account Forever
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* 2FA Setup Dialog */}
      <Dialog open={show2FASetup} onOpenChange={setShow2FASetup}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Set Up Two-Factor Authentication</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center">
            <TwoFactorSetup 
              onSuccess={() => {
                setShow2FASetup(false);
                queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
      
      <LocationWizard
        open={locationWizardOpen}
        onOpenChange={setLocationWizardOpen}
        location={editingLocation}
        onComplete={handleLocationWizardComplete}
      />
      
      <BusinessSetupWizard
        open={businessSetupWizardOpen}
        onOpenChange={setBusinessSetupWizardOpen}
        onComplete={() => {
          toast({
            title: "Business Setup Complete",
            description: "Your business has been configured successfully",
          });
        }}
      />
    </div>
  );
}