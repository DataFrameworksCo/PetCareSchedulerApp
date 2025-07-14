import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { QrCode, Mail, Smartphone, Key, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TwoFactorSetupProps {
  onSuccess?: () => void;
}

export function TwoFactorSetup({ onSuccess }: TwoFactorSetupProps) {
  const [step, setStep] = useState<"method" | "verify" | "backup">("method");
  const [selectedMethod, setSelectedMethod] = useState<"authenticator" | "email" | "phone" | null>(null);
  const [setupData, setSetupData] = useState<any>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const setupMutation = useMutation({
    mutationFn: async (data: { method: string; phoneNumber?: string }) => {
      const res = await apiRequest("POST", "/api/auth/2fa/setup", data);
      return res.json();
    },
    onSuccess: (data) => {
      setSetupData(data);
      setStep("verify");
      toast({
        title: "Setup initiated",
        description: data.message || "Please complete verification",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Setup failed",
        description: error.message || "Failed to setup 2FA",
        variant: "destructive",
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: { token: string; secret?: string; method: string }) => {
      const res = await apiRequest("POST", "/api/auth/2fa/verify", data);
      return res.json();
    },
    onSuccess: (data) => {
      setBackupCodes(data.backupCodes);
      setStep("backup");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "2FA enabled",
        description: "Two-factor authentication has been enabled successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Verification failed",
        description: error.message || "Invalid verification code",
        variant: "destructive",
      });
    },
  });

  const handleMethodSelect = (method: "authenticator" | "email" | "phone") => {
    setSelectedMethod(method);
    setIsLoading(true);
    
    const setupData: any = { method };
    if (method === "phone") {
      if (!phoneNumber) {
        toast({
          title: "Phone number required",
          description: "Please enter your phone number",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      setupData.phoneNumber = phoneNumber;
    }
    
    setupMutation.mutate(setupData);
    setIsLoading(false);
  };

  const handleVerify = () => {
    if (!verificationCode) {
      toast({
        title: "Code required",
        description: "Please enter the verification code",
        variant: "destructive",
      });
      return;
    }

    verifyMutation.mutate({
      token: verificationCode,
      secret: setupData?.secret,
      method: selectedMethod!,
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Code copied to clipboard",
    });
  };

  const handleComplete = () => {
    onSuccess?.();
  };

  if (step === "method") {
    return (
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            Enable Two-Factor Authentication
          </CardTitle>
          <CardDescription>
            Choose your preferred method for two-factor authentication
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card 
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedMethod === "authenticator" ? "ring-2 ring-blue-500" : ""
              }`}
              onClick={() => setSelectedMethod("authenticator")}
            >
              <CardContent className="p-6 text-center">
                <QrCode className="h-8 w-8 mx-auto mb-3 text-blue-600" />
                <h3 className="font-semibold mb-2">Authenticator App</h3>
                <p className="text-sm text-muted-foreground">
                  Use Google Authenticator, Authy, or similar apps
                </p>
              </CardContent>
            </Card>

            <Card 
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedMethod === "email" ? "ring-2 ring-blue-500" : ""
              }`}
              onClick={() => setSelectedMethod("email")}
            >
              <CardContent className="p-6 text-center">
                <Mail className="h-8 w-8 mx-auto mb-3 text-green-600" />
                <h3 className="font-semibold mb-2">Email</h3>
                <p className="text-sm text-muted-foreground">
                  Receive codes via email
                </p>
              </CardContent>
            </Card>

            <Card 
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedMethod === "phone" ? "ring-2 ring-blue-500" : ""
              }`}
              onClick={() => setSelectedMethod("phone")}
            >
              <CardContent className="p-6 text-center">
                <Smartphone className="h-8 w-8 mx-auto mb-3 text-purple-600" />
                <h3 className="font-semibold mb-2">SMS</h3>
                <p className="text-sm text-muted-foreground">
                  Receive codes via text message
                </p>
              </CardContent>
            </Card>
          </div>

          {selectedMethod === "phone" && (
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </div>
          )}

          <Button 
            onClick={() => handleMethodSelect(selectedMethod!)}
            disabled={!selectedMethod || isLoading || setupMutation.isPending}
            className="w-full"
          >
            {setupMutation.isPending ? "Setting up..." : "Continue"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "verify") {
    return (
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Verify Your Setup</CardTitle>
          <CardDescription>
            {selectedMethod === "authenticator" && "Scan the QR code and enter the 6-digit code"}
            {selectedMethod === "email" && "Enter the verification code sent to your email"}
            {selectedMethod === "phone" && "Enter the verification code sent to your phone"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {selectedMethod === "authenticator" && setupData?.qrCode && (
            <div className="text-center space-y-4">
              <div className="inline-block p-4 bg-white rounded-lg">
                <img src={setupData.qrCode} alt="QR Code" className="max-w-full h-auto" />
              </div>
              <p className="text-sm text-muted-foreground">
                Scan this QR code with your authenticator app
              </p>
            </div>
          )}

          {(selectedMethod === "email" || selectedMethod === "phone") && (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                {setupData?.message}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="code">Verification Code</Label>
            <Input
              id="code"
              type="text"
              placeholder="Enter 6-digit code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              maxLength={6}
            />
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep("method")}>
              Back
            </Button>
            <Button 
              onClick={handleVerify}
              disabled={!verificationCode || verifyMutation.isPending}
              className="flex-1"
            >
              {verifyMutation.isPending ? "Verifying..." : "Verify & Enable"}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === "backup") {
    return (
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Backup Codes
          </CardTitle>
          <CardDescription>
            Save these backup codes in a secure location. You can use them to access your account if you lose your 2FA device.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <p className="text-sm text-yellow-700 dark:text-yellow-300 font-medium">
              Important: Each backup code can only be used once. Store them securely!
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {backupCodes.map((code, index) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <Badge variant="secondary" className="font-mono text-xs">
                  {code}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(code)}
                  className="p-1 h-6 w-6"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => copyToClipboard(backupCodes.join('\n'))}
              className="flex-1"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy All
            </Button>
            <Button onClick={handleComplete} className="flex-1">
              Complete Setup
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}