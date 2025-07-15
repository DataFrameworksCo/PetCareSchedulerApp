import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface User {
  id: number;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  organizationId: number;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: number;
  name: string;
  subdomain: string;
  industry: string;
  adminUsername: string;
  phone?: string;
  address?: string;
  email?: string;
  website?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Permissions {
  clients: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  pets: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  appointments: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  reports: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  users: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
  settings: {
    view: boolean;
    edit: boolean;
  };
}

export interface AuthData {
  user: User;
  organization: Organization;
  permissions: Permissions;
}

export function useAuth() {
  const queryClient = useQueryClient();

  const { data: authData, isLoading, error } = useQuery<AuthData>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", {
        credentials: "include",
      });
      
      if (res.status === 401 || res.status === 404) {
        return null;
      }
      
      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      
      return await res.json();
    },
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchInterval: false,
    staleTime: 0, // No cache - always fetch fresh
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: { organizationSlug: string; username: string; password: string }) => {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          subdomain: credentials.organizationSlug,
          username: credentials.username,
          password: credentials.password 
        }),
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Login failed");
      }
      
      return await res.json();
    },
    onSuccess: () => {
      // Clear and refetch auth data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      queryClient.refetchQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/auth/logout", {});
    },
    onSuccess: () => {
      // Clear all cache and invalidate auth query
      queryClient.clear();
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      // Force immediate re-render by setting auth data to null
      queryClient.setQueryData(["/api/auth/me"], null);
    },
  });

  return {
    user: authData?.user,
    organization: authData?.organization,
    permissions: authData?.permissions,
    isLoading,
    isAuthenticated: !!authData?.user,
    error,
    login: loginMutation.mutate,
    logout: logoutMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
  };
}