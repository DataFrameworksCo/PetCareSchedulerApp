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
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { 
  Shield, 
  Smartphone, 
  Mail, 
  QrCode, 
  Key, 
  Copy, 
  Check,
  AlertTriangle,
  Eye,
  EyeOff
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const twoFactorSetupSchema = z.object({
  method: z.enum(["email", "phone", "authenticator"]),
  email: z.string().email().optional(),
  phone: z.string().min(10).optional(),
  token: z.string().min(6, "Token must be at least 6 characters"),
});

interface TwoFactorSettingsProps {
  className?: string;
}

export function TwoFactorSettings({ className }: TwoFactorSettingsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showSetup, setShowSetup] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState<string[]>([]);

  // Early return if user is not available
  if (!user) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription>
            Loading user information...
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const form = useForm<z.infer<typeof twoFactorSetupSchema>>({
    resolver: zodResolver(twoFactorSetupSchema),
    defaultValues: {
      method: "authenticator",
      email: user?.email || "",
      phone: "",
      token: "",
    },
  });

  const watchedMethod = form.watch("method");

  // Setup 2FA
  const setupMutation = useMutation({
    mutationFn: async (method: string) => {
      const response = await apiRequest("POST", "/api/auth/2fa/setup", { method });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.qrCode) {
        setQrCode(data.qrCode);
      }
      if (data.secret) {
        setSecret(data.secret);
      }
      setShowSetup(true);
    },
    onError: (error: any) => {
      toast({
        title: "Setup failed",
        description: error.message || "Failed to setup 2FA",
        variant: "destructive",
      });
    },
  });

  // Verify and enable 2FA
  const verifyMutation = useMutation({
    mutationFn: async (data: z.infer<typeof twoFactorSetupSchema>) => {
      const response = await apiRequest("POST", "/api/auth/2fa/verify", {
        ...data,
        secret: secret,
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.backupCodes) {
        setBackupCodes(data.backupCodes);
      }
      toast({
        title: "2FA enabled",
        description: "Two-factor authentication has been successfully enabled",
      });
      setShowSetup(false);
      setShowBackupCodes(true);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: any) => {
      toast({
        title: "Verification failed",
        description: error.message || "Invalid token",
        variant: "destructive",
      });
    },
  });

  // Disable 2FA
  const disableMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/2fa/disable");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "2FA disabled",
        description: "Two-factor authentication has been disabled",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: any) => {
      toast({
        title: "Disable failed",
        description: error.message || "Failed to disable 2FA",
        variant: "destructive",
      });
    },
  });

  const handleSetup = () => {
    const method = form.getValues("method");
    setupMutation.mutate(method);
  };

  const handleVerify = (data: z.infer<typeof twoFactorSetupSchema>) => {
    verifyMutation.mutate(data);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodes([...copiedCodes, text]);
    toast({
      title: "Copied",
      description: "Code copied to clipboard",
    });
    setTimeout(() => {
      setCopiedCodes(copiedCodes.filter(code => code !== text));
    }, 2000);
  };

  const copyAllCodes = () => {
    const allCodes = backupCodes.join('\n');
    navigator.clipboard.writeText(allCodes);
    toast({
      title: "All codes copied",
      description: "All backup codes copied to clipboard",
    });
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Two-Factor Authentication
        </CardTitle>
        <CardDescription>
          Add an extra layer of security to your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${user?.twoFactorEnabled ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="font-medium">
              {user?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          <Badge variant={user?.twoFactorEnabled ? 'default' : 'secondary'}>
            {user?.twoFactorEnabled ? 'Active' : 'Inactive'}
          </Badge>
        </div>

        {/* Setup/Disable Actions */}
        {!user?.twoFactorEnabled ? (
          <div className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Enable 2FA to secure your account. Choose your preferred method below.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <h4 className="font-medium">Choose Authentication Method:</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Button
                  variant="outline"
                  className="flex items-center gap-2 h-20 flex-col"
                  onClick={() => {
                    form.setValue("method", "authenticator");
                    handleSetup();
                  }}
                  disabled={setupMutation.isPending}
                >
                  <QrCode className="h-6 w-6" />
                  <span className="text-sm">Authenticator App</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="flex items-center gap-2 h-20 flex-col"
                  onClick={() => {
                    form.setValue("method", "email");
                    handleSetup();
                  }}
                  disabled={setupMutation.isPending}
                >
                  <Mail className="h-6 w-6" />
                  <span className="text-sm">Email</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="flex items-center gap-2 h-20 flex-col"
                  onClick={() => {
                    form.setValue("method", "phone");
                    handleSetup();
                  }}
                  disabled={setupMutation.isPending}
                >
                  <Smartphone className="h-6 w-6" />
                  <span className="text-sm">SMS</span>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                Your account is protected with two-factor authentication.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowBackupCodes(true)}
              >
                <Key className="h-4 w-4 mr-2" />
                View Backup Codes
              </Button>
              
              <Button
                variant="destructive"
                onClick={() => disableMutation.mutate()}
                disabled={disableMutation.isPending}
              >
                <Shield className="h-4 w-4 mr-2" />
                Disable 2FA
              </Button>
            </div>
          </div>
        )}

        {/* Setup Dialog */}
        <Dialog open={showSetup} onOpenChange={setShowSetup}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Setup Two-Factor Authentication</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleVerify)} className="space-y-4">
                {watchedMethod === "authenticator" && qrCode && (
                  <div className="text-center space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Scan this QR code with your authenticator app
                    </p>
                    <div className="flex justify-center">
                      <img src={qrCode} alt="2FA QR Code" className="border rounded" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Or enter this code manually: <code className="bg-muted px-1 rounded">{secret}</code>
                    </p>
                  </div>
                )}

                {watchedMethod === "email" && (
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {watchedMethod === "phone" && (
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="+1 (555) 123-4567" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="token"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {watchedMethod === "authenticator" ? "Authenticator Code" : 
                         watchedMethod === "email" ? "Email Code" : "SMS Code"}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter 6-digit code" 
                          {...field}
                          maxLength={6}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2">
                  <Button type="submit" disabled={verifyMutation.isPending}>
                    {verifyMutation.isPending ? "Verifying..." : "Verify & Enable"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowSetup(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Backup Codes Dialog */}
        <Dialog open={showBackupCodes} onOpenChange={setShowBackupCodes}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Backup Codes</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Save these backup codes in a safe place. Each code can only be used once.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                {backupCodes.map((code, index) => (
                  <div key={index} className="flex items-center justify-between bg-muted p-2 rounded">
                    <code className="text-sm">{code}</code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(code)}
                    >
                      {copiedCodes.includes(code) ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Button onClick={copyAllCodes} className="flex-1">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy All Codes
                </Button>
                <Button variant="outline" onClick={() => setShowBackupCodes(false)}>
                  Close
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}