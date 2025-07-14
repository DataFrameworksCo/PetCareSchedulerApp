import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Building, Shield, Users, Calendar, BarChart3, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { industryTypes } from "@shared/schema";

const loginSchema = z.object({
  organizationSlug: z.string().min(2, "Organization slug is required"),
  username: z.string().min(2, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const createOrgSchema = z.object({
  name: z.string().min(2, "Organization name is required"),
  slug: z.string().min(2, "Organization slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  industry: z.string().min(1, "Please select an industry"),
  adminUsername: z.string().min(2, "Admin username is required"),
  adminPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export default function LoginPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("login");

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      organizationSlug: "",
      username: "",
      password: "",
    },
  });

  const createOrgForm = useForm<z.infer<typeof createOrgSchema>>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: {
      name: "",
      slug: "",
      industry: "",
      adminUsername: "",
      adminPassword: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: z.infer<typeof loginSchema>) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Login failed");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Login successful",
        description: "Welcome to Pet Scheduler Pro!",
      });
      // Force a page refresh to ensure proper authentication state
      window.location.href = "/";
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials and try again.",
        variant: "destructive",
      });
    },
  });

  const createOrgMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createOrgSchema>) => {
      const response = await apiRequest("POST", "/api/organizations", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Organization created successfully",
        description: "You can now log in with your credentials.",
      });
      setActiveTab("login");
      // Pre-fill the login form with the new organization's details
      loginForm.setValue("organizationSlug", createOrgForm.getValues().slug);
      loginForm.setValue("username", createOrgForm.getValues().adminUsername);
      createOrgForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Organization creation failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onLogin = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate(data);
  };

  const onCreateOrg = (data: z.infer<typeof createOrgSchema>) => {
    createOrgMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Hero Section */}
        <div className="text-center lg:text-left space-y-6">
          <div className="flex items-center justify-center lg:justify-start gap-3 mb-6">
            <div className="bg-blue-600 p-3 rounded-lg">
              <Calendar className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
              Pet Scheduler Pro
            </h1>
          </div>
          
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            The complete multi-tenant client scheduling solution for pet care businesses including grooming, veterinary, boarding, and daycare services
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <Users className="h-6 w-6 text-blue-600" />
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Multi-Tenant</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Complete data isolation</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <Shield className="h-6 w-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Secure</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Role-based access control</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <Calendar className="h-6 w-6 text-purple-600" />
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Scheduling</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Advanced appointment system</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <BarChart3 className="h-6 w-6 text-orange-600" />
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Analytics</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Comprehensive reporting</p>
              </div>
            </div>
          </div>
        </div>

        {/* Login Form Section */}
        <div className="w-full max-w-md mx-auto">
          <Card className="shadow-xl">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">Get Started</CardTitle>
              <CardDescription>
                Access your company portal or create a new organization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">Login to Portal</TabsTrigger>
                  <TabsTrigger value="create">Create Organization</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="space-y-4">
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="organizationSlug"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Organization Slug</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="your-company-slug" 
                                {...field} 
                                className="lowercase"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={loginForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Username</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your username" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="Enter your password" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? (
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center animate-bounce">
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            </div>
                            Logging in...
                          </div>
                        ) : (
                          "Login to Company Portal"
                        )}
                      </Button>
                    </form>
                  </Form>
                  
                  <div className="text-center text-sm text-gray-600 dark:text-gray-400 mt-4">
                    <p>Try with existing organization:</p>
                    <p className="font-mono bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs">
                      ABC Grooming & Boarding<br />
                      Slug: abc-grooming | Username: admin | Password: admin123
                    </p>
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <a 
                        href="/super-admin-login" 
                        className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 underline"
                      >
                        Super Admin Portal
                      </a>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="create" className="space-y-4">
                  <Form {...createOrgForm}>
                    <form onSubmit={createOrgForm.handleSubmit(onCreateOrg)} className="space-y-4">
                      <FormField
                        control={createOrgForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Organization Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your Business Name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={createOrgForm.control}
                        name="slug"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Organization Slug</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="your-business-slug" 
                                {...field} 
                                className="lowercase"
                                onChange={(e) => field.onChange(e.target.value.toLowerCase())}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={createOrgForm.control}
                        name="industry"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Industry Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select your business type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {industryTypes.map((industry) => (
                                  <SelectItem key={industry.value} value={industry.value}>
                                    <div className="flex flex-col">
                                      <span className="font-medium">{industry.label}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {industry.description}
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={createOrgForm.control}
                        name="adminUsername"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Admin Username</FormLabel>
                            <FormControl>
                              <Input placeholder="admin" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={createOrgForm.control}
                        name="adminPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Admin Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="Choose a strong password" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={createOrgMutation.isPending}
                      >
                        {createOrgMutation.isPending ? (
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center animate-bounce">
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            </div>
                            Creating...
                          </div>
                        ) : (
                          "Create New Organization"
                        )}
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          <div className="text-center mt-6 text-sm text-gray-600 dark:text-gray-400">
            <p>Powered by: The Good Computer Co.</p>
          </div>
        </div>
      </div>
    </div>
  );
}