import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { strongPasswordSchema } from "@shared/schema";
import { 
  Building, 
  Users, 
  Star,
  Crown,
  Check,
  ArrowLeft,
  Calendar,
  Shield,
  BarChart3,
  Zap,
  Clock,
  Mail,
  Phone,
  MapPin,
  Settings,
  FileText,
  Bell,
  Globe,
  Palette,
  Tag
} from "lucide-react";

const createOrgSchema = z.object({
  organizationName: z.string().min(2, "Organization name must be at least 2 characters"),
  organizationSubdomain: z.string().min(2, "Organization subdomain must be at least 2 characters").regex(/^[a-z0-9-]+$/, "Subdomain must contain only lowercase letters, numbers, and hyphens"),
  industryType: z.enum(["grooming", "veterinary", "boarding", "daycare", "all"]),
  adminUsername: z.string().min(3, "Username must be at least 3 characters"),
  adminPassword: strongPasswordSchema,
  subscriptionPlan: z.enum(["free", "silver", "gold"]),
  billingCycle: z.enum(["monthly", "yearly"]),
});

const subscriptionPlans = [
  {
    id: "free",
    name: "Free",
    icon: Users,
    monthlyPrice: 0,
    yearlyPrice: 0,
    color: "text-green-600",
    bgColor: "bg-green-100",
    borderColor: "border-green-500",
    features: [
      "Up to 5 users",
      "Up to 100 clients",
      "Basic appointment scheduling",
      "Basic reporting",
      "Email support"
    ]
  },
  {
    id: "silver",
    name: "Silver",
    icon: Star,
    monthlyPrice: 59.99,
    yearlyPrice: 199,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    borderColor: "border-blue-500",
    features: [
      "Up to 20 users",
      "Up to 500 clients",
      "Advanced appointment scheduling",
      "Custom reporting & analytics",
      "Priority email support",
      "Multi-location support",
      "Custom forms builder",
      "Advanced notifications"
    ]
  },
  {
    id: "gold",
    name: "Gold",
    icon: Crown,
    monthlyPrice: 79.99,
    yearlyPrice: 399,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
    borderColor: "border-yellow-500",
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
    ]
  }
];

const industryTypes = [
  { value: "grooming", label: "Pet Grooming" },
  { value: "veterinary", label: "Veterinary Clinic" },
  { value: "boarding", label: "Pet Boarding" },
  { value: "daycare", label: "Pet Daycare" },
  { value: "all", label: "All Services" }
];

