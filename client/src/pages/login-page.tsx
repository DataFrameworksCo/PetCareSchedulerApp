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
import { Building, Shield, Users, Calendar, BarChart3, ChevronDown, Check, Star, Crown } from "lucide-react";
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
  subscriptionPlan: z.enum(["free", "silver", "gold"]).default("free"),
  billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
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
      subscriptionPlan: "free",
      billingCycle: "monthly",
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
        loginForm.setValue("organizationSlug", createOrgForm.getValues().slug);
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
      loginForm.setValue("organizationSlug", result.organization.slug);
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
        <div className="w-full max-w-2xl mx-auto">
          <Card className="shadow-xl">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">Get Started</CardTitle>
              <CardDescription>
                Access your company portal or create a new organization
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

                      {/* Subscription Plan Selection */}
                      <div className="space-y-6">
                        <div className="text-center">
                          <h3 className="text-xl font-semibold mb-2">Choose Your Plan</h3>
                          <p className="text-gray-600 dark:text-gray-400 text-sm">
                            Start with the perfect plan for your business needs
                          </p>
                        </div>

                        <div className="flex items-center justify-center">
                          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => createOrgForm.setValue("billingCycle", "monthly")}
                              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                watchedCycle === "monthly" 
                                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm" 
                                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                              }`}
                            >
                              Monthly
                            </button>
                            <button
                              type="button"
                              onClick={() => createOrgForm.setValue("billingCycle", "yearly")}
                              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                watchedCycle === "yearly" 
                                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm" 
                                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                              }`}
                            >
                              Yearly
                              <span className="ml-1 text-xs text-green-600 dark:text-green-400">Save 20%</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {subscriptionPlans.map((plan) => {
                            const Icon = plan.icon;
                            const isSelected = watchedPlan === plan.id;
                            const savings = getSavings(plan);
                            
                            return (
                              <div
                                key={plan.id}
                                onClick={() => createOrgForm.setValue("subscriptionPlan", plan.id as any)}
                                className={`relative cursor-pointer rounded-xl border-2 p-6 transition-all hover:shadow-lg ${
                                  isSelected 
                                    ? `${plan.borderColor} ${plan.bgColor} shadow-lg` 
                                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                                }`}
                              >
                                {savings && (
                                  <div className="absolute -top-3 -right-3 bg-green-500 text-white text-xs font-semibold px-3 py-1 rounded-full">
                                    {savings}
                                  </div>
                                )}
                                
                                <div className="text-center mb-4">
                                  <div className={`inline-flex p-3 rounded-full ${plan.bgColor} mb-3`}>
                                    <Icon className={`h-6 w-6 ${plan.color}`} />
                                  </div>
                                  <h4 className="font-bold text-lg">{plan.name}</h4>
                                  <div className="mt-2">
                                    <span className="text-2xl font-bold">{getPrice(plan)}</span>
                                    {plan.id !== "free" && (
                                      <span className="text-gray-500 dark:text-gray-400 text-sm">
                                        /{watchedCycle === "monthly" ? "month" : "year"}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <ul className="space-y-3 text-sm">
                                  {plan.features.map((feature, idx) => (
                                    <li key={idx} className="flex items-start gap-3">
                                      <Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                                      <span>{feature}</span>
                                    </li>
                                  ))}
                                </ul>

                                {isSelected && (
                                  <div className="absolute top-4 right-4">
                                    <div className="bg-green-500 text-white rounded-full p-1">
                                      <Check className="h-4 w-4" />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      
                      <Button 
                        type="submit" 
                        className="w-full h-12 text-base font-semibold" 
                        disabled={createOrgMutation.isPending}
                      >
                        {createOrgMutation.isPending ? (
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-5 h-5 bg-white rounded-full flex items-center justify-center animate-bounce">
                              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                            </div>
                            Creating Organization...
                          </div>
                        ) : (
                          watchedPlan === "free" 
                            ? "Create Free Organization" 
                            : `Continue to Payment • ${getPrice(subscriptionPlans.find(p => p.id === watchedPlan) || subscriptionPlans[0])}`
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