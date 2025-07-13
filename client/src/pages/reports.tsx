import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Download, Filter, Plus, Play, Calendar, Clock, DollarSign, Users, TrendingUp, CheckCircle, Edit, RefreshCw } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { PeriodicReport, InsertPeriodicReport } from "@shared/schema";

interface ReportFilter {
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  type?: string;
  search?: string;
}

interface Report {
  id: number;
  name: string;
  description: string;
  reportType: string;
  filters: ReportFilter;
  columns: string[];
  createdByUser: {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
  };
  isPublic: boolean;
  createdAt: string;
}

export default function Reports() {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const [selectedReportType, setSelectedReportType] = useState("appointments");
  const [filters, setFilters] = useState<ReportFilter>({});
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [reportData, setReportData] = useState<any[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newReportName, setNewReportName] = useState("");
  const [newReportDescription, setNewReportDescription] = useState("");
  
  // Periodic reports state
  const [selectedPeriodicReport, setSelectedPeriodicReport] = useState<PeriodicReport | null>(null);
  const [isPeriodicEditDialogOpen, setIsPeriodicEditDialogOpen] = useState(false);
  const [periodicReportFilter, setPeriodicReportFilter] = useState<"all" | "end_of_day" | "end_of_week">("all");

  // Available columns for each report type
  const reportColumns = {
    appointments: [
      "id", "date", "time", "type", "status", "price", "duration", "notes",
      "clientName", "clientEmail", "clientPhone", "petName", "petBreed", "petAge",
      "createdAt", "updatedAt"
    ],
    clients: [
      "id", "name", "email", "phone", "address", "notes", "petCount", "appointmentCount"
    ],
    revenue: [
      "date", "type", "revenue", "appointmentCount", "avgPrice"
    ]
  };

  const { data: reports, isLoading: reportsLoading } = useQuery<Report[]>({
    queryKey: ["/api/reports"],
    enabled: permissions?.reports?.view,
  });

  // Periodic reports queries
  const { data: periodicReports = [], isLoading: periodicReportsLoading } = useQuery<PeriodicReport[]>({
    queryKey: ["/api/periodic-reports"],
    enabled: permissions?.reports?.view,
  });

  // Periodic reports mutations
  const generateDailyReport = useMutation({
    mutationFn: async (date: string) => {
      return await apiRequest("POST", "/api/periodic-reports/end-of-day", { date });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
    },
  });

  const generateWeeklyReport = useMutation({
    mutationFn: async (data: { weekStartDate: string; weekEndDate: string }) => {
      return await apiRequest("POST", "/api/periodic-reports/end-of-week", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
    },
  });

  const updatePeriodicReport = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<InsertPeriodicReport> }) => {
      return await apiRequest("PUT", `/api/periodic-reports/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
      setIsPeriodicEditDialogOpen(false);
    },
  });

  const finalizePeriodicReport = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("PUT", `/api/periodic-reports/${id}/finalize`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports"] });
    },
  });

  const generateReportMutation = useMutation({
    mutationFn: async (data: { filters: ReportFilter; columns: string[]; reportType: string }) => {
      return await apiRequest("POST", "/api/reports/generate", data);
    },
    onSuccess: (data) => {
      setReportData(data);
    },
  });

  const saveReportMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/reports", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      setShowCreateDialog(false);
      setNewReportName("");
      setNewReportDescription("");
    },
  });

  const executeReportMutation = useMutation({
    mutationFn: async (reportId: number) => {
      return await apiRequest("POST", `/api/reports/${reportId}/execute`, {});
    },
    onSuccess: (data) => {
      setReportData(data);
    },
  });

  // Download handlers for periodic reports
  const handleDownloadReport = (report: PeriodicReport) => {
    const printContent = `
      <html>
        <head>
          <title>${report.reportType === 'end_of_day' ? 'End of Day Report' : 'End of Week Report'}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
            .metric { border: 1px solid #ddd; padding: 15px; text-align: center; }
            .metric-value { font-size: 24px; font-weight: bold; color: #333; }
            .metric-label { font-size: 14px; color: #666; margin-top: 5px; }
            .details { margin-top: 20px; }
            .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Purrfectlea Pampered Pets</h1>
            <h2>${report.reportType === 'end_of_day' ? 'End of Day Report' : 'End of Week Report'}</h2>
            <p>${report.reportType === 'end_of_day' 
              ? `Date: ${formatDate(report.date || new Date())}` 
              : `Week: ${formatDate(report.weekStartDate || new Date())} - ${formatDate(report.weekEndDate || new Date())}`
            }</p>
          </div>
          
          <div class="metrics">
            <div class="metric">
              <div class="metric-value">${report.totalAppointments}</div>
              <div class="metric-label">Total Appointments</div>
            </div>
            <div class="metric">
              <div class="metric-value">$${report.totalRevenue}</div>
              <div class="metric-label">Total Revenue</div>
            </div>
            <div class="metric">
              <div class="metric-value">${report.completedAppointments}</div>
              <div class="metric-label">Completed</div>
            </div>
            <div class="metric">
              <div class="metric-value">${report.newClients}</div>
              <div class="metric-label">New Clients</div>
            </div>
          </div>
          
          <div class="details">
            <div class="detail-row">
              <span>Cancelled Appointments:</span>
              <span>${report.cancelledAppointments}</span>
            </div>
            <div class="detail-row">
              <span>No-Show Appointments:</span>
              <span>${report.noShowAppointments}</span>
            </div>
            <div class="detail-row">
              <span>Grooming Revenue:</span>
              <span>$${report.groomingRevenue}</span>
            </div>
            <div class="detail-row">
              <span>Boarding Revenue:</span>
              <span>$${report.boardingRevenue}</span>
            </div>
            <div class="detail-row">
              <span>Report Status:</span>
              <span>${report.isFinalized ? 'Finalized' : 'Draft'}</span>
            </div>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleExportReport = (report: PeriodicReport, format: 'csv' | 'json') => {
    const data = {
      reportType: report.reportType,
      date: report.reportType === 'end_of_day' ? report.date : `${report.weekStartDate} - ${report.weekEndDate}`,
      totalAppointments: report.totalAppointments,
      completedAppointments: report.completedAppointments,
      cancelledAppointments: report.cancelledAppointments,
      noShowAppointments: report.noShowAppointments,
      totalRevenue: report.totalRevenue,
      groomingRevenue: report.groomingRevenue,
      boardingRevenue: report.boardingRevenue,
      newClients: report.newClients,
      isFinalized: report.isFinalized,
      createdAt: report.createdAt,
    };

    if (format === 'csv') {
      const csvContent = Object.entries(data)
        .map(([key, value]) => `${key},${value}`)
        .join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.reportType}_report_${report.date || report.weekStartDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (format === 'json') {
      const jsonContent = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.reportType}_report_${report.date || report.weekStartDate}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleGenerateReport = () => {
    generateReportMutation.mutate({
      filters,
      columns: selectedColumns,
      reportType: selectedReportType
    });
  };

  const handleSaveReport = () => {
    saveReportMutation.mutate({
      name: newReportName,
      description: newReportDescription,
      reportType: selectedReportType,
      filters,
      columns: selectedColumns,
      isPublic: false
    });
  };

  const handleExecuteReport = (report: Report) => {
    setSelectedReportType(report.reportType);
    setFilters(report.filters);
    setSelectedColumns(report.columns);
    executeReportMutation.mutate(report.id);
  };

  const handleColumnToggle = (column: string) => {
    setSelectedColumns(prev => 
      prev.includes(column) 
        ? prev.filter(c => c !== column)
        : [...prev, column]
    );
  };

  const exportToCSV = () => {
    if (reportData.length === 0) return;

    const headers = Object.keys(reportData[0]).join(",");
    const rows = reportData.map(row => 
      Object.values(row).map(val => `"${val}"`).join(",")
    ).join("\n");
    
    const csv = `${headers}\n${rows}`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedReportType}-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!permissions?.reports?.view) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">You don't have permission to view reports.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">
            Generate and manage comprehensive business reports
          </p>
        </div>
        {permissions?.reports?.create && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Save Current Report
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save Report</DialogTitle>
                <DialogDescription>
                  Save your current report configuration for future use
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="reportName">Report Name</Label>
                  <Input
                    id="reportName"
                    value={newReportName}
                    onChange={(e) => setNewReportName(e.target.value)}
                    placeholder="Enter report name"
                  />
                </div>
                <div>
                  <Label htmlFor="reportDescription">Description</Label>
                  <Input
                    id="reportDescription"
                    value={newReportDescription}
                    onChange={(e) => setNewReportDescription(e.target.value)}
                    placeholder="Enter report description"
                  />
                </div>
                <Button 
                  onClick={handleSaveReport} 
                  disabled={!newReportName || saveReportMutation.isPending}
                  className="w-full"
                >
                  {saveReportMutation.isPending ? "Saving..." : "Save Report"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="generate" className="space-y-4">
        <TabsList>
          <TabsTrigger value="generate">Generate Report</TabsTrigger>
          <TabsTrigger value="saved">Saved Reports</TabsTrigger>
          <TabsTrigger value="periodic">Periodic Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="generate" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Filter className="h-5 w-5 mr-2" />
                Report Configuration
              </CardTitle>
              <CardDescription>
                Configure filters and columns for your report
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <Label>Report Type</Label>
                  <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="appointments">Appointments</SelectItem>
                      <SelectItem value="clients">Clients</SelectItem>
                      <SelectItem value="revenue">Revenue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Date From</Label>
                  <Input
                    type="date"
                    value={filters.dateFrom || ""}
                    onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                  />
                </div>

                <div>
                  <Label>Date To</Label>
                  <Input
                    type="date"
                    value={filters.dateTo || ""}
                    onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                  />
                </div>

                {selectedReportType === "appointments" && (
                  <>
                    <div>
                      <Label>Status</Label>
                      <Select value={filters.status || "all"} onValueChange={(value) => 
                        setFilters(prev => ({ ...prev, status: value === "all" ? undefined : value }))
                      }>
                        <SelectTrigger>
                          <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All statuses</SelectItem>
                          <SelectItem value="scheduled">Scheduled</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Type</Label>
                      <Select value={filters.type || "all"} onValueChange={(value) => 
                        setFilters(prev => ({ ...prev, type: value === "all" ? undefined : value }))
                      }>
                        <SelectTrigger>
                          <SelectValue placeholder="All types" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All types</SelectItem>
                          <SelectItem value="grooming">Grooming</SelectItem>
                          <SelectItem value="boarding">Boarding</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {selectedReportType === "clients" && (
                  <div>
                    <Label>Search</Label>
                    <Input
                      placeholder="Search clients..."
                      value={filters.search || ""}
                      onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    />
                  </div>
                )}
              </div>

              <div>
                <Label className="text-base font-medium">Select Columns</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 mt-2">
                  {reportColumns[selectedReportType as keyof typeof reportColumns].map((column) => (
                    <div key={column} className="flex items-center space-x-2">
                      <Checkbox
                        id={column}
                        checked={selectedColumns.includes(column)}
                        onCheckedChange={() => handleColumnToggle(column)}
                      />
                      <Label htmlFor={column} className="text-sm font-normal">
                        {column}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={handleGenerateReport}
                  disabled={generateReportMutation.isPending}
                >
                  <Play className="h-4 w-4 mr-2" />
                  {generateReportMutation.isPending ? "Generating..." : "Generate Report"}
                </Button>
                
                {reportData.length > 0 && (
                  <Button variant="outline" onClick={exportToCSV}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {reportData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Report Results</CardTitle>
                <CardDescription>
                  {reportData.length} records found
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border max-h-96 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {Object.keys(reportData[0]).map((key) => (
                          <TableHead key={key}>{key}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.map((row, index) => (
                        <TableRow key={index}>
                          {Object.values(row).map((value, cellIndex) => (
                            <TableCell key={cellIndex}>{String(value)}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="saved">
          <div className="grid gap-4">
            {reportsLoading ? (
              <div className="text-center py-8">Loading reports...</div>
            ) : reports?.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500 text-center">No saved reports found</p>
                  <p className="text-sm text-gray-400 text-center mt-1">
                    Create and save reports to see them here
                  </p>
                </CardContent>
              </Card>
            ) : (
              reports?.map((report) => (
                <Card key={report.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{report.name}</CardTitle>
                        <CardDescription>{report.description}</CardDescription>
                      </div>
                      <Badge variant="secondary">{report.reportType}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600">
                        <p>Created by: {report.createdByUser.firstName} {report.createdByUser.lastName}</p>
                        <p className="flex items-center mt-1">
                          <Calendar className="h-3 w-3 mr-1" />
                          {formatDate(report.createdAt)}
                        </p>
                      </div>
                      <Button 
                        onClick={() => handleExecuteReport(report)}
                        disabled={executeReportMutation.isPending}
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Run Report
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="periodic">
          <div className="space-y-6">
            {/* Generate New Reports */}
            <Card>
              <CardHeader>
                <CardTitle>Generate New Reports</CardTitle>
                <CardDescription>Create today's End of Day report or this week's End of Week report</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button 
                    onClick={() => generateDailyReport.mutate(new Date().toISOString().split('T')[0])}
                    disabled={generateDailyReport.isPending}
                    className="h-24 flex-col"
                  >
                    <Calendar className="h-6 w-6 mb-2" />
                    <div className="text-center">
                      <div className="font-semibold">End of Day Report</div>
                      <div className="text-sm opacity-75">Generate today's report</div>
                    </div>
                  </Button>
                  <Button 
                    onClick={() => {
                      const today = new Date();
                      const dayOfWeek = today.getDay();
                      const startOfWeek = new Date(today);
                      startOfWeek.setDate(today.getDate() - dayOfWeek);
                      const endOfWeek = new Date(startOfWeek);
                      endOfWeek.setDate(startOfWeek.getDate() + 6);
                      
                      generateWeeklyReport.mutate({
                        weekStartDate: startOfWeek.toISOString().split('T')[0],
                        weekEndDate: endOfWeek.toISOString().split('T')[0],
                      });
                    }}
                    disabled={generateWeeklyReport.isPending}
                    className="h-24 flex-col"
                  >
                    <Calendar className="h-6 w-6 mb-2" />
                    <div className="text-center">
                      <div className="font-semibold">End of Week Report</div>
                      <div className="text-sm opacity-75">Generate this week's report</div>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Filter Controls */}
            <Card>
              <CardHeader>
                <CardTitle>Filter Reports</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button
                    variant={periodicReportFilter === "all" ? "default" : "outline"}
                    onClick={() => setPeriodicReportFilter("all")}
                  >
                    All Reports
                  </Button>
                  <Button
                    variant={periodicReportFilter === "end_of_day" ? "default" : "outline"}
                    onClick={() => setPeriodicReportFilter("end_of_day")}
                  >
                    Daily Reports
                  </Button>
                  <Button
                    variant={periodicReportFilter === "end_of_week" ? "default" : "outline"}
                    onClick={() => setPeriodicReportFilter("end_of_week")}
                  >
                    Weekly Reports
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Periodic Reports List */}
            <div className="grid gap-4">
              {periodicReportsLoading ? (
                <div className="text-center py-8">Loading periodic reports...</div>
              ) : periodicReports?.filter(report => 
                  periodicReportFilter === "all" || report.reportType === periodicReportFilter
                ).length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-500 text-center">No periodic reports found</p>
                    <p className="text-sm text-gray-400 text-center mt-1">
                      Generate your first End of Day or End of Week report
                    </p>
                  </CardContent>
                </Card>
              ) : (
                periodicReports?.filter(report => 
                  periodicReportFilter === "all" || report.reportType === periodicReportFilter
                ).map((report) => (
                  <Card key={report.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            {report.reportType === "end_of_day" ? (
                              <Clock className="h-5 w-5" />
                            ) : (
                              <Calendar className="h-5 w-5" />
                            )}
                            {report.reportType === "end_of_day" ? "End of Day Report" : "End of Week Report"}
                          </CardTitle>
                          <CardDescription>
                            {report.reportType === "end_of_day" 
                              ? `For ${formatDate(report.date || new Date())}` 
                              : `Week of ${formatDate(report.weekStartDate || new Date())} - ${formatDate(report.weekEndDate || new Date())}`
                            }
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={report.isFinalized ? "default" : "secondary"}>
                            {report.isFinalized ? "Finalized" : "Draft"}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedPeriodicReport(report);
                              setIsPeriodicEditDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{report.totalAppointments}</div>
                          <div className="text-sm text-gray-500">Total Appointments</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">${report.totalRevenue}</div>
                          <div className="text-sm text-gray-500">Total Revenue</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{report.completedAppointments}</div>
                          <div className="text-sm text-gray-500">Completed</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">{report.newClients}</div>
                          <div className="text-sm text-gray-500">New Clients</div>
                        </div>
                      </div>
                      
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadReport(report)}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download PDF
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleExportReport(report, 'csv')}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Export CSV
                        </Button>
                        {!report.isFinalized && (
                          <Button
                            size="sm"
                            onClick={() => finalizePeriodicReport.mutate(report.id)}
                            disabled={finalizePeriodicReport.isPending}
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Finalize Report
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}