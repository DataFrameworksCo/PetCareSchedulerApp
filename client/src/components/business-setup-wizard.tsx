import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Building2, Phone, Mail, CheckCircle, ArrowRight, ArrowLeft, Sparkles, MapPin, Clock, Users, Settings, Calendar, Info, SkipForward } from "lucide-react";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const businessSetupSchema = z.object({
  businessName: z.string().min(1, "Business name is required"),
  businessPhone: z.string().optional(),
  businessEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  businessAddress: z.string().optional(),
  businessDescription: z.string().optional(),
  defaultAppointmentDuration: z.string().optional(),
  weekendScheduling: z.boolean().default(true),
  autoConfirmAppointments: z.boolean().default(false),
  requireClientConfirmation: z.boolean().default(true),
  serviceTypes: z.array(z.string()).min(1, "At least one service type is required"),
  timeZone: z.string().default("America/New_York"),
});

interface BusinessSetupWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: () => void;
}

const WIZARD_STEPS = [
  {
    id: 'business-info',
    title: 'Business Information',
    description: 'Tell us about your business',
    icon: Building2,
    fields: ['businessName']
  },
  {
    id: 'contact-details',
    title: 'Contact Information',
    description: 'How can clients reach you?',
    icon: Phone,
    fields: ['businessPhone', 'businessEmail', 'businessAddress']
  },
  {
    id: 'scheduling-preferences',
    title: 'Scheduling Settings',
    description: 'Configure your appointment preferences',
    icon: Calendar,
    fields: ['defaultAppointmentDuration', 'weekendScheduling', 'autoConfirmAppointments']
  },
  {
    id: 'final-touches',
    title: 'Final Configuration',
    description: 'Complete your setup',
    icon: Settings,
    fields: ['requireClientConfirmation', 'serviceTypes', 'timeZone']
  },
  {
    id: 'confirmation',
    title: 'All Set!',
    description: 'Review and complete your setup',
    icon: CheckCircle,
    fields: []
  }
];

