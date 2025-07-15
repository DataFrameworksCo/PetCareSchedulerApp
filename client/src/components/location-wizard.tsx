import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Phone, Mail, CheckCircle, ArrowRight, ArrowLeft, Sparkles, Building2, Clock, Users } from "lucide-react";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { insertLocationSchema, type InsertLocation } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const locationFormSchema = insertLocationSchema.omit({ organizationId: true });

interface LocationWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location?: any;
  onComplete?: () => void;
}

const WIZARD_STEPS = [
  {
    id: 'basics',
    title: 'Basic Information',
    description: 'Let\'s start with the essentials about your location',
    icon: Building2,
    fields: ['name', 'address']
  },
  {
    id: 'contact',
    title: 'Contact Details',
    description: 'How can clients reach this location?',
    icon: Phone,
    fields: ['phone', 'email']
  },
  {
    id: 'confirmation',
    title: 'Review & Confirm',
    description: 'Everything looks great! Let\'s finalize your location',
    icon: CheckCircle,
    fields: []
  }
];

export default function LocationWizard({ open, onOpenChange, location, onComplete }: LocationWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof locationFormSchema>>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: {
      name: location?.name || "",
      address: location?.address || "",
      phone: location?.phone || "",
      email: location?.email || "",
      isActive: location?.isActive ?? true,
    },
  });

  const createLocationMutation = useMutation({
    mutationFn: (data: z.infer<typeof locationFormSchema>) => 
      apiRequest("POST", "/api/locations", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({
        title: "Success! 🎉",
        description: "Your new location has been created successfully",
      });
      onComplete?.();
      onOpenChange(false);
      handleReset();
    },
    onError: (error) => {
      toast({
        title: "Oops! Something went wrong",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateLocationMutation = useMutation({
    mutationFn: (data: z.infer<typeof locationFormSchema>) =>
      apiRequest("PUT", `/api/locations/${location.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({
        title: "Success! ✨",
        description: "Your location has been updated successfully",
      });
      onComplete?.();
      onOpenChange(false);
      handleReset();
    },
    onError: (error) => {
      toast({
        title: "Oops! Something went wrong",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    const currentStepData = WIZARD_STEPS[currentStep];
    
    if (currentStepData.fields.length > 0) {
      // Validate current step fields
      const fieldsToValidate = currentStepData.fields as (keyof z.infer<typeof locationFormSchema>)[];
      const isValid = fieldsToValidate.every(field => {
        const value = form.getValues(field);
        return value && value.toString().trim() !== '';
      });

      if (!isValid) {
        toast({
          title: "Hold on! 📝",
          description: "Please fill in all required fields before continuing",
          variant: "destructive",
        });
        return;
      }
    }

    if (currentStep < WIZARD_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    form.reset();
  };

  const onSubmit = (data: z.infer<typeof locationFormSchema>) => {
    if (location) {
      updateLocationMutation.mutate(data);
    } else {
      createLocationMutation.mutate(data);
    }
  };

  const progress = ((currentStep + 1) / WIZARD_STEPS.length) * 100;
  const currentStepData = WIZARD_STEPS[currentStep];
  const CurrentIcon = currentStepData.icon;

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Basics
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Tell us about your location</h3>
              <p className="text-gray-600 text-sm">We'll need some basic information to get started</p>
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Location Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Main Location, Downtown Branch"
                      {...field}
                      className="text-sm"
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    This name will appear on appointments and reports
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Address *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="123 Main Street, City, State 12345"
                      {...field}
                      className="text-sm resize-none"
                      rows={3}
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    Full address including city, state, and zip code
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 1: // Contact
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Phone className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">How can clients reach you?</h3>
              <p className="text-gray-600 text-sm">Add contact information for this location</p>
            </div>

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Phone Number *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="(555) 123-4567"
                      {...field}
                      className="text-sm"
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    Main phone number for this location
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Email Address *</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="location@yourcompany.com"
                      {...field}
                      className="text-sm"
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    Email address for this location
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 2: // Confirmation
        const formData = form.getValues();
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to {location ? 'update' : 'create'} your location?</h3>
              <p className="text-gray-600 text-sm">Please review the information below</p>
            </div>

            <Card className="border-2 border-dashed border-gray-200">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Building2 className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">{formData.name}</p>
                      <p className="text-sm text-gray-600">{formData.address}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <p className="text-sm text-gray-600">{formData.phone}</p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-gray-400" />
                    <p className="text-sm text-gray-600">{formData.email}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <p className="text-sm font-medium text-blue-900">What happens next?</p>
              </div>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Your location will be available for appointment scheduling</li>
                <li>• Staff can select this location when creating appointments</li>
                <li>• Location details will appear on invoices and reports</li>
              </ul>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            {location ? 'Update Location' : 'Create New Location'}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">
                Step {currentStep + 1} of {WIZARD_STEPS.length}
              </span>
              <Badge variant="secondary" className="text-xs">
                {Math.round(progress)}% Complete
              </Badge>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Step Indicators */}
          <div className="flex justify-between mb-6">
            {WIZARD_STEPS.map((step, index) => {
              const StepIcon = step.icon;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;
              
              return (
                <div key={step.id} className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${
                    isCompleted 
                      ? 'bg-green-100 text-green-600' 
                      : isActive 
                        ? 'bg-blue-100 text-blue-600' 
                        : 'bg-gray-100 text-gray-400'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <StepIcon className="w-5 h-5" />
                    )}
                  </div>
                  <span className={`text-xs font-medium ${
                    isActive ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Step Content */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {renderStepContent()}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentStep === 0}
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </Button>

                {currentStep < WIZARD_STEPS.length - 1 ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    className="flex items-center gap-2"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={createLocationMutation.isPending || updateLocationMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    {createLocationMutation.isPending || updateLocationMutation.isPending ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {location ? 'Updating...' : 'Creating...'}
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        {location ? 'Update Location' : 'Create Location'}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}