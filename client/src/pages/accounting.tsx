import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SquareSetupWizard from "@/components/square-setup-wizard";
import { 
  TrendingUp, 
  TrendingDown, 
  Receipt, 
  CreditCard, 
  FileText,
  Download,
  Search,
  AlertCircle
} from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Payment, Invoice } from "@shared/schema";

export default function Accounting() {
  const [dateRange, setDateRange] = useState({
    from: format(startOfMonth(new Date()), "yyyy-MM-dd"),
    to: format(endOfMonth(new Date()), "yyyy-MM-dd")
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  // Validate date range - both must be valid dates
  const isValidDateRange = () => {
    if (!dateRange.from || !dateRange.to) return false;
    const from = new Date(dateRange.from);
    const to = new Date(dateRange.to);
    return !isNaN(from.getTime()) && !isNaN(to.getTime()) && from <= to;
  };

  // Build query string with date range if both dates are valid
  const buildQueryUrl = (baseUrl: string) => {
    if (isValidDateRange()) {
      const params = new URLSearchParams({
        from: dateRange.from,
        to: dateRange.to,
      });
      return `${baseUrl}?${params}`;
    }
    return baseUrl;
  };

  // Fetch financial data with date range filtering
  const { data: payments = [], isError: paymentsError } = useQuery<Payment[]>({
    queryKey: [buildQueryUrl("/api/payments")],
    enabled: isValidDateRange() || (!dateRange.from && !dateRange.to),
  });

  const { data: invoices = [], isError: invoicesError } = useQuery<Invoice[]>({
    queryKey: [buildQueryUrl("/api/invoices")],
    enabled: isValidDateRange() || (!dateRange.from && !dateRange.to),
  });

  // Calculate financial metrics
  const totalRevenue = payments
    .filter((p: Payment) => p.status === 'COMPLETED')
    .reduce((sum: number, p: Payment) => sum + parseFloat(p.amount || '0'), 0);

  const pendingRevenue = invoices
    .filter((i: Invoice) => i.status === 'UNPAID')
    .reduce((sum: number, i: Invoice) => sum + parseFloat(i.totalAmount || '0'), 0);

  const totalRefunds = payments
    .reduce((sum: number, p: Payment) => sum + parseFloat(p.refundedAmount || '0'), 0);

  const completedPayments = payments.filter((p: Payment) => p.status === 'COMPLETED').length;
  const pendingInvoices = invoices.filter((i: Invoice) => i.status === 'UNPAID').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Accounting</h1>
          <p className="text-slate-600 mt-1">Financial overview and transaction management</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" className="flex items-center gap-2">
            <Download size={16} />
            Export Data
          </Button>
          <Button variant="outline" className="flex items-center gap-2">
            <FileText size={16} />
            Tax Report
          </Button>
        </div>
      </div>

      {/* Square Configuration Notice */}
      <Card className="border-amber-200 bg-amber-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-800">
            <AlertCircle size={20} />
            Square Integration Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-amber-700 mb-4">
            To access real-time Square financial data, configure your Square credentials in settings.
            This will enable live transaction sync, payment processing, and comprehensive reporting.
          </p>
          <Button 
            variant="outline" 
            className="border-amber-300 text-amber-700 hover:bg-amber-100"
            onClick={() => setShowSetupWizard(true)}
          >
            Configure Square Integration
          </Button>
        </CardContent>
      </Card>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">${totalRevenue.toFixed(2)}</p>
              </div>
              <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                <TrendingUp className="h-4 w-4 text-green-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">From completed payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Pending Revenue</p>
                <p className="text-2xl font-bold text-amber-600">${pendingRevenue.toFixed(2)}</p>
              </div>
              <div className="h-8 w-8 bg-amber-100 rounded-full flex items-center justify-center">
                <Receipt className="h-4 w-4 text-amber-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">From unpaid invoices</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Refunds</p>
                <p className="text-2xl font-bold text-red-600">${totalRefunds.toFixed(2)}</p>
              </div>
              <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
                <TrendingDown className="h-4 w-4 text-red-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">Refunded amount</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Transactions</p>
                <p className="text-2xl font-bold text-blue-600">{completedPayments}</p>
              </div>
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                <CreditCard className="h-4 w-4 text-blue-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">Completed payments</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="dateFrom">From Date</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="dateTo">To Date</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="search">Search Transactions</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
                <Input
                  id="search"
                  placeholder="Search by client, amount..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
          {(dateRange.from || dateRange.to) && !isValidDateRange() && (
            <p className="text-sm text-amber-600 mt-2">
              Please select both a valid start and end date (start must be before end)
            </p>
          )}
        </CardContent>
      </Card>

      {/* Detailed Views */}
      <Tabs defaultValue="payments" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Payments</CardTitle>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <CreditCard size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No payments found</p>
                  <p className="text-sm">Payments will appear here once Square is configured</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Payment #{payment.id}</p>
                        <p className="text-sm text-slate-600">
                          {payment.createdAt && format(new Date(payment.createdAt), "MMM dd, yyyy")}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${parseFloat(payment.amount || '0').toFixed(2)}</p>
                        <Badge variant={payment.status === 'COMPLETED' ? 'default' : 'secondary'}>
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Management</CardTitle>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <FileText size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No invoices found</p>
                  <p className="text-sm">Invoices will appear here once Square is configured</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Invoice #{invoice.invoiceNumber}</p>
                        <p className="text-sm text-slate-600">
                          {invoice.createdAt && format(new Date(invoice.createdAt), "MMM dd, yyyy")}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${parseFloat(invoice.totalAmount || '0').toFixed(2)}</p>
                        <Badge variant={invoice.status === 'PAID' ? 'default' : 'secondary'}>
                          {invoice.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-slate-500">
                  <TrendingUp size={48} className="mx-auto mb-4 opacity-50" />
                  <p>Revenue analytics will be available</p>
                  <p className="text-sm">Once Square integration is configured</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-slate-500">
                  <CreditCard size={48} className="mx-auto mb-4 opacity-50" />
                  <p>Payment method analytics</p>
                  <p className="text-sm">Will show distribution of payment types</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Square Setup Wizard */}
      <SquareSetupWizard 
        open={showSetupWizard} 
        onOpenChange={setShowSetupWizard} 
      />
    </div>
  );
}