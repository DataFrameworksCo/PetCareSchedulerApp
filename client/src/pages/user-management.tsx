import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Users, UserPlus, Shield, Trash2, Edit, Key, RefreshCw, Eye, EyeOff, Copy } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface User {
  id: number;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  roles?: Role[];
}

interface Role {
  id: number;
  name: string;
  description: string | null;
  permissions: any;
  createdAt: string;
  updatedAt: string;
}

export default function UserManagement() {
  const { permissions } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false);
  const [showCreateRoleDialog, setShowCreateRoleDialog] = useState(false);
  const [showEditUserDialog, setShowEditUserDialog] = useState(false);
  const [showEditRoleDialog, setShowEditRoleDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [selectedRoleForUser, setSelectedRoleForUser] = useState<string>("none");
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const [passwordMode, setPasswordMode] = useState<'set' | 'generate'>('set');
  const [showGeneratedPassword, setShowGeneratedPassword] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
    requirePasswordChange: true
  });
  const [newUserData, setNewUserData] = useState({
    username: "",
    email: "",
    firstName: "",
    lastName: "",
    password: "",
    roleId: "",
  });
  const [newRoleData, setNewRoleData] = useState({
    name: "",
    description: "",
    permissions: {
      clients: { view: false, create: false, edit: false, delete: false },
      pets: { view: false, create: false, edit: false, delete: false },
      appointments: { view: false, create: false, edit: false, delete: false },
      reports: { view: false, create: false, edit: false, delete: false },
      users: { view: false, create: false, edit: false, delete: false },
      settings: { view: false, edit: false }
    }
  });

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: permissions?.users?.view,
  });

  const { data: roles, isLoading: rolesLoading } = useQuery<Role[]>({
    queryKey: ["/api/roles"],
    enabled: permissions?.users?.view,
  });

  const createUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      const response = await apiRequest("POST", "/api/users", userData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setShowCreateUserDialog(false);
      setNewUserData({ username: "", email: "", firstName: "", lastName: "", password: "", roleId: "" });
      toast({
        title: "Success",
        description: "User created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create user",
        variant: "destructive",
      });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ userId, password, requirePasswordChange }: { userId: number; password: string; requirePasswordChange: boolean }) => {
      const response = await apiRequest("POST", `/api/users/${userId}/reset-password`, {
        newPassword: password,
        requirePasswordChange
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setShowPasswordDialog(false);
      setPasswordUser(null);
      setPasswordData({ newPassword: "", confirmPassword: "", requirePasswordChange: true });
      toast({
        title: "Success",
        description: "Password reset successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reset password",
        variant: "destructive",
      });
    },
  });

  const generatePasswordMutation = useMutation({
    mutationFn: async ({ userId, requirePasswordChange }: { userId: number; requirePasswordChange: boolean }) => {
      const response = await apiRequest("POST", `/api/users/${userId}/generate-password`, {
        requirePasswordChange
      });
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setGeneratedPassword(data.tempPassword);
      setShowGeneratedPassword(true);
      toast({
        title: "Success",
        description: "Temporary password generated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate password",
        variant: "destructive",
      });
    },
  });

  const createRoleMutation = useMutation({
    mutationFn: async (roleData: any) => {
      const response = await apiRequest("POST", "/api/roles", roleData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      setShowCreateRoleDialog(false);
      setNewRoleData({
        name: "",
        description: "",
        permissions: {
          clients: { view: false, create: false, edit: false, delete: false },
          pets: { view: false, create: false, edit: false, delete: false },
          appointments: { view: false, create: false, edit: false, delete: false },
          reports: { view: false, create: false, edit: false, delete: false },
          users: { view: false, create: false, edit: false, delete: false },
          settings: { view: false, edit: false }
        }
      });
      toast({
        title: "Success",
        description: "Role created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create role",
        variant: "destructive",
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, userData }: { userId: number; userData: any }) => {
      const response = await apiRequest("PUT", `/api/users/${userId}`, userData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setShowEditUserDialog(false);
      setEditingUser(null);
      toast({
        title: "Success",
        description: "User updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update user",
        variant: "destructive",
      });
    },
  });



  const toggleUserStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: number; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/users/${userId}`, { isActive });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Success",
        description: "User status updated",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      await apiRequest("DELETE", `/api/users/${userId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Success",
        description: "User deleted successfully",
      });
    },
  });



  const addRoleToUserMutation = useMutation({
    mutationFn: ({ userId, roleId }: { userId: number; roleId: number }) =>
      apiRequest("POST", `/api/users/${userId}/roles/${roleId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setSelectedRoleForUser("none");
      toast({
        title: "Success",
        description: "Role assigned successfully",
      });
    },
  });

  const removeRoleFromUserMutation = useMutation({
    mutationFn: ({ userId, roleId }: { userId: number; roleId: number }) =>
      apiRequest("DELETE", `/api/users/${userId}/roles/${roleId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Success",
        description: "Role removed successfully",
      });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ roleId, roleData }: { roleId: number; roleData: any }) =>
      apiRequest("PUT", `/api/roles/${roleId}`, roleData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      setShowEditRoleDialog(false);
      setEditingRole(null);
      toast({
        title: "Success",
        description: "Role updated successfully",
      });
    },
  });

  const handleCreateUser = () => {
    createUserMutation.mutate(newUserData);
  };

  const handleCreateRole = () => {
    createRoleMutation.mutate(newRoleData);
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setShowEditUserDialog(true);
  };

  const handleEditRole = (role: Role) => {
    setEditingRole(role);
    setShowEditRoleDialog(true);
  };

  const handleUpdateUser = () => {
    if (editingUser) {
      const { roles, ...userData } = editingUser;
      updateUserMutation.mutate({ userId: editingUser.id, userData });
    }
  };

  const handleUpdateRole = () => {
    if (editingRole) {
      updateRoleMutation.mutate({ roleId: editingRole.id, roleData: editingRole });
    }
  };

  const handleToggleUserStatus = (userId: number, isActive: boolean) => {
    toggleUserStatusMutation.mutate({ userId, isActive });
  };

  const handleDeleteUser = (userId: number) => {
    if (confirm("Are you sure you want to delete this user?")) {
      deleteUserMutation.mutate(userId);
    }
  };

  const handleAddRoleToUser = (userId: number, roleId: number) => {
    addRoleToUserMutation.mutate({ userId, roleId });
  };

  const handleRemoveRoleFromUser = (userId: number, roleId: number) => {
    removeRoleFromUserMutation.mutate({ userId, roleId });
  };

  const handlePasswordManagement = (user: User) => {
    setPasswordUser(user);
    setPasswordMode('set');
    setShowPasswordDialog(true);
    setShowGeneratedPassword(false);
    setGeneratedPassword("");
    setPasswordData({ newPassword: "", confirmPassword: "", requirePasswordChange: true });
  };

  const handleSetPassword = () => {
    if (!passwordUser) return;
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }
    
    if (passwordData.newPassword.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters long",
        variant: "destructive",
      });
      return;
    }
    
    resetPasswordMutation.mutate({
      userId: passwordUser.id,
      password: passwordData.newPassword,
      requirePasswordChange: passwordData.requirePasswordChange
    });
  };

  const handleGeneratePassword = () => {
    if (!passwordUser) return;
    
    generatePasswordMutation.mutate({
      userId: passwordUser.id,
      requirePasswordChange: passwordData.requirePasswordChange
    });
  };

  const copyPasswordToClipboard = () => {
    navigator.clipboard.writeText(generatedPassword);
    toast({
      title: "Success",
      description: "Password copied to clipboard",
    });
  };

  if (!permissions?.users?.view) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">You don't have permission to manage users.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">
            Manage users, roles, and permissions
          </p>
        </div>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    System Users
                  </CardTitle>
                  <CardDescription>
                    Manage user accounts and their access
                  </CardDescription>
                </div>
                {permissions?.users?.create && (
                  <Dialog open={showCreateUserDialog} onOpenChange={setShowCreateUserDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Add User
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New User</DialogTitle>
                        <DialogDescription>
                          Add a new user to the system
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="username">Username</Label>
                          <Input
                            id="username"
                            value={newUserData.username}
                            onChange={(e) => setNewUserData(prev => ({ ...prev, username: e.target.value }))}
                            placeholder="Enter username"
                          />
                        </div>
                        <div>
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={newUserData.email}
                            onChange={(e) => setNewUserData(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="Enter email"
                          />
                        </div>
                        <div>
                          <Label htmlFor="firstName">First Name</Label>
                          <Input
                            id="firstName"
                            value={newUserData.firstName}
                            onChange={(e) => setNewUserData(prev => ({ ...prev, firstName: e.target.value }))}
                            placeholder="Enter first name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName">Last Name</Label>
                          <Input
                            id="lastName"
                            value={newUserData.lastName}
                            onChange={(e) => setNewUserData(prev => ({ ...prev, lastName: e.target.value }))}
                            placeholder="Enter last name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="password">Password</Label>
                          <Input
                            id="password"
                            type="password"
                            value={newUserData.password}
                            onChange={(e) => setNewUserData(prev => ({ ...prev, password: e.target.value }))}
                            placeholder="Enter password"
                          />
                        </div>
                        <div>
                          <Label htmlFor="role">Assign Role</Label>
                          <Select value={newUserData.roleId} onValueChange={(value) => setNewUserData(prev => ({ ...prev, roleId: value }))}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No Role</SelectItem>
                              {roles?.map((role) => (
                                <SelectItem key={role.id} value={role.id.toString()}>
                                  {role.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button 
                          onClick={handleCreateUser} 
                          disabled={!newUserData.username || !newUserData.password || createUserMutation.isPending}
                          className="w-full"
                        >
                          {createUserMutation.isPending ? "Creating..." : "Create User"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="text-center py-8">Loading users...</div>
              ) : users?.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No users found</p>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users?.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{user.username}</p>
                              <p className="text-sm text-gray-500">
                                {user.firstName} {user.lastName}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>{user.email || "No email"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {user.roles && user.roles.length > 0 ? (
                                user.roles.map((role) => (
                                  <Badge key={role.id} variant="outline" className="text-xs">
                                    {role.name}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-sm text-gray-500">No role assigned</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={user.isActive ? "default" : "secondary"}>
                              {user.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(user.createdAt)}</TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Switch
                                checked={user.isActive}
                                onCheckedChange={(checked) => handleToggleUserStatus(user.id, checked)}
                                disabled={toggleUserStatusMutation.isPending}
                              />
                              {permissions?.users?.edit && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditUser(user)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              {permissions?.users?.edit && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handlePasswordManagement(user)}
                                  title="Manage Password"
                                >
                                  <Key className="h-4 w-4" />
                                </Button>
                              )}
                              {permissions?.users?.delete && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeleteUser(user.id)}
                                  disabled={deleteUserMutation.isPending}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Edit User Dialog */}
        <Dialog open={showEditUserDialog} onOpenChange={setShowEditUserDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>
                Update user information and role assignment
              </DialogDescription>
            </DialogHeader>
            {editingUser && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="editUsername">Username</Label>
                  <Input
                    id="editUsername"
                    value={editingUser.username}
                    onChange={(e) => setEditingUser(prev => prev ? { ...prev, username: e.target.value } : null)}
                    placeholder="Enter username"
                  />
                </div>
                <div>
                  <Label htmlFor="editEmail">Email</Label>
                  <Input
                    id="editEmail"
                    type="email"
                    value={editingUser.email || ""}
                    onChange={(e) => setEditingUser(prev => prev ? { ...prev, email: e.target.value } : null)}
                    placeholder="Enter email"
                  />
                </div>
                <div>
                  <Label htmlFor="editFirstName">First Name</Label>
                  <Input
                    id="editFirstName"
                    value={editingUser.firstName || ""}
                    onChange={(e) => setEditingUser(prev => prev ? { ...prev, firstName: e.target.value } : null)}
                    placeholder="Enter first name"
                  />
                </div>
                <div>
                  <Label htmlFor="editLastName">Last Name</Label>
                  <Input
                    id="editLastName"
                    value={editingUser.lastName || ""}
                    onChange={(e) => setEditingUser(prev => prev ? { ...prev, lastName: e.target.value } : null)}
                    placeholder="Enter last name"
                  />
                </div>
                <div>
                  <Label>Current Roles</Label>
                  <div className="flex flex-wrap gap-2 mt-2 mb-2">
                    {editingUser.roles && editingUser.roles.length > 0 ? (
                      editingUser.roles.map((role) => (
                        <Badge key={role.id} variant="outline" className="flex items-center gap-1">
                          {role.name}
                          <button
                            onClick={() => handleRemoveRoleFromUser(editingUser.id, role.id)}
                            className="ml-1 text-red-500 hover:text-red-700"
                          >
                            ×
                          </button>
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-gray-500">No roles assigned</span>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="addRole">Add Role</Label>
                  <Select value={selectedRoleForUser} onValueChange={setSelectedRoleForUser}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a role to add" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Select a role</SelectItem>
                      {roles?.filter(role => !editingUser.roles?.some(userRole => userRole.id === role.id)).map((role) => (
                        <SelectItem key={role.id} value={role.id.toString()}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedRoleForUser && selectedRoleForUser !== "none" && (
                    <Button
                      onClick={() => handleAddRoleToUser(editingUser.id, parseInt(selectedRoleForUser))}
                      className="mt-2"
                      size="sm"
                    >
                      Add Role
                    </Button>
                  )}
                </div>
                <Button 
                  onClick={handleUpdateUser} 
                  disabled={!editingUser.username || updateUserMutation.isPending}
                  className="w-full"
                >
                  {updateUserMutation.isPending ? "Updating..." : "Update User"}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Password Management Dialog */}
        <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Password Management</DialogTitle>
              <DialogDescription>
                Manage password for {passwordUser?.username}
              </DialogDescription>
            </DialogHeader>
            {passwordUser && (
              <div className="space-y-4">
                <Tabs value={passwordMode} onValueChange={(value) => setPasswordMode(value as 'set' | 'generate')}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="set">Set Password</TabsTrigger>
                    <TabsTrigger value="generate">Generate Password</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="set" className="space-y-4 mt-4">
                    <div>
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input
                        id="newPassword"
                        type="password"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                        placeholder="Enter new password"
                      />
                    </div>
                    <div>
                      <Label htmlFor="confirmPassword">Confirm Password</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        placeholder="Confirm new password"
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="requirePasswordChange"
                        checked={passwordData.requirePasswordChange}
                        onCheckedChange={(checked) => setPasswordData(prev => ({ ...prev, requirePasswordChange: checked }))}
                      />
                      <Label htmlFor="requirePasswordChange">Require password change on next login</Label>
                    </div>
                    <Button 
                      onClick={handleSetPassword} 
                      disabled={!passwordData.newPassword || !passwordData.confirmPassword || resetPasswordMutation.isPending}
                      className="w-full"
                    >
                      {resetPasswordMutation.isPending ? "Setting..." : "Set Password"}
                    </Button>
                  </TabsContent>
                  
                  <TabsContent value="generate" className="space-y-4 mt-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="requirePasswordChangeGenerate"
                        checked={passwordData.requirePasswordChange}
                        onCheckedChange={(checked) => setPasswordData(prev => ({ ...prev, requirePasswordChange: checked }))}
                      />
                      <Label htmlFor="requirePasswordChangeGenerate">Require password change on next login</Label>
                    </div>
                    
                    {showGeneratedPassword && generatedPassword && (
                      <div className="space-y-2">
                        <Label>Generated Password</Label>
                        <div className="flex items-center space-x-2">
                          <Input
                            value={generatedPassword}
                            readOnly
                            className="font-mono"
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={copyPasswordToClipboard}
                            title="Copy to clipboard"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-sm text-yellow-600">
                          ⚠️ Save this password - it won't be shown again!
                        </p>
                      </div>
                    )}
                    
                    <Button 
                      onClick={handleGeneratePassword} 
                      disabled={generatePasswordMutation.isPending}
                      className="w-full"
                    >
                      {generatePasswordMutation.isPending ? "Generating..." : "Generate New Password"}
                    </Button>
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <TabsContent value="roles" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Roles & Permissions
                  </CardTitle>
                  <CardDescription>
                    Configure user roles and access permissions
                  </CardDescription>
                </div>
                {permissions?.users?.create && (
                  <Dialog open={showCreateRoleDialog} onOpenChange={setShowCreateRoleDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <Key className="h-4 w-4 mr-2" />
                        Add Role
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Create New Role</DialogTitle>
                        <DialogDescription>
                          Define a new role with specific permissions
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="roleName">Role Name</Label>
                          <Input
                            id="roleName"
                            value={newRoleData.name}
                            onChange={(e) => setNewRoleData(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="Enter role name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="roleDescription">Description</Label>
                          <Input
                            id="roleDescription"
                            value={newRoleData.description}
                            onChange={(e) => setNewRoleData(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Enter role description"
                          />
                        </div>
                        
                        <div className="space-y-4">
                          <Label className="text-base font-semibold">Permissions</Label>
                          <div className="space-y-4">
                            {Object.entries(newRoleData.permissions).map(([area, perms]) => (
                              <div key={area} className="border rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="font-medium capitalize">{area}</h4>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm text-gray-500">Select All</span>
                                    <Switch
                                      checked={Object.values(perms as any).every(Boolean)}
                                      onCheckedChange={(checked) => {
                                        const updatedPerms = Object.keys(perms as any).reduce((acc, action) => {
                                          acc[action] = checked;
                                          return acc;
                                        }, {} as any);
                                        setNewRoleData(prev => ({
                                          ...prev,
                                          permissions: {
                                            ...prev.permissions,
                                            [area]: updatedPerms
                                          }
                                        }));
                                      }}
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  {Object.entries(perms as any).map(([action, value]) => (
                                    <div key={action} className="flex items-center space-x-2">
                                      <Switch
                                        checked={value as boolean}
                                        onCheckedChange={(checked) => {
                                          setNewRoleData(prev => ({
                                            ...prev,
                                            permissions: {
                                              ...prev.permissions,
                                              [area]: {
                                                ...(prev.permissions as any)[area],
                                                [action]: checked
                                              }
                                            }
                                          }));
                                        }}
                                      />
                                      <Label className="text-sm capitalize">{action}</Label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Button 
                          onClick={handleCreateRole} 
                          disabled={!newRoleData.name || createRoleMutation.isPending}
                          className="w-full"
                        >
                          {createRoleMutation.isPending ? "Creating..." : "Create Role"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {rolesLoading ? (
                <div className="text-center py-8">Loading roles...</div>
              ) : roles?.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No roles found</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {roles?.map((role) => (
                    <Card key={role.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-lg">{role.name}</CardTitle>
                            <CardDescription>{role.description}</CardDescription>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline">{formatDate(role.createdAt)}</Badge>
                            {permissions?.users?.edit && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditRole(role)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Edit Role Dialog */}
        <Dialog open={showEditRoleDialog} onOpenChange={setShowEditRoleDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Role</DialogTitle>
              <DialogDescription>
                Update role permissions and settings
              </DialogDescription>
            </DialogHeader>
            {editingRole && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="editRoleName">Role Name</Label>
                  <Input
                    id="editRoleName"
                    value={editingRole.name}
                    onChange={(e) => setEditingRole(prev => prev ? { ...prev, name: e.target.value } : null)}
                    placeholder="Enter role name"
                  />
                </div>
                <div>
                  <Label htmlFor="editRoleDescription">Description</Label>
                  <Input
                    id="editRoleDescription"
                    value={editingRole.description || ""}
                    onChange={(e) => setEditingRole(prev => prev ? { ...prev, description: e.target.value } : null)}
                    placeholder="Enter role description"
                  />
                </div>
                
                <div className="space-y-4">
                  <Label className="text-base font-semibold">Permissions</Label>
                  
                  {/* Permission sections similar to create role dialog */}
                  {Object.entries(editingRole.permissions || {}).map(([section, perms]) => (
                    <Card key={section}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-medium capitalize">
                            {section} Management
                          </CardTitle>
                          <div className="flex items-center space-x-2">
                            <Label htmlFor={`edit-select-all-${section}`} className="text-xs">
                              Select All
                            </Label>
                            <Switch
                              id={`edit-select-all-${section}`}
                              checked={Object.values(perms || {}).every(Boolean)}
                              onCheckedChange={(checked) => {
                                setEditingRole(prev => {
                                  if (!prev) return null;
                                  const updatedPermissions = { ...prev.permissions };
                                  Object.keys(updatedPermissions[section] || {}).forEach(action => {
                                    updatedPermissions[section][action] = checked;
                                  });
                                  return { ...prev, permissions: updatedPermissions };
                                });
                              }}
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-2 gap-3">
                          {Object.entries(perms || {}).map(([action, allowed]) => (
                            <div key={action} className="flex items-center space-x-2">
                              <Switch
                                id={`edit-${section}-${action}`}
                                checked={allowed}
                                onCheckedChange={(checked) => {
                                  setEditingRole(prev => {
                                    if (!prev) return null;
                                    const updatedPermissions = { ...prev.permissions };
                                    if (!updatedPermissions[section]) {
                                      updatedPermissions[section] = {};
                                    }
                                    updatedPermissions[section][action] = checked;
                                    return { ...prev, permissions: updatedPermissions };
                                  });
                                }}
                              />
                              <Label 
                                htmlFor={`edit-${section}-${action}`} 
                                className="text-sm font-normal capitalize"
                              >
                                {action}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                <Button 
                  onClick={handleUpdateRole} 
                  disabled={!editingRole.name || updateRoleMutation.isPending}
                  className="w-full"
                >
                  {updateRoleMutation.isPending ? "Updating..." : "Update Role"}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </Tabs>
    </div>
  );
}