export default function CreateOrganization() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof createOrgSchema>>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: {
      organizationName: "",
      organizationSubdomain: "",
      industryType: "all",
      adminUsername: "",
      adminPassword: "",
      subscriptionPlan: "free",
      billingCycle: "monthly",
    },
  });

  const watchedPlan = form.watch("subscriptionPlan");
  const watchedCycle = form.watch("billingCycle");

  const createOrgMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createOrgSchema>) => {
      // Map form fields to API fields
      const apiData = {
        name: data.organizationName,
        subdomain: data.organizationSubdomain,
        industry: data.industryType,
        adminUsername: data.adminUsername,
        adminPassword: data.adminPassword,
        subscriptionPlan: data.subscriptionPlan,
        billingCycle: data.billingCycle,
      };
      const response = await apiRequest("POST", "/api/organizations", apiData);
      return response.json();
    },
    onSuccess: (result) => {
      toast({
        title: "Organization created successfully!",
        description: `Welcome to ${result.organization.name}`,
      });
      setLocation("/");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create organization",
        description: error.message || "An error occurred while creating the organization",
        variant: "destructive",
      });
    },
  });

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  const handleNameChange = (name: string) => {
    form.setValue("organizationName", name);
    const subdomain = generateSlug(name);
    form.setValue("organizationSubdomain", subdomain);
  };

  const getPrice = (plan: typeof subscriptionPlans[0]) => {
    if (plan.id === "free") return "Free";
    const price = watchedCycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
    return `$${price}${watchedCycle === "yearly" ? "/year" : "/month"}`;
  };

  const getSavings = (plan: typeof subscriptionPlans[0]) => {
    if (plan.id === "free" || watchedCycle === "monthly") return null;
    const monthlyCost = plan.monthlyPrice * 12;
    const yearlyCost = plan.yearlyPrice;
    const savings = monthlyCost - yearlyCost;
    return `Save $${savings}`;
  };

  const onSubmit = (data: z.infer<typeof createOrgSchema>) => {
    if (data.subscriptionPlan === "free") {
      createOrgMutation.mutate(data);
    } else {
      // For paid plans, simulate Square payment processing
      handleSquarePayment(data);
    }
  };

  const handleSquarePayment = async (data: z.infer<typeof createOrgSchema>) => {
    try {
      // Simulate Square payment processing
      toast({
        title: "Processing payment...",
        description: "Please wait while we process your payment",
      });

      // Simulate payment delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Simulate successful payment and create organization
      createOrgMutation.mutate(data);
    } catch (error) {
      toast({
        title: "Payment failed",
        description: "There was an error processing your payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Pet Scheduler Pro
              </h1>
            </div>
            <Button
              variant="outline"
              onClick={() => setLocation("/")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Login
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Page Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Create Your Organization
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              Set up your pet care business in minutes
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Organization Setup Form */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    Organization Details
                  </CardTitle>
                  <CardDescription>
                    Tell us about your business
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="organizationName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Organization Name</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="ABC Pet Grooming" 
                                  {...field}
                                  onChange={(e) => handleNameChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="organizationSubdomain"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Organization Subdomain</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="abc-pet-grooming" 
                                  {...field}
                                  className="lowercase"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="industryType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Industry Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select your industry" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {industryTypes.map((type) => (
                                  <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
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
                          control={form.control}
                          name="adminPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Admin Password</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="Choose a strong password" {...field} />
                              </FormControl>
                              <div className="text-xs text-gray-500 mt-1">
                                Password must have at least 12 characters with uppercase letter and special character
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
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
                            : `Continue to Payment • ${getPrice(subscriptionPlans.find(p => p.id === watchedPlan)!)}`
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </div>

            {/* Plan Selection */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Choose Your Plan
                  </CardTitle>
                  <CardDescription>
                    Select the perfect plan for your business
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Billing Cycle Toggle */}
                    <div className="flex items-center justify-center">
                      <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => form.setValue("billingCycle", "monthly")}
                          className={`px-3 py-1 rounded text-sm font-medium transition-all ${
                            watchedCycle === "monthly" 
                              ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm" 
                              : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                          }`}
                        >
                          Monthly
                        </button>
                        <button
                          type="button"
                          onClick={() => form.setValue("billingCycle", "yearly")}
                          className={`px-3 py-1 rounded text-sm font-medium transition-all ${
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

                    {/* Plan Cards */}
                    <div className="space-y-3">
                      {subscriptionPlans.map((plan) => {
                        const Icon = plan.icon;
                        const isSelected = watchedPlan === plan.id;
                        const savings = getSavings(plan);
                        
                        return (
                          <div
                            key={plan.id}
                            onClick={() => form.setValue("subscriptionPlan", plan.id as any)}
                            className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-md ${
                              isSelected 
                                ? `${plan.borderColor} ${plan.bgColor} shadow-md` 
                                : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                            }`}
                          >
                            {savings && (
                              <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-semibold px-2 py-1 rounded-full">
                                {savings}
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${plan.bgColor}`}>
                                  <Icon className={`h-5 w-5 ${plan.color}`} />
                                </div>
                                <div>
                                  <h4 className="font-bold">{plan.name}</h4>
                                  <p className="text-sm font-medium">{getPrice(plan)}</p>
                                </div>
                              </div>
                              {isSelected && (
                                <div className="bg-green-500 text-white rounded-full p-1">
                                  <Check className="h-4 w-4" />
                                </div>
                              )}
                            </div>

                            <ul className="space-y-1 text-xs">
                              {plan.features.slice(0, 4).map((feature, idx) => (
                                <li key={idx} className="flex items-center gap-2">
                                  <Check className="h-3 w-3 text-green-500 flex-shrink-0" />
                                  <span>{feature}</span>
                                </li>
                              ))}
                              {plan.features.length > 4 && (
                                <li className="text-gray-500 text-xs">
                                  +{plan.features.length - 4} more features
                                </li>
                              )}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white dark:bg-gray-900 border-t mt-16">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-sm text-gray-600 dark:text-gray-400">
            <p>Powered by: The Good Computer Co.</p>
          </div>
        </div>
      </div>
    </div>
  );
}