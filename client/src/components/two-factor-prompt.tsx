import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Shield, Key } from "lucide-react";

const twoFactorPromptSchema = z.object({
  token: z.string().min(6, "Token must be 6 digits").max(6, "Token must be 6 digits"),
});

interface TwoFactorPromptProps {
  onVerified: () => void;
  onCancel: () => void;
}

export function TwoFactorPrompt({ onVerified, onCancel }: TwoFactorPromptProps) {
  const { toast } = useToast();
  const [showBackupCode, setShowBackupCode] = useState(false);

  const form = useForm<z.infer<typeof twoFactorPromptSchema>>({
    resolver: zodResolver(twoFactorPromptSchema),
    defaultValues: {
      token: "",
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: z.infer<typeof twoFactorPromptSchema>) => {
      const response = await apiRequest("POST", "/api/auth/2fa/verify-login", {
        token: data.token,
        useBackupCode: showBackupCode,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Verification successful",
        description: "You have been logged in successfully",
      });
      onVerified();
    },
    onError: (error: any) => {
      toast({
        title: "Verification failed",
        description: error.message || "Invalid token",
        variant: "destructive",
      });
    },
  });

  const onVerify = (data: z.infer<typeof twoFactorPromptSchema>) => {
    verifyMutation.mutate(data);
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Two-Factor Authentication
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 text-blue-600">
            {showBackupCode ? <Key className="h-8 w-8" /> : <Shield className="h-8 w-8" />}
          </div>
          <p className="text-sm text-muted-foreground">
            {showBackupCode 
              ? "Enter one of your backup codes to continue"
              : "Enter the 6-digit code from your authenticator app"
            }
          </p>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onVerify)} className="space-y-4">
            <FormField
              control={form.control}
              name="token"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {showBackupCode ? "Backup Code" : "Authentication Code"}
                  </FormLabel>
                  <FormControl>
                    <Input 
                      placeholder={showBackupCode ? "backup-code" : "123456"}
                      {...field}
                      maxLength={showBackupCode ? 10 : 6}
                      className="text-center text-lg tracking-widest"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="space-y-2">
              <Button 
                type="submit" 
                disabled={verifyMutation.isPending}
                className="w-full"
              >
                {verifyMutation.isPending ? "Verifying..." : "Verify"}
              </Button>
              
              <div className="flex gap-2">
                <Button 
                  type="button"
                  variant="outline" 
                  onClick={() => setShowBackupCode(!showBackupCode)}
                  className="flex-1"
                >
                  {showBackupCode ? "Use Authenticator" : "Use Backup Code"}
                </Button>
                <Button variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}