export default function BusinessSetupWizard({ open, onOpenChange, onComplete }: BusinessSetupWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof businessSetupSchema>>({
    resolver: zodResolver(businessSetupSchema),
    defaultValues: {
      businessName: "",
      businessPhone: "",
      businessEmail: "",
      businessAddress: "",
      businessDescription: "",
      defaultAppointmentDuration: "60",
      weekendScheduling: true,
      autoConfirmAppointments: false,
      requireClientConfirmation: true,
      serviceTypes: ["grooming"],
      timeZone: "America/New_York",
    },
  });

  const saveBusinessSetupMutation = useMutation({
    mutationFn: async (data: z.infer<typeof businessSetupSchema>) => {
      // Save business settings
      await apiRequest("PUT", "/api/business-settings", data);
      
      // Create default location if none exists
      const locationsResponse = await apiRequest("GET", "/api/locations");
      const locations = await locationsResponse.json();
      
      if (locations.length === 0) {
        await apiRequest("POST", "/api/locations", {
          name: "Main Location",
          address: data.businessAddress || "",
          phone: data.businessPhone || "",
          email: data.businessEmail || "",
          isActive: true,
        });
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({
        title: "Success! 🎉",
        description: "Your business setup has been completed successfully",
      });
      onComplete?.();
      onOpenChange(false);
      handleReset();
    },
    onError: (error) => {
      toast({
        title: "Setup Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    const currentStepData = WIZARD_STEPS[currentStep];
    
    if (currentStepData.fields.length > 0) {
      // Only validate required fields
      const requiredFields = currentStepData.fields.filter(field => 
        field === 'businessName' // Only business name is truly required
      );
      
      if (requiredFields.length > 0) {
        const isValid = requiredFields.every(field => {
          const value = form.getValues(field as keyof z.infer<typeof businessSetupSchema>);
          return value && value.toString().trim() !== '';
        });

        if (!isValid) {
          toast({
            title: "Required Field Missing",
            description: "Please fill in the business name to continue",
            variant: "destructive",
          });
          return;
        }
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

  const handleSkip = () => {
    if (currentStep < WIZARD_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    form.reset();
  };

  const onSubmit = (data: z.infer<typeof businessSetupSchema>) => {
    saveBusinessSetupMutation.mutate(data);
  };

  const progress = ((currentStep + 1) / WIZARD_STEPS.length) * 100;
  const currentStepData = WIZARD_STEPS[currentStep];
  const CurrentIcon = currentStepData.icon;

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Business Info
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Tell us about your business</h3>
              <p className="text-gray-600 text-sm">Let's start with the basics</p>
            </div>

            <FormField
              control={form.control}
              name="businessName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Business Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Happy Paws Grooming"
                      {...field}
                      className="text-sm"
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    This will appear on appointments and invoices
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="businessDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Business Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Tell your clients about your services..."
                      {...field}
                      className="text-sm resize-none"
                      rows={3}
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    This helps clients understand your services
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 1: // Contact Details
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Phone className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">How can clients reach you?</h3>
              <p className="text-gray-600 text-sm">Add your contact information (all optional)</p>
            </div>

            <FormField
              control={form.control}
              name="businessPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Phone Number</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="(555) 123-4567"
                      {...field}
                      className="text-sm"
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    Main business phone number
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="businessEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Email Address</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="info@yourcompany.com"
                      {...field}
                      className="text-sm"
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    Business email for customer communication
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="businessAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Business Address</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="123 Main Street, City, State 12345"
                      {...field}
                      className="text-sm resize-none"
                      rows={3}
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-gray-500">
                    Full business address
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 2: // Scheduling Settings
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Configure your scheduling</h3>
              <p className="text-gray-600 text-sm">Set up your appointment preferences</p>
            </div>

            <FormField
              control={form.control}
              name="defaultAppointmentDuration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Default Appointment Duration</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select duration" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="90">1.5 hours</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-xs text-gray-500">
                    How long should appointments be by default?
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="weekendScheduling"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Weekend Appointments</FormLabel>
                    <FormDescription>
                      Allow clients to book appointments on weekends
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="autoConfirmAppointments"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Auto-confirm Appointments</FormLabel>
                    <FormDescription>
                      Automatically confirm new appointments without manual review
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        );

      case 3: // Final Configuration
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Settings className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Final configuration</h3>
              <p className="text-gray-600 text-sm">Complete your business setup</p>
            </div>

            <FormField
              control={form.control}
              name="serviceTypes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Services Offered</FormLabel>
                  <FormDescription className="text-xs text-gray-500 mb-3">
                    Select all services your business offers
                  </FormDescription>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "grooming", label: "Pet Grooming" },
                      { value: "boarding", label: "Pet Boarding" },
                      { value: "veterinary", label: "Veterinary Care" },
                      { value: "daycare", label: "Pet Daycare" },
                      { value: "training", label: "Pet Training" },
                      { value: "other", label: "Other Services" },
                    ].map((service) => (
                      <div key={service.value} className="flex items-center space-x-2">
                        <Checkbox
                          id={service.value}
                          checked={field.value?.includes(service.value)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              field.onChange([...field.value, service.value]);
                            } else {
                              field.onChange(field.value?.filter((v) => v !== service.value));
                            }
                          }}
                        />
                        <label
                          htmlFor={service.value}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {service.label}
                        </label>
                      </div>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="timeZone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">Time Zone</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select time zone" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="America/New_York">Eastern Time</SelectItem>
                      <SelectItem value="America/Chicago">Central Time</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                      <SelectItem value="America/Anchorage">Alaska Time</SelectItem>
                      <SelectItem value="Pacific/Honolulu">Hawaii Time</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-xs text-gray-500">
                    Your business time zone for scheduling
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="requireClientConfirmation"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Require Client Confirmation</FormLabel>
                    <FormDescription>
                      Require clients to confirm their appointments
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        );

      case 4: // Confirmation
        const formData = form.getValues();
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">You're all set!</h3>
              <p className="text-gray-600 text-sm">Review your business setup below</p>
            </div>

            <Card className="border-2 border-dashed border-gray-200">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Building2 className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">{formData.businessName}</p>
                      {formData.businessDescription && (
                        <p className="text-sm text-gray-600">{formData.businessDescription}</p>
                      )}
                    </div>
                  </div>
                  
                  {formData.businessPhone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-gray-400" />
                      <p className="text-sm text-gray-600">{formData.businessPhone}</p>
                    </div>
                  )}
                  
                  {formData.businessEmail && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-gray-400" />
                      <p className="text-sm text-gray-600">{formData.businessEmail}</p>
                    </div>
                  )}
                  
                  {formData.businessAddress && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                      <p className="text-sm text-gray-600">{formData.businessAddress}</p>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <p className="text-sm text-gray-600">
                      Default appointment: {formData.defaultAppointmentDuration} minutes
                    </p>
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
                <li>• Your business settings will be saved</li>
                <li>• A main location will be created automatically</li>
                <li>• You can start booking appointments immediately</li>
                <li>• You can modify these settings anytime in Settings</li>
              </ul>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isCurrentStepOptional = currentStep !== 0 && currentStep !== 4; // Only business name is required

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            Business Setup Wizard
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
                  <span className={`text-xs font-medium text-center ${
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

                <div className="flex items-center gap-2">
                  {isCurrentStepOptional && currentStep < WIZARD_STEPS.length - 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleSkip}
                      className="flex items-center gap-2"
                    >
                      <SkipForward className="w-4 h-4" />
                      Skip
                    </Button>
                  )}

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
                      disabled={saveBusinessSetupMutation.isPending}
                      className="flex items-center gap-2"
                    >
                      {saveBusinessSetupMutation.isPending ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Setting up...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Complete Setup
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}