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
import { FileText, Download, Filter, Plus, Play, Calendar } from "lucide-react";
import { formatDate } from "@/lib/utils";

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
      </Tabs>
    </div>
  );
}