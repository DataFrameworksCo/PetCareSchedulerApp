import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User, TimeClockEntry, EmployeeBenefits, PayrollPeriod } from "@shared/schema";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks } from "date-fns";
import {
  Users,
  DollarSign,
  Clock,
  Gift,
  ArrowLeft,
  Search,
  ChevronLeft,
  ChevronRight,
  Save,
  Briefcase,
  Calendar,
  CheckCircle,
  FileText,
  Edit,
} from "lucide-react";

export default function HRPayrollPage() {
  const { toast } = useToast();
  const { user: currentUser, permissions } = useAuth();
  const isAdmin = permissions?.users?.edit || false;

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("pay-info");

  const [payForm, setPayForm] = useState({
    positionTitle: "",
    employmentType: "",
    wageType: "",
    wageAmount: "",
    commissionRate: "",
    hireDate: "",
  });

  const [benefitsEditing, setBenefitsEditing] = useState(false);
  const [benefitsForm, setBenefitsForm] = useState({
    ptoRateHoursPerYear: "0",
    ptoUsedHours: "0",
    sickDaysPerYear: "0",
    sickDaysUsed: "0",
    healthInsurance: "",
    dentalInsurance: "",
    visionInsurance: "",
    retirementPlan: "",
    otherBenefits: "",
    effectiveDate: "",
    notes: "",
  });

  const [timesheetWeek, setTimesheetWeek] = useState(new Date());
  const [payrollWeek, setPayrollWeek] = useState(new Date());

  const [editEntryModalOpen, setEditEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeClockEntry | null>(null);
  const [editFormData, setEditFormData] = useState({
    clockInTime: "",
    clockOutTime: "",
    breakMinutes: 0,
    notes: "",
  });

  const { data: allUsers, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: isAdmin,
  });

  const selectedUser = allUsers?.find((u) => u.id === selectedUserId) || null;

  useEffect(() => {
    if (selectedUser) {
      setPayForm({
        positionTitle: selectedUser.positionTitle || "",
        employmentType: selectedUser.employmentType || "",
        wageType: selectedUser.wageType || "",
        wageAmount: selectedUser.wageAmount || "",
        commissionRate: selectedUser.commissionRate || "",
        hireDate: selectedUser.hireDate || "",
      });
    }
  }, [selectedUser]);

  const { data: benefitsData } = useQuery<EmployeeBenefits | null>({
    queryKey: ["/api/employee-benefits", selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return null;
      const res = await fetch(`/api/employee-benefits/${selectedUserId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: isAdmin && !!selectedUserId,
  });

  useEffect(() => {
    if (benefitsData) {
      setBenefitsForm({
        ptoRateHoursPerYear: benefitsData.ptoRateHoursPerYear || "0",
        ptoUsedHours: benefitsData.ptoUsedHours || "0",
        sickDaysPerYear: benefitsData.sickDaysPerYear || "0",
        sickDaysUsed: benefitsData.sickDaysUsed || "0",
        healthInsurance: benefitsData.healthInsurance || "",
        dentalInsurance: benefitsData.dentalInsurance || "",
        visionInsurance: benefitsData.visionInsurance || "",
        retirementPlan: benefitsData.retirementPlan || "",
        otherBenefits: benefitsData.otherBenefits || "",
        effectiveDate: benefitsData.effectiveDate || "",
        notes: benefitsData.notes || "",
      });
    } else {
      setBenefitsForm({
        ptoRateHoursPerYear: "0",
        ptoUsedHours: "0",
        sickDaysPerYear: "0",
        sickDaysUsed: "0",
        healthInsurance: "",
        dentalInsurance: "",
        visionInsurance: "",
        retirementPlan: "",
        otherBenefits: "",
        effectiveDate: "",
        notes: "",
      });
    }
  }, [benefitsData]);

  const tsWeekStart = startOfWeek(timesheetWeek, { weekStartsOn: 0 });
  const tsWeekEnd = endOfWeek(timesheetWeek, { weekStartsOn: 0 });
  const tsStartStr = format(tsWeekStart, "yyyy-MM-dd");
  const tsEndStr = format(tsWeekEnd, "yyyy-MM-dd");

  const { data: timesheetEntries, isLoading: timesheetLoading } = useQuery<(TimeClockEntry & { user?: User })[]>({
    queryKey: ["/api/time-clock/all", selectedUserId, tsStartStr, tsEndStr],
    queryFn: async () => {
      const res = await fetch(`/api/time-clock/all?userId=${selectedUserId}&startDate=${tsStartStr}&endDate=${tsEndStr}`);
      if (!res.ok) throw new Error("Failed to fetch timesheets");
      return res.json();
    },
    enabled: isAdmin && !!selectedUserId,
  });

  const prWeekStart = startOfWeek(payrollWeek, { weekStartsOn: 0 });
  const prWeekEnd = endOfWeek(payrollWeek, { weekStartsOn: 0 });
  const prStartStr = format(prWeekStart, "yyyy-MM-dd");
  const prEndStr = format(prWeekEnd, "yyyy-MM-dd");

  const { data: payrollData, isLoading: payrollLoading } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll", selectedUserId, prStartStr],
    queryFn: async () => {
      const res = await fetch(`/api/payroll?userId=${selectedUserId}&weekStart=${prStartStr}`);
      if (!res.ok) throw new Error("Failed to fetch payroll");
      return res.json();
    },
    enabled: isAdmin && !!selectedUserId,
  });

  const { data: payrollHistory } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll", selectedUserId, "history"],
    queryFn: async () => {
      const res = await fetch(`/api/payroll?userId=${selectedUserId}`);
      if (!res.ok) throw new Error("Failed to fetch payroll history");
      return res.json();
    },
    enabled: isAdmin && !!selectedUserId,
  });

  const currentPayroll = payrollData?.[0] || null;

  const savePayInfoMutation = useMutation({
    mutationFn: async (data: typeof payForm) => {
      const response = await apiRequest("PATCH", `/api/employees/${selectedUserId}/pay-info`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Pay Info Saved", description: "Employee pay information has been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const saveBenefitsMutation = useMutation({
    mutationFn: async (data: typeof benefitsForm) => {
      const response = await apiRequest("PUT", `/api/employee-benefits/${selectedUserId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee-benefits", selectedUserId] });
      setBenefitsEditing(false);
      toast({ title: "Benefits Saved", description: "Employee benefits have been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const editTimeClockMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: { clockInTime?: string; clockOutTime?: string; breakMinutes?: number; notes?: string } }) => {
      const response = await apiRequest("PATCH", `/api/time-clock/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/all", selectedUserId, tsStartStr, tsEndStr] });
      setEditEntryModalOpen(false);
      setEditingEntry(null);
      toast({ title: "Entry Updated", description: "Time clock entry has been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const compilePayrollMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/payroll/compile", {
        userId: selectedUserId,
        weekStart: prStartStr,
        weekEnd: prEndStr,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payroll", selectedUserId, prStartStr] });
      queryClient.invalidateQueries({ queryKey: ["/api/payroll", selectedUserId, "history"] });
      toast({ title: "Payroll Compiled", description: "Payroll has been compiled for the selected week." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updatePayrollStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await apiRequest("PATCH", `/api/payroll/${id}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payroll", selectedUserId, prStartStr] });
      queryClient.invalidateQueries({ queryKey: ["/api/payroll", selectedUserId, "history"] });
      toast({ title: "Status Updated", description: "Payroll status has been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filteredUsers = allUsers?.filter((u) => {
    const fullName = `${u.firstName || ""} ${u.lastName || ""} ${u.username}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  }) || [];

  const getTimesheetSummary = () => {
    if (!timesheetEntries) return { total: 0, regular: 0, overtime: 0 };
    let totalMinutes = 0;
    timesheetEntries.forEach((entry) => {
      if (entry.clockOutTime) {
        const clockIn = new Date(entry.clockInTime);
        const clockOut = new Date(entry.clockOutTime);
        const mins = (clockOut.getTime() - clockIn.getTime()) / 60000 - (entry.breakMinutes || 0);
        totalMinutes += Math.max(0, mins);
      }
    });
    const totalHours = Math.round((totalMinutes / 60) * 100) / 100;
    const regular = Math.min(totalHours, 40);
    const overtime = Math.max(0, totalHours - 40);
    return { total: totalHours, regular: Math.round(regular * 100) / 100, overtime: Math.round(overtime * 100) / 100 };
  };

  const handleEditEntry = (entry: TimeClockEntry) => {
    setEditingEntry(entry);
    const clockIn = new Date(entry.clockInTime);
    const clockInStr = format(clockIn, "yyyy-MM-dd'T'HH:mm");
    const clockOutStr = entry.clockOutTime ? format(new Date(entry.clockOutTime), "yyyy-MM-dd'T'HH:mm") : "";
    setEditFormData({
      clockInTime: clockInStr,
      clockOutTime: clockOutStr,
      breakMinutes: entry.breakMinutes || 0,
      notes: entry.notes || "",
    });
    setEditEntryModalOpen(true);
  };

  const handleSaveEditEntry = () => {
    if (!editingEntry) return;
    editTimeClockMutation.mutate({
      id: editingEntry.id,
      data: {
        clockInTime: editFormData.clockInTime,
        clockOutTime: editFormData.clockOutTime || undefined,
        breakMinutes: editFormData.breakMinutes,
        notes: editFormData.notes,
      },
    });
  };

  const getPayrollStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Paid</Badge>;
      case "processed":
        return <Badge className="bg-blue-100 text-blue-800"><FileText className="h-3 w-3 mr-1" />Processed</Badge>;
      case "draft":
      default:
        return <Badge className="bg-amber-100 text-amber-800"><FileText className="h-3 w-3 mr-1" />Draft</Badge>;
    }
  };

  const getEmploymentBadge = (type: string | null) => {
    switch (type) {
      case "full-time":
        return <Badge className="bg-green-100 text-green-800">Full-Time</Badge>;
      case "part-time":
        return <Badge className="bg-blue-100 text-blue-800">Part-Time</Badge>;
      case "contract":
        return <Badge className="bg-amber-100 text-amber-800">Contract</Badge>;
      default:
        return <Badge variant="secondary">Not Set</Badge>;
    }
  };

  if (!isAdmin) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">You need admin permissions to access HR & Payroll.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (selectedUserId && selectedUser) {
    const tsSummary = getTimesheetSummary();
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => { setSelectedUserId(null); setBenefitsEditing(false); setActiveTab("pay-info"); }}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Employees
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {selectedUser.firstName || ""} {selectedUser.lastName || selectedUser.username}
            </h1>
            <p className="text-muted-foreground">@{selectedUser.username}</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pay-info" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Pay Info
            </TabsTrigger>
            <TabsTrigger value="benefits" className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
              Benefits & PTO
            </TabsTrigger>
            <TabsTrigger value="timesheets" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Timesheets
            </TabsTrigger>
            <TabsTrigger value="payroll" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Payroll
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pay-info" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Pay Information
                </CardTitle>
                <CardDescription>Set position, employment type, and wage details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Position Title</Label>
                    <Input
                      value={payForm.positionTitle}
                      onChange={(e) => setPayForm({ ...payForm, positionTitle: e.target.value })}
                      placeholder="e.g., Groomer, Manager"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Employment Type</Label>
                    <Select value={payForm.employmentType} onValueChange={(v) => setPayForm({ ...payForm, employmentType: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full-time">Full-Time</SelectItem>
                        <SelectItem value="part-time">Part-Time</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Wage Type</Label>
                    <Select value={payForm.wageType} onValueChange={(v) => setPayForm({ ...payForm, wageType: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select wage type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="salary">Salary</SelectItem>
                        <SelectItem value="commission">Commission</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Wage Amount</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={payForm.wageAmount}
                      onChange={(e) => setPayForm({ ...payForm, wageAmount: e.target.value })}
                      placeholder={payForm.wageType === "salary" ? "Annual salary" : "Hourly rate"}
                    />
                  </div>
                  {payForm.wageType === "commission" && (
                    <div className="space-y-2">
                      <Label>Commission Rate (%)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={payForm.commissionRate}
                        onChange={(e) => setPayForm({ ...payForm, commissionRate: e.target.value })}
                        placeholder="e.g., 10"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Hire Date</Label>
                    <Input
                      type="date"
                      value={payForm.hireDate}
                      onChange={(e) => setPayForm({ ...payForm, hireDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-4">
                  <Button onClick={() => savePayInfoMutation.mutate(payForm)} disabled={savePayInfoMutation.isPending}>
                    <Save className="h-4 w-4 mr-2" />
                    {savePayInfoMutation.isPending ? "Saving..." : "Save Pay Info"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="benefits" className="space-y-6">
            {!benefitsEditing ? (
              <>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Gift className="h-5 w-5" />
                        Benefits & PTO
                      </CardTitle>
                      <CardDescription>Employee benefits and paid time off</CardDescription>
                    </div>
                    <Button onClick={() => setBenefitsEditing(true)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Benefits
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">PTO Hours / Year</p>
                        <p className="text-2xl font-bold">{benefitsData?.ptoRateHoursPerYear || "0"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">PTO Hours Used</p>
                        <p className="text-2xl font-bold">{benefitsData?.ptoUsedHours || "0"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">PTO Remaining</p>
                        <p className="text-2xl font-bold text-green-600">
                          {(parseFloat(benefitsData?.ptoRateHoursPerYear || "0") - parseFloat(benefitsData?.ptoUsedHours || "0")).toFixed(1)}
                        </p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Sick Days / Year</p>
                        <p className="text-2xl font-bold">{benefitsData?.sickDaysPerYear || "0"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Sick Days Used</p>
                        <p className="text-2xl font-bold">{benefitsData?.sickDaysUsed || "0"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Sick Days Remaining</p>
                        <p className="text-2xl font-bold text-green-600">
                          {(parseFloat(benefitsData?.sickDaysPerYear || "0") - parseFloat(benefitsData?.sickDaysUsed || "0")).toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Health Insurance</p>
                        <p className="font-medium">{benefitsData?.healthInsurance || "Not Set"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Dental Insurance</p>
                        <p className="font-medium">{benefitsData?.dentalInsurance || "Not Set"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Vision Insurance</p>
                        <p className="font-medium">{benefitsData?.visionInsurance || "Not Set"}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-muted-foreground">Retirement Plan</p>
                        <p className="font-medium">{benefitsData?.retirementPlan || "Not Set"}</p>
                      </div>
                    </div>
                    {benefitsData?.otherBenefits && (
                      <div className="bg-slate-50 rounded-xl p-4 mt-4">
                        <p className="text-sm text-muted-foreground">Other Benefits</p>
                        <p className="font-medium">{benefitsData.otherBenefits}</p>
                      </div>
                    )}
                    {benefitsData?.effectiveDate && (
                      <p className="text-sm text-muted-foreground mt-4">Effective Date: {benefitsData.effectiveDate}</p>
                    )}
                    {benefitsData?.notes && (
                      <div className="bg-slate-50 rounded-xl p-4 mt-4">
                        <p className="text-sm text-muted-foreground">Notes</p>
                        <p className="font-medium">{benefitsData.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Gift className="h-5 w-5" />
                    Edit Benefits & PTO
                  </CardTitle>
                  <CardDescription>Update employee benefits and paid time off</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>PTO Hours / Year</Label>
                      <Input
                        type="number"
                        step="0.5"
                        value={benefitsForm.ptoRateHoursPerYear}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, ptoRateHoursPerYear: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>PTO Hours Used</Label>
                      <Input
                        type="number"
                        step="0.5"
                        value={benefitsForm.ptoUsedHours}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, ptoUsedHours: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Sick Days / Year</Label>
                      <Input
                        type="number"
                        step="0.5"
                        value={benefitsForm.sickDaysPerYear}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, sickDaysPerYear: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Sick Days Used</Label>
                      <Input
                        type="number"
                        step="0.5"
                        value={benefitsForm.sickDaysUsed}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, sickDaysUsed: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Health Insurance</Label>
                      <Input
                        value={benefitsForm.healthInsurance}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, healthInsurance: e.target.value })}
                        placeholder="e.g., Blue Cross PPO"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Dental Insurance</Label>
                      <Input
                        value={benefitsForm.dentalInsurance}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, dentalInsurance: e.target.value })}
                        placeholder="e.g., Delta Dental"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Vision Insurance</Label>
                      <Input
                        value={benefitsForm.visionInsurance}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, visionInsurance: e.target.value })}
                        placeholder="e.g., VSP"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Retirement Plan</Label>
                      <Input
                        value={benefitsForm.retirementPlan}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, retirementPlan: e.target.value })}
                        placeholder="e.g., 401(k) with 3% match"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Other Benefits</Label>
                      <Textarea
                        value={benefitsForm.otherBenefits}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, otherBenefits: e.target.value })}
                        placeholder="Any additional benefits..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Effective Date</Label>
                      <Input
                        type="date"
                        value={benefitsForm.effectiveDate}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, effectiveDate: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Notes</Label>
                      <Textarea
                        value={benefitsForm.notes}
                        onChange={(e) => setBenefitsForm({ ...benefitsForm, notes: e.target.value })}
                        placeholder="Internal notes..."
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" onClick={() => setBenefitsEditing(false)}>Cancel</Button>
                    <Button onClick={() => saveBenefitsMutation.mutate(benefitsForm)} disabled={saveBenefitsMutation.isPending}>
                      <Save className="h-4 w-4 mr-2" />
                      {saveBenefitsMutation.isPending ? "Saving..." : "Save Benefits"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="timesheets" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5" />
                      Timesheets
                    </CardTitle>
                    <CardDescription>Time clock entries for the selected week</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setTimesheetWeek(subWeeks(timesheetWeek, 1))}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-sm font-medium min-w-[200px] text-center">
                      {format(tsWeekStart, "MMM d")} - {format(tsWeekEnd, "MMM d, yyyy")}
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setTimesheetWeek(addWeeks(timesheetWeek, 1))}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {timesheetLoading ? (
                  <div className="animate-pulse space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                ) : timesheetEntries && timesheetEntries.length > 0 ? (
                  <div className="space-y-3">
                    {timesheetEntries.map((entry) => {
                      const clockIn = new Date(entry.clockInTime);
                      const clockOut = entry.clockOutTime ? new Date(entry.clockOutTime) : null;
                      const totalMins = clockOut ? (clockOut.getTime() - clockIn.getTime()) / 60000 - (entry.breakMinutes || 0) : 0;
                      const hours = Math.round((totalMins / 60) * 100) / 100;

                      return (
                        <div key={entry.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                          <div className="flex items-center gap-4">
                            <div className="text-center min-w-[80px]">
                              <p className="text-sm font-medium">{format(clockIn, "EEE")}</p>
                              <p className="text-xs text-muted-foreground">{format(clockIn, "MMM d")}</p>
                            </div>
                            <div>
                              <p className="font-medium">
                                {format(clockIn, "h:mm a")} - {clockOut ? format(clockOut, "h:mm a") : "Active"}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Break: {entry.breakMinutes || 0} min
                                {entry.notes && ` • ${entry.notes}`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="font-bold">{hours > 0 ? `${hours}h` : "Active"}</p>
                              <Badge variant={clockOut ? "secondary" : "default"} className={clockOut ? "" : "bg-green-100 text-green-800"}>
                                {clockOut ? "Complete" : "Active"}
                              </Badge>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => handleEditEntry(entry)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                    <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t">
                      <div className="bg-blue-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Total Hours</p>
                        <p className="text-2xl font-bold text-blue-700">{tsSummary.total}</p>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Regular Hours</p>
                        <p className="text-2xl font-bold text-green-700">{tsSummary.regular}</p>
                      </div>
                      <div className="bg-amber-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Overtime</p>
                        <p className="text-2xl font-bold text-amber-700">{tsSummary.overtime}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No time entries for this week</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payroll" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      Payroll
                    </CardTitle>
                    <CardDescription>Compiled payroll for the selected week</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setPayrollWeek(subWeeks(payrollWeek, 1))}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-sm font-medium min-w-[200px] text-center">
                      {format(prWeekStart, "MMM d")} - {format(prWeekEnd, "MMM d, yyyy")}
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setPayrollWeek(addWeeks(payrollWeek, 1))}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {payrollLoading ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-32 bg-gray-200 rounded"></div>
                  </div>
                ) : currentPayroll ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Week of {currentPayroll.weekStart}</h3>
                      {getPayrollStatusBadge(currentPayroll.status)}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                      <div className="bg-slate-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Total Hours</p>
                        <p className="text-xl font-bold">{currentPayroll.totalHours}</p>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Regular</p>
                        <p className="text-xl font-bold text-green-700">{currentPayroll.regularHours}</p>
                      </div>
                      <div className="bg-amber-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Overtime</p>
                        <p className="text-xl font-bold text-amber-700">{currentPayroll.overtimeHours}</p>
                      </div>
                      <div className="bg-blue-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Pay Rate</p>
                        <p className="text-xl font-bold text-blue-700">${currentPayroll.payRate}</p>
                      </div>
                      <div className="bg-purple-50 rounded-xl p-4 text-center">
                        <p className="text-sm text-muted-foreground">Gross Pay</p>
                        <p className="text-xl font-bold text-purple-700">${parseFloat(currentPayroll.grossPay).toFixed(2)}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      {currentPayroll.status === "draft" && (
                        <Button
                          onClick={() => updatePayrollStatusMutation.mutate({ id: currentPayroll.id, status: "processed" })}
                          disabled={updatePayrollStatusMutation.isPending}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Mark as Processed
                        </Button>
                      )}
                      {currentPayroll.status === "processed" && (
                        <Button
                          onClick={() => updatePayrollStatusMutation.mutate({ id: currentPayroll.id, status: "paid" })}
                          disabled={updatePayrollStatusMutation.isPending}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Mark as Paid
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground mb-4">No payroll compiled for this week</p>
                    <Button
                      onClick={() => compilePayrollMutation.mutate()}
                      disabled={compilePayrollMutation.isPending}
                    >
                      <DollarSign className="h-4 w-4 mr-2" />
                      {compilePayrollMutation.isPending ? "Compiling..." : "Compile Payroll"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {payrollHistory && payrollHistory.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Payroll History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {payrollHistory.map((period) => (
                      <div key={period.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                        <div>
                          <p className="font-medium">{period.weekStart} to {period.weekEnd}</p>
                          <p className="text-sm text-muted-foreground">
                            {period.totalHours}h total • ${parseFloat(period.grossPay).toFixed(2)} gross
                          </p>
                        </div>
                        {getPayrollStatusBadge(period.status)}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={editEntryModalOpen} onOpenChange={setEditEntryModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Time Entry</DialogTitle>
              <DialogDescription>Modify the time clock entry details</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Clock In</Label>
                <Input
                  type="datetime-local"
                  value={editFormData.clockInTime}
                  onChange={(e) => setEditFormData({ ...editFormData, clockInTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Clock Out</Label>
                <Input
                  type="datetime-local"
                  value={editFormData.clockOutTime}
                  onChange={(e) => setEditFormData({ ...editFormData, clockOutTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Break Minutes</Label>
                <Input
                  type="number"
                  value={editFormData.breakMinutes}
                  onChange={(e) => setEditFormData({ ...editFormData, breakMinutes: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={editFormData.notes}
                  onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditEntryModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveEditEntry} disabled={editTimeClockMutation.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {editTimeClockMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Users className="h-8 w-8" />
          HR & Payroll
        </h1>
        <p className="text-muted-foreground mt-1">Manage employee pay, benefits, timesheets, and payroll</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search employees by name or username..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {usersLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-gray-200 rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : filteredUsers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((user) => (
            <Card
              key={user.id}
              className="cursor-pointer hover:shadow-md transition-shadow rounded-xl"
              onClick={() => setSelectedUserId(user.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {user.firstName || ""} {user.lastName || user.username}
                  </CardTitle>
                  {getEmploymentBadge(user.employmentType)}
                </div>
                <CardDescription>@{user.username}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {user.positionTitle && (
                  <div className="flex items-center gap-2 text-sm">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <span>{user.positionTitle}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {user.wageType
                      ? `${user.wageType === "salary" ? "Salary" : user.wageType === "hourly" ? "Hourly" : "Commission"}: $${user.wageAmount || "0"}`
                      : "Pay not set"}
                  </span>
                </div>
                {user.hireDate && (
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Hired: {user.hireDate}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
            <p className="text-muted-foreground">
              {searchQuery ? "No employees match your search" : "No employees found"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
