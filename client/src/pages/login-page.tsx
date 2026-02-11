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
import { Heart, Shield, Calendar, Users, Truck, PawPrint } from "lucide-react";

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
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="text-center lg:text-left space-y-6 px-2">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-600 rounded-2xl flex items-center justify-center shadow-lg shadow-pink-200">
              <PawPrint className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              Purrfectlea Pampered Pets
            </h1>
          </div>
          
          <p className="text-lg text-slate-500 max-w-md mx-auto lg:mx-0 leading-relaxed">
            Professional pet grooming and boarding management designed for your business.
          </p>
          
          <div className="space-y-3 max-w-md mx-auto lg:mx-0">
            <div className="flex items-center gap-4 p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Advanced Scheduling</h3>
                <p className="text-xs text-slate-500">Complete appointment management system</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
                <Users className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Client Management</h3>
                <p className="text-xs text-slate-500">Track pets, owners, and service history</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Secure & Reliable</h3>
                <p className="text-xs text-slate-500">Your data is safe and always accessible</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <Card className={`w-full max-w-md shadow-xl border-0 transition-all duration-300 ${petCrateMode ? "ring-2 ring-amber-300 shadow-amber-100/50" : "shadow-slate-200/50"}`}>
            <CardHeader className="space-y-1 pb-4">
              {petCrateMode ? (
                <div className="text-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-200">
                    <Truck className="h-7 w-7 text-white" />
                  </div>
                  <CardTitle className="text-2xl text-amber-800">Pet Crate Deliveries</CardTitle>
                  <CardDescription className="mt-1">
                    Sign in to log your delivery & pickup mileage
                  </CardDescription>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-blue-200">
                    <PawPrint className="h-7 w-7 text-white" />
                  </div>
                  <CardTitle className="text-2xl">Welcome Back</CardTitle>
                  <CardDescription className="mt-1">
                    Sign in to your Purrfectlea Pampered Pets account
                  </CardDescription>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onLogin)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Username</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter your username" 
                            {...field} 
                            autoComplete="username"
                            className="h-11"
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
                        <FormLabel className="text-slate-700">Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="Enter your password" 
                            {...field}
                            autoComplete="current-password"
                            className="h-11"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className={`w-full h-11 font-semibold transition-all duration-200 ${petCrateMode ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-200" : "bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-blue-200"} shadow-lg`}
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
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-slate-400 font-medium">or</span>
                </div>
              </div>
              
              {petCrateMode ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 border-slate-200 hover:bg-slate-50 transition-all duration-200"
                  onClick={() => setPetCrateMode(false)}
                >
                  <PawPrint className="h-4 w-4 mr-2 text-blue-600" />
                  Sign In to Main App
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 border-amber-200 text-amber-700 hover:bg-amber-50 hover:border-amber-300 transition-all duration-200"
                  onClick={() => setPetCrateMode(true)}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Sign In to Pet Crate Deliveries
                </Button>
              )}

              <div className="text-center pt-1">
                <p className="text-sm text-slate-500">
                  New to PetCare Pro?{" "}
                  <Link href="/create-organization" className="text-blue-600 hover:text-blue-700 font-semibold transition-colors">
                    Create an Organization
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
        <p className="text-xs text-slate-400">Powered by: The Good Computer Co.</p>
      </div>
    </div>
  );
}
