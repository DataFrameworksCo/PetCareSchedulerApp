import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Receipt, DollarSign, AlertCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SquarePaymentProps {
  appointmentId: number;
  amount: string;
  clientName: string;
  serviceName: string;
  onPaymentComplete?: (paymentId: string) => void;
}

export default function SquarePayment({
  appointmentId,
  amount,
  clientName,
  serviceName,
  onPaymentComplete
}: SquarePaymentProps) {
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const paymentMutation = useMutation({
    mutationFn: async (paymentData: any) => {
      return apiRequest("POST", "/api/payments", paymentData);
    },
    onSuccess: (data) => {
      toast({
        title: "Payment Successful",
        description: "Payment has been processed successfully.",
      });
      onPaymentComplete?.(data.id);
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", appointmentId] });
    },
    onError: (error: any) => {
      toast({
        title: "Payment Failed",
        description: error.message || "Payment processing failed. Please try again.",
        variant: "destructive",
      });
    },
  });

  const invoiceMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/appointments/${appointmentId}/invoice`);
    },
    onSuccess: () => {
      toast({
        title: "Invoice Created",
        description: "Invoice has been sent to the client's email.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", appointmentId] });
    },
    onError: (error: any) => {
      toast({
        title: "Invoice Failed",
        description: error.message || "Failed to create invoice. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePayment = async () => {
    if (!cardNumber || !expiryDate || !cvv) {
      toast({
        title: "Missing Information",
        description: "Please fill in all card details.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      await paymentMutation.mutateAsync({
        appointmentId,
        amount,
        cardNumber: cardNumber.replace(/\s/g, ''),
        expiryDate,
        cvv,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendInvoice = () => {
    invoiceMutation.mutate();
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiryDate = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard size={20} />
          Payment Processing
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Service Summary */}
        <div className="bg-slate-50 p-4 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium">Service:</span>
            <span>{serviceName}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium">Client:</span>
            <span>{clientName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-medium">Total:</span>
            <Badge variant="secondary" className="text-lg">
              ${amount}
            </Badge>
          </div>
        </div>

        {/* Square Configuration Check */}
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle size={16} className="text-yellow-600" />
            <span className="font-medium text-yellow-800">Square Setup Required</span>
          </div>
          <p className="text-sm text-yellow-700">
            To process payments, Square credentials need to be configured. 
            Contact your administrator to set up Square integration.
          </p>
        </div>

        {/* Payment Form */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="cardNumber">Card Number</Label>
            <Input
              id="cardNumber"
              placeholder="1234 5678 9012 3456"
              value={cardNumber}
              onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
              maxLength={19}
              disabled={true} // Disabled until Square is configured
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="expiryDate">Expiry Date</Label>
              <Input
                id="expiryDate"
                placeholder="MM/YY"
                value={expiryDate}
                onChange={(e) => setExpiryDate(formatExpiryDate(e.target.value))}
                maxLength={5}
                disabled={true} // Disabled until Square is configured
              />
            </div>
            <div>
              <Label htmlFor="cvv">CVV</Label>
              <Input
                id="cvv"
                placeholder="123"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/[^0-9]/g, ''))}
                maxLength={4}
                disabled={true} // Disabled until Square is configured
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            onClick={handlePayment}
            className="w-full"
            disabled={isProcessing || paymentMutation.isPending}
          >
            <DollarSign size={16} className="mr-2" />
            {isProcessing ? "Processing..." : `Charge $${amount}`}
          </Button>
          
          <Button
            variant="outline"
            onClick={handleSendInvoice}
            className="w-full"
            disabled={invoiceMutation.isPending}
          >
            <Receipt size={16} className="mr-2" />
            {invoiceMutation.isPending ? "Sending..." : "Send Invoice"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}