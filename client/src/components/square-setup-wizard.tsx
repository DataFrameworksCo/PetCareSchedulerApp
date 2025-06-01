import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ExternalLink, 
  CheckCircle, 
  AlertCircle, 
  Copy,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SquareSetupWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SquareSetupWizard({ open, onOpenChange }: SquareSetupWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [credentials, setCredentials] = useState({
    applicationId: "",
    accessToken: "",
    locationId: "",
    environment: "sandbox" as "sandbox" | "production"
  });
  const [showTokens, setShowTokens] = useState(false);
  const { toast } = useToast();

  const testConnectionMutation = useMutation({
    mutationFn: async (creds: typeof credentials) => {
      return apiRequest("POST", "/api/square/test-connection", creds);
    },
    onSuccess: () => {
      toast({
        title: "Connection Successful",
        description: "Square integration has been configured successfully.",
      });
      setCurrentStep(3);
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect to Square. Please check your credentials.",
        variant: "destructive",
      });
    },
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (creds: typeof credentials) => {
      return apiRequest("POST", "/api/square/configure", creds);
    },
    onSuccess: () => {
      toast({
        title: "Square Configured",
        description: "Square integration is now active for your business.",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Configuration Failed",
        description: error.message || "Failed to save Square configuration.",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Text copied to clipboard.",
    });
  };

  const steps = [
    {
      title: "Create Square Developer Account",
      description: "Set up your Square developer account to get API credentials"
    },
    {
      title: "Get API Credentials",
      description: "Obtain your application ID, access token, and location ID"
    },
    {
      title: "Configure Integration",
      description: "Enter your credentials and test the connection"
    },
    {
      title: "Complete Setup",
      description: "Finalize your Square integration"
    }
  ];

  const renderStep0 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Create Your Square Developer Account</h3>
        <p className="text-slate-600 mb-6">
          You'll need a Square Developer account to get the API credentials for payment processing.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span>Step 1: Sign Up for Square Developer</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="list-decimal list-inside space-y-3 text-sm">
            <li>Go to the Square Developer Dashboard</li>
            <li>Click "Sign Up" if you don't have an account, or "Sign In" if you do</li>
            <li>Complete the account setup process</li>
            <li>Verify your email address</li>
          </ol>
          
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => window.open('https://developer.squareup.com/', '_blank')}
          >
            <ExternalLink size={16} className="mr-2" />
            Open Square Developer Dashboard
          </Button>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button onClick={() => setCurrentStep(1)}>
          Next: Get Credentials
          <ArrowRight size={16} className="ml-2" />
        </Button>
      </div>
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Get Your API Credentials</h3>
        <p className="text-slate-600 mb-6">
          Follow these steps to get your Square API credentials from the developer dashboard.
        </p>
      </div>

      <Tabs defaultValue="sandbox" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sandbox">Sandbox (Testing)</TabsTrigger>
          <TabsTrigger value="production">Production (Live)</TabsTrigger>
        </TabsList>
        
        <TabsContent value="sandbox" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Badge variant="secondary">Sandbox</Badge>
                Testing Environment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal list-inside space-y-3 text-sm">
                <li>In the Square Developer Dashboard, create a new application</li>
                <li>Go to the "Sandbox" tab in your application</li>
                <li>Copy the <strong>Sandbox Application ID</strong></li>
                <li>Copy the <strong>Sandbox Access Token</strong></li>
                <li>Go to "Locations" and copy your <strong>Sandbox Location ID</strong></li>
              </ol>
              
              <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="text-amber-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">Sandbox Mode</p>
                    <p className="text-xs text-amber-700">
                      Use sandbox for testing. No real money will be processed.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="production" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Badge variant="destructive">Production</Badge>
                Live Environment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal list-inside space-y-3 text-sm">
                <li>In the Square Developer Dashboard, go to your application</li>
                <li>Go to the "Production" tab</li>
                <li>Copy the <strong>Production Application ID</strong></li>
                <li>Copy the <strong>Production Access Token</strong></li>
                <li>Go to "Locations" and copy your <strong>Production Location ID</strong></li>
              </ol>
              
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="text-red-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-800">Production Mode</p>
                    <p className="text-xs text-red-700">
                      This will process real payments. Make sure your business is ready.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(0)}>
          <ArrowLeft size={16} className="mr-2" />
          Back
        </Button>
        <Button onClick={() => setCurrentStep(2)}>
          Next: Configure
          <ArrowRight size={16} className="ml-2" />
        </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Configure Your Square Integration</h3>
        <p className="text-slate-600 mb-6">
          Enter your Square API credentials to connect your payment processing.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="environment">Environment</Label>
          <div className="flex gap-2 mt-1">
            <Button
              variant={credentials.environment === "sandbox" ? "default" : "outline"}
              size="sm"
              onClick={() => setCredentials(prev => ({ ...prev, environment: "sandbox" }))}
            >
              Sandbox
            </Button>
            <Button
              variant={credentials.environment === "production" ? "default" : "outline"}
              size="sm"
              onClick={() => setCredentials(prev => ({ ...prev, environment: "production" }))}
            >
              Production
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="applicationId">Application ID</Label>
          <div className="flex gap-2 mt-1">
            <Input
              id="applicationId"
              placeholder="sandbox-sq0idb-..."
              value={credentials.applicationId}
              onChange={(e) => setCredentials(prev => ({ ...prev, applicationId: e.target.value }))}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(credentials.applicationId)}
            >
              <Copy size={16} />
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="accessToken">Access Token</Label>
          <div className="flex gap-2 mt-1">
            <Input
              id="accessToken"
              type={showTokens ? "text" : "password"}
              placeholder="EAAAE..."
              value={credentials.accessToken}
              onChange={(e) => setCredentials(prev => ({ ...prev, accessToken: e.target.value }))}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTokens(!showTokens)}
            >
              {showTokens ? <EyeOff size={16} /> : <Eye size={16} />}
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="locationId">Location ID</Label>
          <div className="flex gap-2 mt-1">
            <Input
              id="locationId"
              placeholder="L..."
              value={credentials.locationId}
              onChange={(e) => setCredentials(prev => ({ ...prev, locationId: e.target.value }))}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(credentials.locationId)}
            >
              <Copy size={16} />
            </Button>
          </div>
        </div>
      </div>

      <Button
        onClick={() => testConnectionMutation.mutate(credentials)}
        disabled={!credentials.applicationId || !credentials.accessToken || !credentials.locationId || testConnectionMutation.isPending}
        className="w-full"
      >
        {testConnectionMutation.isPending ? "Testing Connection..." : "Test Connection"}
      </Button>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(1)}>
          <ArrowLeft size={16} className="mr-2" />
          Back
        </Button>
        <Button 
          onClick={() => setCurrentStep(3)}
          disabled={!credentials.applicationId || !credentials.accessToken || !credentials.locationId}
        >
          Skip Test
          <ArrowRight size={16} className="ml-2" />
        </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <CheckCircle size={48} className="mx-auto text-green-600 mb-4" />
        <h3 className="text-lg font-semibold mb-2">Setup Complete!</h3>
        <p className="text-slate-600 mb-6">
          Your Square integration is ready. You can now process payments and manage invoices.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>What's Next?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle size={16} className="text-green-600" />
            <span className="text-sm">Process credit card payments</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={16} className="text-green-600" />
            <span className="text-sm">Generate and send invoices</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={16} className="text-green-600" />
            <span className="text-sm">Track payments and refunds</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={16} className="text-green-600" />
            <span className="text-sm">View financial analytics</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        <Button 
          onClick={() => saveCredentialsMutation.mutate(credentials)}
          disabled={saveCredentialsMutation.isPending}
        >
          {saveCredentialsMutation.isPending ? "Saving..." : "Save Configuration"}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Square Integration Setup</DialogTitle>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-6">
          {steps.map((step, index) => (
            <div key={index} className="flex items-center">
              <div className={`
                w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                ${index <= currentStep 
                  ? "bg-blue-600 text-white" 
                  : "bg-slate-200 text-slate-600"
                }
              `}>
                {index < currentStep ? <CheckCircle size={16} /> : index + 1}
              </div>
              {index < steps.length - 1 && (
                <div className={`
                  w-12 h-1 mx-2
                  ${index < currentStep ? "bg-blue-600" : "bg-slate-200"}
                `} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        {currentStep === 0 && renderStep0()}
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
      </DialogContent>
    </Dialog>
  );
}