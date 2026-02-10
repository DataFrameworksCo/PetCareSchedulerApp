import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Heart, Shield, Calendar, Users, Truck } from "lucide-react";

const loginSchema = z.object({
  username: z.string().min(2, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function LoginPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [petCrateMode, setPetCrateMode] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: z.infer<typeof loginSchema> & { petCrate?: boolean }) => {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subdomain: "purrfectleapampered",
          username: data.username,
          password: data.password
        }),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Login failed");
      }
      
      const result = await response.json();
      return { ...result, petCrate: data.petCrate };
    },
    onSuccess: (data: any) => {
      if (data.petCrate) {
        toast({
          title: "Welcome!",
          description: "Signed in to Pet Crate Deliveries",
        });
        window.location.href = "/pet-crate";
      } else {
        toast({
          title: "Welcome back!",
          description: "Successfully logged in to Purrfectlea Pampered Pets",
        });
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

  const onLogin = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ ...data, petCrate: petCrateMode });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Hero Section */}
        <div className="text-center lg:text-left space-y-6">
          <div className="flex items-center justify-center lg:justify-start gap-3 mb-8">
            <div className="bg-pink-100 p-3 rounded-full">
              <Heart className="h-8 w-8 text-pink-600" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900">
              Purrfectlea Pampered Pets
            </h1>
          </div>
          
          <p className="text-xl text-gray-600 mb-8">
            Professional pet grooming and boarding management system designed for your business needs.
          </p>
          
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
              <Calendar className="h-6 w-6 text-blue-600" />
              <div>
                <h3 className="font-semibold text-gray-900">Advanced Scheduling</h3>
                <p className="text-sm text-gray-600">Complete appointment management system</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
              <Users className="h-6 w-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-gray-900">Client Management</h3>
                <p className="text-sm text-gray-600">Track pets, owners, and service history</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
              <Shield className="h-6 w-6 text-purple-600" />
              <div>
                <h3 className="font-semibold text-gray-900">Secure & Reliable</h3>
                <p className="text-sm text-gray-600">Your data is safe and always accessible</p>
              </div>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <div className="flex justify-center lg:justify-end">
          <Card className={`w-full max-w-md ${petCrateMode ? "border-amber-300 shadow-amber-100" : ""}`}>
            <CardHeader className="space-y-1">
              {petCrateMode ? (
                <>
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <div className="bg-amber-100 p-2 rounded-full">
                      <Truck className="h-5 w-5 text-amber-600" />
                    </div>
                    <CardTitle className="text-2xl text-center text-amber-800">Pet Crate Deliveries</CardTitle>
                  </div>
                  <CardDescription className="text-center">
                    Sign in to log your delivery & pickup mileage
                  </CardDescription>
                </>
              ) : (
                <>
                  <CardTitle className="text-2xl text-center">Welcome Back</CardTitle>
                  <CardDescription className="text-center">
                    Sign in to your Purrfectlea Pampered Pets account
                  </CardDescription>
                </>
              )}
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onLogin)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter your username" 
                            {...field} 
                            autoComplete="username"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="Enter your password" 
                            {...field}
                            autoComplete="current-password"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className={`w-full ${petCrateMode ? "bg-amber-600 hover:bg-amber-700" : ""}`}
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending 
                      ? "Signing in..." 
                      : petCrateMode 
                        ? "Sign In to Pet Crate" 
                        : "Sign In"
                    }
                  </Button>
                </form>
              </Form>
              
              <div className="mt-4">
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">or</span>
                  </div>
                </div>
                
                {petCrateMode ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setPetCrateMode(false)}
                  >
                    <Heart className="h-4 w-4 mr-2 text-pink-600" />
                    Sign In to Main App
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                    onClick={() => setPetCrateMode(true)}
                  >
                    <Truck className="h-4 w-4 mr-2" />
                    Sign In to Pet Crate Deliveries
                  </Button>
                )}
              </div>

              <div className="mt-4 text-center">
                <p className="text-sm text-gray-600">
                  New to PetCare Pro?{" "}
                  <Link href="/create-organization" className="text-blue-600 hover:text-blue-800 font-medium">
                    Create an Organization
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Footer */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
        <p className="text-sm text-gray-500">Powered by: The Good Computer Co.</p>
      </div>
    </div>
  );
}