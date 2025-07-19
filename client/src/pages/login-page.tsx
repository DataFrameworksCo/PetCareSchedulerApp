import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Building, Shield, Users, Calendar, BarChart3, ChevronDown, Check, Star, Crown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { industryTypes, strongPasswordSchema } from "@shared/schema";
import Turnstile from "@/components/turnstile";

const loginSchema = z.object({
  subdomain: z.string().min(2, "Subdomain is required").optional(),
  username: z.string().min(2, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  turnstileToken: z.string().min(1, "Please complete the security verification"),
});

const createOrgSchema = z.object({
  name: z.string().min(2, "Organization name is required"),
  subdomain: z.string().min(2, "Subdomain is required").regex(/^[a-z0-9-]+$/, "Subdomain must contain only lowercase letters, numbers, and hyphens"),
  industry: z.string().min(1, "Please select an industry"),
  adminUsername: z.string().min(2, "Admin username is required"),
  adminPassword: strongPasswordSchema,
  subscriptionPlan: z.enum(["free", "silver", "gold"]).default("free"),
  billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
  turnstileToken: z.string().min(1, "Please complete the security verification"),
});

export default function LoginPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("login");

  // Get organization info from subdomain or dev parameter
  const { data: orgInfo, isLoading: isLoadingOrg } = useQuery({
    queryKey: ["/api/organization-info"],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    queryFn: async () => {
      // Check for dev parameter for development testing
      const urlParams = new URLSearchParams(window.location.search);
      const devSubdomain = urlParams.get('dev_subdomain');
      
      let url = "/api/organization-info";
      if (devSubdomain) {
        url += `?dev_subdomain=${devSubdomain}`;
      }
      
      const response = await fetch(url, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Organization not found");
      }
      
      return response.json();
    },
  });

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      subdomain: "",
      username: "",
      password: "",
      turnstileToken: "",
    },
  });

  const createOrgForm = useForm<z.infer<typeof createOrgSchema>>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: {
      name: "",
      subdomain: "",
      industry: "",
      adminUsername: "",
      adminPassword: "",
      subscriptionPlan: "free",
      billingCycle: "monthly",
      turnstileToken: "",
    },
  });

  const watchedPlan = createOrgForm.watch("subscriptionPlan");
  const watchedCycle = createOrgForm.watch("billingCycle");

  const subscriptionPlans = [
    {
      id: "free",
      name: "Free",
      icon: Users,
      color: "text-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
      monthly: 0,
      yearly: 0,
      features: [
        "Up to 5 users",
        "Up to 100 clients",
        "Basic appointment scheduling",
        "Basic reporting",
        "Email support"
      ],
      limitations: [
        "No advanced features",
        "Limited integrations",
        "Basic customization"
      ]
    },
    {
      id: "silver",
      name: "Silver",
      icon: Star,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      monthly: 59.99,
      yearly: 199,
      features: [
        "Up to 20 users",
        "Up to 500 clients",
        "Advanced appointment scheduling",
        "Custom reporting & analytics",
        "Priority email support",
        "Multi-location support",
        "Custom forms builder",
        "Advanced notifications"
      ],
      limitations: [
        "Limited API access",
        "Standard integrations"
      ]
    },
    {
      id: "gold",
      name: "Gold",
      icon: Crown,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200",
      monthly: 79.99,
      yearly: 399,
      features: [
        "Unlimited users",
        "Unlimited clients",
        "Enterprise appointment scheduling",
        "Custom reporting & analytics",
        "24/7 phone & email support",
        "Multi-location support",
        "Custom forms builder",
        "Advanced notifications",
        "API access",
        "Premium integrations",
        "White-label options",
        "Custom branding"
      ],
      limitations: []
    }
  ];

  const getPrice = (plan: typeof subscriptionPlans[0]) => {
    if (plan.id === "free") return "Free";
    const price = watchedCycle === "yearly" ? plan.yearly : plan.monthly;
    const period = watchedCycle === "yearly" ? "year" : "month";
    return `$${price}/${period}`;
  };

  const getSavings = (plan: typeof subscriptionPlans[0]) => {
    if (plan.id === "free" || watchedCycle === "monthly") return null;
    const yearlyPrice = plan.yearly;
    const monthlyPrice = plan.monthly * 12;
    const savings = monthlyPrice - yearlyPrice;
    return `Save $${savings}`;
  };

  const loginMutation = useMutation({
    mutationFn: async (data: z.infer<typeof loginSchema>) => {
      // If we have organization info from subdomain, use that
      // Otherwise, redirect to the subdomain they entered
      if (orgInfo) {
        const response = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: data.username,
            password: data.password,
            turnstileToken: data.turnstileToken
          }),
          credentials: "include",
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Login failed");
        }
        
        return response.json();
      } else {
        // Use subdomain input for main domain access
        if (data.subdomain) {
          const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              subdomain: data.subdomain,
              username: data.username,
              password: data.password,
              turnstileToken: data.turnstileToken
            }),
            credentials: "include",
          });
          
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || "Login failed");
          }
          
          return response.json();
        }
        throw new Error("Please enter your organization subdomain");
      }
    },
    onSuccess: (data) => {
      if (data) {
        toast({
          title: "Login successful",
          description: "Welcome to Pet Scheduler Pro!",
        });
        // Force a page refresh to ensure proper authentication state
        window.location.href = "/";
      }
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
    onSuccess: (data) => {
      if (data.requiresPayment) {
        // Handle payment flow for paid plans
        handlePaymentFlow(data);
      } else {
        // Free organization created successfully
        toast({
          title: "Organization created successfully",
          description: "You can now log in with your credentials.",
        });
        setActiveTab("login");
        // Pre-fill the login form with the new organization's details
        loginForm.setValue("username", createOrgForm.getValues().adminUsername);
        createOrgForm.reset();
      }
    },
    onError: (error: any) => {
      toast({
        title: "Organization creation failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePaymentFlow = async (paymentData: any) => {
    try {
      // For now, we'll simulate a successful payment
      // In production, you would integrate with Square's payment form
      
      toast({
        title: "Processing payment...",
        description: "Please wait while we process your payment.",
      });

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Complete the organization creation
      const response = await apiRequest("POST", "/api/organizations/complete-payment", { 
        paymentSourceId: "simulated-payment" 
      });
      
      const result = await response.json();

      toast({
        title: "Payment successful!",
        description: `Welcome to ${result.organization.name}! Your ${paymentData.plan} subscription is now active.`,
      });

      setActiveTab("login");
      // Pre-fill the login form with the new organization's details
      loginForm.setValue("username", result.organization.adminUsername);
      createOrgForm.reset();
    } catch (error) {
      toast({
        title: "Payment failed",
        description: "There was an error processing your payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const onLogin = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate(data);
  };

  const onCreateOrg = (data: z.infer<typeof createOrgSchema>) => {
    createOrgMutation.mutate(data);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4">
      {/* Beautiful gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-700 to-indigo-800">
        <div className="absolute inset-0 bg-black bg-opacity-30"></div>
        {/* Floating animated shapes */}
        <div className="absolute top-20 left-20 w-32 h-32 bg-white bg-opacity-5 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute top-60 right-32 w-24 h-24 bg-white bg-opacity-5 rounded-full blur-lg animate-pulse delay-1000"></div>
        <div className="absolute bottom-32 left-1/3 w-40 h-40 bg-white bg-opacity-5 rounded-full blur-2xl animate-pulse delay-2000"></div>
        <div className="absolute top-1/2 right-1/4 w-20 h-20 bg-white bg-opacity-5 rounded-full blur-md animate-pulse delay-500"></div>
      </div>
      
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Hero Section */}
        <div className="text-center lg:text-left space-y-6">
          <div className="flex items-center justify-center lg:justify-start gap-3 mb-6">
            <div className="bg-white bg-opacity-20 backdrop-blur-sm p-3 rounded-lg border border-white border-opacity-30">
              <Calendar className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white drop-shadow-lg">
              Pet Scheduler Pro
            </h1>
          </div>
          
          <p className="text-xl text-gray-100 drop-shadow-sm mb-8">
            The complete multi-tenant client scheduling solution for pet care businesses including grooming, veterinary, boarding, and daycare services
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-white bg-opacity-10 backdrop-blur-sm rounded-lg border border-white border-opacity-20 shadow-lg">
              <Users className="h-6 w-6 text-blue-200" />
              <div>
                <h3 className="font-semibold text-white">Multi-Tenant</h3>
                <p className="text-sm text-gray-200">Complete data isolation</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white bg-opacity-10 backdrop-blur-sm rounded-lg border border-white border-opacity-20 shadow-lg">
              <Shield className="h-6 w-6 text-green-200" />
              <div>
                <h3 className="font-semibold text-white">Secure</h3>
                <p className="text-sm text-gray-200">Role-based access control</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white bg-opacity-10 backdrop-blur-sm rounded-lg border border-white border-opacity-20 shadow-lg">
              <Calendar className="h-6 w-6 text-purple-200" />
              <div>
                <h3 className="font-semibold text-white">Scheduling</h3>
                <p className="text-sm text-gray-200">Advanced appointment system</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white bg-opacity-10 backdrop-blur-sm rounded-lg border border-white border-opacity-20 shadow-lg">
              <BarChart3 className="h-6 w-6 text-orange-200" />
              <div>
                <h3 className="font-semibold text-white">Analytics</h3>
                <p className="text-sm text-gray-200">Comprehensive reporting</p>
              </div>
            </div>
          </div>
        </div>

        {/* Login Form Section */}
        <div className="w-full max-w-2xl mx-auto">
          <Card className="shadow-2xl bg-white bg-opacity-95 backdrop-blur-sm border border-white border-opacity-50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-gray-900">
                {orgInfo ? `${orgInfo.name} Portal` : "Get Started"}
              </CardTitle>
              <CardDescription className="text-gray-600">
                {orgInfo 
                  ? `Log in to your ${orgInfo.name} account`
                  : "Access your company portal or create a new organization"
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 pb-8">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">Login to Portal</TabsTrigger>
                  <TabsTrigger value="create">Create Organization</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="space-y-4">
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                      {!orgInfo && (
                        <FormField
                          control={loginForm.control}
                          name="subdomain"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Organization Subdomain</FormLabel>
                              <FormControl>
                                <div className="flex items-center">
                                  <Input 
                                    placeholder="your-company" 
                                    {...field} 
                                    className="rounded-r-none"
                                  />
                                  <span className="bg-gray-100 px-3 py-2 text-sm text-gray-600 border border-l-0 rounded-r-md">
                                    .petschedularpro.app
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                      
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
                      
                      <FormField
                        control={loginForm.control}
                        name="turnstileToken"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Security Verification</FormLabel>
                            <FormControl>
                              <Turnstile
                                onVerify={(token) => {
                                  field.onChange(token);
                                }}
                                onError={() => {
                                  field.onChange("");
                                  toast({
                                    title: "Security verification failed",
                                    description: "Please try again",
                                    variant: "destructive",
                                  });
                                }}
                                onExpire={() => {
                                  field.onChange("");
                                }}
                                theme="auto"
                                size="normal"
                              />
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
                        ) : orgInfo ? (
                          `Login to ${orgInfo.name}`
                        ) : (
                          "Go to Organization Portal"
                        )}
                      </Button>
                    </form>
                  </Form>
                  
                  <div className="text-center text-sm text-gray-600 mt-4">
                    {orgInfo ? (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <p className="font-semibold text-blue-900">Organization Portal</p>
                        <p className="text-blue-700">{orgInfo.name}</p>
                        <p className="text-xs text-blue-600 mt-1">
                          {orgInfo.subdomain}.petschedularpro.app
                        </p>
                      </div>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
                        <p className="font-semibold text-gray-700">Organization Portal Access:</p>
                        <p className="text-xs text-gray-600 mt-1">
                          Visit your organization's subdomain: yourorg.petschedularpro.app
                        </p>
                      </div>
                    )}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <a 
                        href="/super-admin-login" 
                        className="text-xs text-gray-400 hover:text-gray-600 underline"
                      >
                        Super Admin Portal
                      </a>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="create" className="space-y-4">
                  <div className="text-center space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">Ready to get started?</h3>
                      <p className="text-gray-600">
                        Create your organization and choose the perfect plan for your business
                      </p>
                    </div>
                    
                    <Button 
                      onClick={() => navigate("/create-organization")}
                      className="w-full h-12 text-base font-semibold"
                    >
                      Create New Organization
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          <div className="text-center mt-6 text-sm text-gray-200 drop-shadow-sm">
            <p>Powered by: The Good Computer Co.</p>
          </div>
        </div>
      </div>
    </div>
  );
}