import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Clock, DollarSign, Users, TrendingUp, FileText, CheckCircle, Edit, Plus, RefreshCw } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PeriodicReport, InsertPeriodicReport } from "@shared/schema";

export default function PeriodicReports() {
  const [selectedReport, setSelectedReport] = useState<PeriodicReport | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"daily" | "weekly">("daily");
  const { toast } = useToast();

  // Fetch periodic reports
  const { data: reports = [], isLoading } = useQuery<PeriodicReport[]>({
    queryKey: ["/api/periodic-reports"],
  });

  // Generate End of Day report mutation
  const generateDailyReport = useMutation({
    mutationFn: async (date: string) => {
      return await apiRequest("POST", "/api/periodic-reports/end-of-day", { date });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
      toast({
        title: "Success",
        description: "Daily report generated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to generate daily report",
        variant: "destructive",
      });
    },
  });

  // Generate End of Week report mutation
  const generateWeeklyReport = useMutation({
    mutationFn: async (data: { weekStartDate: string; weekEndDate: string }) => {
      return await apiRequest("POST", "/api/periodic-reports/end-of-week", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
      toast({
        title: "Success",
        description: "Weekly report generated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to generate weekly report",
        variant: "destructive",
      });
    },
  });

  // Update report mutation
  const updateReport = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<InsertPeriodicReport> }) => {
      return await apiRequest("PUT", `/api/periodic-reports/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
      setIsEditDialogOpen(false);
      toast({
        title: "Success",
        description: "Report updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update report",
        variant: "destructive",
      });
    },
  });

  // Finalize report mutation
  const finalizeReport = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("PUT", `/api/periodic-reports/${id}/finalize`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
      toast({
        title: "Success",
        description: "Report finalized successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to finalize report",
        variant: "destructive",
      });
    },
  });

  const handleGenerateToday = () => {
    const today = new Date().toISOString().split('T')[0];
    generateDailyReport.mutate(today);
  };

  const handleGenerateCurrentWeek = () => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - dayOfWeek);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    
    generateWeeklyReport.mutate({
      weekStartDate: startOfWeek.toISOString().split('T')[0],
      weekEndDate: endOfWeek.toISOString().split('T')[0],
    });
  };

  const handleUpdateReport = (updates: Partial<InsertPeriodicReport>) => {
    if (selectedReport) {
      updateReport.mutate({ id: selectedReport.id, updates });
    }
  };

  const dailyReports = reports.filter(r => r.reportType === 'end_of_day');
  const weeklyReports = reports.filter(r => r.reportType === 'end_of_week');

  const ReportCard = ({ report }: { report: PeriodicReport }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">
              {report.reportType === 'end_of_day' ? 'Daily Report' : 'Weekly Report'}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {report.reportType === 'end_of_day' 
                ? formatDate(report.reportDate)
                : `${formatDate(report.weekStartDate!)} - ${formatDate(report.weekEndDate!)}`
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={report.isFinalized ? "default" : "secondary"}>
              {report.isFinalized ? "Finalized" : "Draft"}
            </Badge>
            <Badge variant={report.isAutoGenerated ? "outline" : "secondary"}>
              {report.isAutoGenerated ? "Auto" : "Manual"}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{report.totalAppointments}</div>
            <div className="text-sm text-muted-foreground">Total Appts</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{report.completedAppointments}</div>
            <div className="text-sm text-muted-foreground">Completed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">${report.totalRevenue}</div>
            <div className="text-sm text-muted-foreground">Revenue</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">{report.newClients}</div>
            <div className="text-sm text-muted-foreground">New Clients</div>
          </div>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedReport(report);
                setIsEditDialogOpen(true);
              }}
            >
              <Edit className="w-4 h-4 mr-1" />
              Edit
            </Button>
            {!report.isFinalized && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => finalizeReport.mutate(report.id)}
                disabled={finalizeReport.isPending}
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Finalize
              </Button>
            )}
          </div>
          <div className="text-sm text-muted-foreground">
            {report.isFinalized && report.finalizedAt 
              ? `Finalized ${formatDate(report.finalizedAt.toString())}`
              : `Created ${formatDate(report.createdAt.toString())}`
            }
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Periodic Reports</h1>
        <p className="text-muted-foreground">
          Manage your End of Day and End of Week reports
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "daily" | "weekly")}>
        <div className="flex justify-between items-center mb-6">
          <TabsList>
            <TabsTrigger value="daily">Daily Reports</TabsTrigger>
            <TabsTrigger value="weekly">Weekly Reports</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <Button onClick={handleGenerateToday} disabled={generateDailyReport.isPending}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Generate Today
            </Button>
            <Button onClick={handleGenerateCurrentWeek} disabled={generateWeeklyReport.isPending}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Generate This Week
            </Button>
          </div>
        </div>

        <TabsContent value="daily">
          <div className="space-y-4">
            {dailyReports.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No daily reports yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Generate your first daily report to get started
                  </p>
                  <Button onClick={handleGenerateToday}>
                    <Plus className="w-4 h-4 mr-2" />
                    Generate Today's Report
                  </Button>
                </CardContent>
              </Card>
            ) : (
              dailyReports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="weekly">
          <div className="space-y-4">
            {weeklyReports.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No weekly reports yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Generate your first weekly report to get started
                  </p>
                  <Button onClick={handleGenerateCurrentWeek}>
                    <Plus className="w-4 h-4 mr-2" />
                    Generate This Week's Report
                  </Button>
                </CardContent>
              </Card>
            ) : (
              weeklyReports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Report Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Report</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <ReportEditForm
              report={selectedReport}
              onSave={handleUpdateReport}
              onCancel={() => setIsEditDialogOpen(false)}
              isLoading={updateReport.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReportEditForm({ 
  report, 
  onSave, 
  onCancel, 
  isLoading 
}: {
  report: PeriodicReport;
  onSave: (updates: Partial<InsertPeriodicReport>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    expenses: report.expenses || "0.00",
    notes: report.notes || "",
    staffNotes: report.staffNotes || "",
    inventoryNotes: report.inventoryNotes || "",
    maintenanceIssues: report.maintenanceIssues || "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="expenses">Expenses</Label>
          <Input
            id="expenses"
            type="number"
            step="0.01"
            min="0"
            value={formData.expenses}
            onChange={(e) => setFormData(prev => ({ ...prev, expenses: e.target.value }))}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="notes">General Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
          placeholder="General notes about the day/week..."
        />
      </div>

      <div>
        <Label htmlFor="staffNotes">Staff Notes</Label>
        <Textarea
          id="staffNotes"
          value={formData.staffNotes}
          onChange={(e) => setFormData(prev => ({ ...prev, staffNotes: e.target.value }))}
          placeholder="Staff performance, schedules, or issues..."
        />
      </div>

      <div>
        <Label htmlFor="inventoryNotes">Inventory Notes</Label>
        <Textarea
          id="inventoryNotes"
          value={formData.inventoryNotes}
          onChange={(e) => setFormData(prev => ({ ...prev, inventoryNotes: e.target.value }))}
          placeholder="Inventory levels, orders needed, etc..."
        />
      </div>

      <div>
        <Label htmlFor="maintenanceIssues">Maintenance Issues</Label>
        <Textarea
          id="maintenanceIssues"
          value={formData.maintenanceIssues}
          onChange={(e) => setFormData(prev => ({ ...prev, maintenanceIssues: e.target.value }))}
          placeholder="Equipment issues, repairs needed, etc..."
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}