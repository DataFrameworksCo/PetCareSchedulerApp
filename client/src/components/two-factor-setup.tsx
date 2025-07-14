import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Shield, Smartphone, AlertTriangle } from "lucide-react";

const twoFactorSetupSchema = z.object({
  token: z.string().min(6, "Token must be 6 digits").max(6, "Token must be 6 digits"),
});

interface TwoFactorSetupProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function TwoFactorSetup({ onComplete, onCancel }: TwoFactorSetupProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<'setup' | 'verify'>('setup');
  const [qrCode, setQrCode] = useState<string>('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [secret, setSecret] = useState<string>('');

  const form = useForm<z.infer<typeof twoFactorSetupSchema>>({
    resolver: zodResolver(twoFactorSetupSchema),
    defaultValues: {
      token: "",
    },
  });

  const setupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/2fa/setup");
      return response.json();
    },
    onSuccess: (data) => {
      setQrCode(data.qrCode);
      setSecret(data.secret);
      setStep('verify');
    },
    onError: (error: any) => {
      toast({
        title: "Setup failed",
        description: error.message || "Could not set up 2FA",
        variant: "destructive",
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: z.infer<typeof twoFactorSetupSchema>) => {
      const response = await apiRequest("POST", "/api/auth/2fa/verify", {
        token: data.token,
        secret: secret,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setBackupCodes(data.backupCodes);
      toast({
        title: "2FA enabled",
        description: "Two-factor authentication has been successfully enabled",
      });
      onComplete();
    },
    onError: (error: any) => {
      toast({
        title: "Verification failed",
        description: error.message || "Invalid token",
        variant: "destructive",
      });
    },
  });

  const onVerify = (data: z.infer<typeof twoFactorSetupSchema>) => {
    verifyMutation.mutate(data);
  };

  if (step === 'setup') {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Set Up Two-Factor Authentication
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-blue-600">
              <Smartphone className="h-8 w-8" />
            </div>
            <p className="text-sm text-muted-foreground">
              Two-factor authentication adds an extra layer of security to your account.
              You'll need an authenticator app like Google Authenticator or Authy.
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              onClick={() => setupMutation.mutate()}
              disabled={setupMutation.isPending}
              className="flex-1"
            >
              {setupMutation.isPending ? "Setting up..." : "Continue"}
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Verify Your Setup
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {qrCode && (
          <div className="text-center space-y-4">
            <div className="bg-white p-4 rounded-lg inline-block">
              <img src={qrCode} alt="QR Code" className="w-48 h-48" />
            </div>
            <p className="text-sm text-muted-foreground">
              Scan this QR code with your authenticator app, then enter the 6-digit code below.
            </p>
          </div>
        )}
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onVerify)} className="space-y-4">
            <FormField
              control={form.control}
              name="token"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Authentication Code</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="123456" 
                      {...field}
                      maxLength={6}
                      className="text-center text-lg tracking-widest"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex gap-2">
              <Button 
                type="submit" 
                disabled={verifyMutation.isPending}
                className="flex-1"
              >
                {verifyMutation.isPending ? "Verifying..." : "Verify & Enable"}
              </Button>
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Form>
        
        {backupCodes.length > 0 && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-medium">Save these backup codes:</p>
                <div className="grid grid-cols-2 gap-1 font-mono text-sm">
                  {backupCodes.map((code, index) => (
                    <div key={index} className="bg-muted p-1 rounded">
                      {code}
                    </div>
                  ))}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}