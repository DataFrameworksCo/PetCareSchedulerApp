import { useState } from "react";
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
import { 
  Clock, 
  LogIn, 
  LogOut, 
  Calendar,
  Timer,
  History,
  CalendarX,
  Plus,
  CheckCircle,
  XCircle,
  AlertCircle,
  Shield,
  Users,
  Edit,
  AlertTriangle,
  Search,
  Gift,
  Truck,
  Navigation,
  DollarSign,
  MapPin,
  PawPrint,
  Save,
  Trash2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { TimeClockEntry, StaffTimeOffRequest, Location, User, EmployeeBenefits, MileageEntry, MileageRate } from "@shared/schema";
import { format, differenceInMinutes, differenceInHours, startOfWeek, endOfWeek, parseISO } from "date-fns";

interface TimeOffRequestWithUser extends StaffTimeOffRequest {
  user?: User;
}

interface EmployeeTimeData {
  userId: number;
  user?: User;
  entries: (TimeClockEntry & { user?: User })[];
  timeOffRequests: TimeOffRequestWithUser[];
  totalHours: number;
  pendingRequests: number;
}

export default function TimeClockPage() {
  const { toast } = useToast();
  const { user: currentUser, permissions } = useAuth();
  const [timeOffModalOpen, setTimeOffModalOpen] = useState(false);
  const [clockNotes, setClockNotes] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [breakMinutes, setBreakMinutes] = useState<number>(0);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<TimeOffRequestWithUser | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);
  const [editEntryModalOpen, setEditEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<(TimeClockEntry & { user?: User }) | null>(null);
  const [editFormData, setEditFormData] = useState({
    clockInTime: "",
    clockOutTime: "",
    breakMinutes: 0,
    notes: "",
  });
  const [timesheetSearch, setTimesheetSearch] = useState("");
  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>("all");
  const [benefitsFormOpen, setBenefitsFormOpen] = useState(false);
  const [benefitsFormData, setBenefitsFormData] = useState({
    ptoRateHoursPerYear: "0",
    ptoUsedHours: "0",
    sickDaysPerYear: "0",
    sickDaysUsed: "0",
    healthInsurance: "",
    dentalInsurance: "",
    visionInsurance: "",
    retirementPlan: "",
    otherBenefits: "",
    notes: "",
    effectiveDate: "",
  });
  const [timeOffData, setTimeOffData] = useState({
    startDate: "",
    endDate: "",
    reason: "vacation" as string,
    notes: "",
  });

  const isAdmin = permissions?.users?.edit || false;

  const { data: clockStatus, isLoading: isLoadingStatus } = useQuery<{ isClockedIn: boolean; activeEntry?: TimeClockEntry }>({
    queryKey: ["/api/time-clock/status"],
    refetchInterval: 30000,
  });

  const { data: timeClockEntries } = useQuery<TimeClockEntry[]>({
    queryKey: ["/api/time-clock"],
  });

  const { data: myTimeOffRequests } = useQuery<StaffTimeOffRequest[]>({
    queryKey: ["/api/my-time-off"],
  });

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  // Admin: Get all time off requests (pending and recent)
  const { data: allTimeOffRequests } = useQuery<TimeOffRequestWithUser[]>({
    queryKey: ["/api/staff/time-off"],
    enabled: isAdmin,
  });

  // Admin: Get all time clock entries for all users
  const { data: allTimeClockEntries } = useQuery<(TimeClockEntry & { user?: User })[]>({
    queryKey: ["/api/time-clock/all"],
    enabled: isAdmin,
  });

  const { data: myMileageEntries } = useQuery<MileageEntry[]>({
    queryKey: ["/api/mileage/me"],
  });

  const { data: myMileageRate } = useQuery<MileageRate | { ratePerMile: string }>({
    queryKey: ["/api/mileage-rate/me"],
  });

  const { data: allMileageEntries } = useQuery<MileageEntry[]>({
    queryKey: ["/api/mileage/all"],
    enabled: isAdmin,
  });

  const { data: allMileageRates } = useQuery<MileageRate[]>({
    queryKey: ["/api/mileage-rates"],
    enabled: isAdmin,
  });

  const { data: allUsersForMileage } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: isAdmin,
  });

  const [mileageRateEditing, setMileageRateEditing] = useState<number | null>(null);
  const [mileageRateValue, setMileageRateValue] = useState("");
  const [mileageSearch, setMileageSearch] = useState("");

  const saveMileageRateMutation = useMutation({
    mutationFn: async ({ userId, ratePerMile }: { userId: number; ratePerMile: string }) => {
      const response = await apiRequest("PUT", `/api/mileage-rate/${userId}`, { ratePerMile });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mileage-rates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/mileage-rate/me"] });
      setMileageRateEditing(null);
      setMileageRateValue("");
      toast({ title: "Rate Updated", description: "Mileage rate has been saved." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update rate", variant: "destructive" });
    },
  });

  const deleteMileageMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/mileage/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mileage/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/mileage/all"] });
      toast({ title: "Entry Deleted", description: "Mileage entry removed." });
    },
  });

  const approveTimeOffMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: number; status: 'approved' | 'denied'; notes?: string }) => {
      const response = await apiRequest("PATCH", `/api/staff/time-off/${id}`, { status, adminNotes: notes });
      return response.json();
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/staff/time-off"], refetchType: 'active' });
      await queryClient.invalidateQueries({ queryKey: ["/api/my-time-off"], refetchType: 'active' });
      await queryClient.invalidateQueries({ queryKey: ["/api/calendar/time-off"], refetchType: 'active' });
      setApprovalModalOpen(false);
      setSelectedRequest(null);
      setAdminNotes("");
      toast({
        title: variables.status === 'approved' ? "Request Approved" : "Request Denied",
        description: `The time off request has been ${variables.status}. The team member will be notified.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update time off request",
        variant: "destructive",
      });
    },
  });

  const clockInMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/clock-in", {
        locationId: selectedLocation ? parseInt(selectedLocation) : null,
        notes: clockNotes || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      setClockNotes("");
      toast({
        title: "Clocked In",
        description: "You have successfully clocked in.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Clock In Failed",
        description: error.message || "Failed to clock in",
        variant: "destructive",
      });
    },
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/time-clock/clock-out", {
        locationId: selectedLocation ? parseInt(selectedLocation) : null,
        breakMinutes: breakMinutes || 0,
        notes: clockNotes || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      setClockNotes("");
      setBreakMinutes(0);
      toast({
        title: "Clocked Out",
        description: "You have successfully clocked out.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Clock Out Failed",
        description: error.message || "Failed to clock out",
        variant: "destructive",
      });
    },
  });

  const requestTimeOffMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/my-time-off", timeOffData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-time-off"] });
      queryClient.invalidateQueries({ queryKey: ["/api/staff/time-off"] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/time-off"] });
      setTimeOffModalOpen(false);
      setTimeOffData({ startDate: "", endDate: "", reason: "vacation", notes: "" });
      toast({
        title: "Time Off Requested",
        description: "Your time off request has been submitted for approval.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Request Failed",
        description: error.message || "Failed to submit time off request",
        variant: "destructive",
      });
    },
  });

  const { data: employeeBenefitsData } = useQuery<EmployeeBenefits | null>({
    queryKey: ["/api/employee-benefits", selectedEmployeeId],
    queryFn: async () => {
      if (!selectedEmployeeId) return null;
      const res = await fetch(`/api/employee-benefits/${selectedEmployeeId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: isAdmin && !!selectedEmployeeId && employeeModalOpen,
  });

  const saveBenefitsMutation = useMutation({
    mutationFn: async ({ userId, data }: { userId: number; data: typeof benefitsFormData }) => {
      const response = await apiRequest("PUT", `/api/employee-benefits/${userId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee-benefits"] });
      setBenefitsFormOpen(false);
      toast({
        title: "Benefits Updated",
        description: "Employee benefits and PTO have been saved.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save benefits",
        variant: "destructive",
      });
    },
  });

  const editTimeClockMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: { clockInTime?: string; clockOutTime?: string; breakMinutes?: number; notes?: string } }) => {
      const response = await apiRequest("PATCH", `/api/time-clock/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-clock"] });
      setEditEntryModalOpen(false);
      setEditingEntry(null);
      toast({
        title: "Entry Updated",
        description: "The time clock entry has been updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update time clock entry",
        variant: "destructive",
      });
    },
  });

  const formatDuration = (clockIn: Date, clockOut: Date | null, breakMins: number = 0) => {
    const end = clockOut || new Date();
    const totalMinutes = differenceInMinutes(end, clockIn) - breakMins;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  const groupedEmployees: EmployeeTimeData[] = (() => {
    if (!allTimeClockEntries) return [];
    
    const employeeMap = new Map<number, EmployeeTimeData>();
    
    allTimeClockEntries.forEach(entry => {
      if (!employeeMap.has(entry.userId)) {
        employeeMap.set(entry.userId, {
          userId: entry.userId,
          user: entry.user,
          entries: [],
          timeOffRequests: [],
          totalHours: 0,
          pendingRequests: 0,
        });
      }
      const employee = employeeMap.get(entry.userId)!;
      employee.entries.push(entry);
      
      const end = entry.clockOutTime ? new Date(entry.clockOutTime) : new Date();
      const minutes = differenceInMinutes(end, new Date(entry.clockInTime)) - (entry.breakMinutes || 0);
      employee.totalHours += minutes / 60;
    });

    if (allTimeOffRequests) {
      allTimeOffRequests.forEach(request => {
        const employee = employeeMap.get(request.userId);
        if (employee) {
          employee.timeOffRequests.push(request);
          if (request.status === 'pending') {
            employee.pendingRequests++;
          }
        }
      });
    }

    return Array.from(employeeMap.values()).sort((a, b) => {
      const nameA = a.user ? `${a.user.firstName || ''} ${a.user.lastName || ''}`.trim() : '';
      const nameB = b.user ? `${b.user.firstName || ''} ${b.user.lastName || ''}`.trim() : '';
      return nameA.localeCompare(nameB);
    });
  })();

  const selectedEmployee = selectedEmployeeId !== null 
    ? groupedEmployees.find(e => e.userId === selectedEmployeeId) || null 
    : null;

  const handleOpenEmployeeModal = (employee: EmployeeTimeData) => {
    setSelectedEmployeeId(employee.userId);
    setBenefitsFormOpen(false);
    setEmployeeModalOpen(true);
  };

  const handleOpenBenefitsForm = () => {
    if (employeeBenefitsData) {
      setBenefitsFormData({
        ptoRateHoursPerYear: employeeBenefitsData.ptoRateHoursPerYear || "0",
        ptoUsedHours: employeeBenefitsData.ptoUsedHours || "0",
        sickDaysPerYear: employeeBenefitsData.sickDaysPerYear || "0",
        sickDaysUsed: employeeBenefitsData.sickDaysUsed || "0",
        healthInsurance: employeeBenefitsData.healthInsurance || "",
        dentalInsurance: employeeBenefitsData.dentalInsurance || "",
        visionInsurance: employeeBenefitsData.visionInsurance || "",
        retirementPlan: employeeBenefitsData.retirementPlan || "",
        otherBenefits: employeeBenefitsData.otherBenefits || "",
        notes: employeeBenefitsData.notes || "",
        effectiveDate: employeeBenefitsData.effectiveDate || "",
      });
    } else {
      setBenefitsFormData({
        ptoRateHoursPerYear: "0", ptoUsedHours: "0", sickDaysPerYear: "0", sickDaysUsed: "0",
        healthInsurance: "", dentalInsurance: "", visionInsurance: "", retirementPlan: "",
        otherBenefits: "", notes: "", effectiveDate: "",
      });
    }
    setBenefitsFormOpen(true);
  };

  const handleApproveFromModal = (request: TimeOffRequestWithUser) => {
    setSelectedRequest(request);
    setApprovalModalOpen(true);
  };

  const handleEditEntry = (entry: TimeClockEntry & { user?: User }) => {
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

  const isOwnEmployee = (employeeUserId: number) => {
    return currentUser?.id === employeeUserId;
  };

  const getWeeklyHours = () => {
    if (!timeClockEntries) return 0;
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });
    
    let totalMinutes = 0;
    timeClockEntries.forEach(entry => {
      const clockIn = new Date(entry.clockInTime);
      if (clockIn >= weekStart && clockIn <= weekEnd) {
        const clockOut = entry.clockOutTime ? new Date(entry.clockOutTime) : new Date();
        totalMinutes += differenceInMinutes(clockOut, clockIn) - (entry.breakMinutes || 0);
      }
    });
    
    return Math.round(totalMinutes / 60 * 10) / 10;
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case "denied":
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Denied</Badge>;
      case "pending":
      default:
        return <Badge className="bg-yellow-100 text-yellow-800"><AlertCircle className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  const getReasonLabel = (reason: string) => {
    const labels: Record<string, string> = {
      vacation: "Vacation",
      sick: "Sick Leave",
      personal: "Personal",
      other: "Other",
    };
    return labels[reason] || reason;
  };

  if (isLoadingStatus) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const weeklyHours = getWeeklyHours();
  const currentShiftDuration = clockStatus?.activeEntry 
    ? formatDuration(new Date(clockStatus.activeEntry.clockInTime), null, 0)
    : "0h 0m";

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Time Clock</h1>
          <p className="text-muted-foreground">
            Clock in/out and manage your time off requests
          </p>
        </div>
        <Button onClick={() => setTimeOffModalOpen(true)} data-testid="button-request-time-off">
          <CalendarX className="h-4 w-4 mr-2" />
          Request Time Off
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className={clockStatus?.isClockedIn ? "border-green-500 border-2" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Current Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-4">
              {clockStatus?.isClockedIn ? (
                <>
                  <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full text-lg font-semibold mb-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    Clocked In
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Since {format(new Date(clockStatus.activeEntry!.clockInTime), "h:mm a")}
                  </p>
                  <p className="text-2xl font-bold mt-2">{currentShiftDuration}</p>
                </>
              ) : (
                <div className="inline-flex items-center gap-2 bg-gray-100 text-gray-600 px-4 py-2 rounded-full text-lg font-semibold">
                  <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                  Clocked Out
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Timer className="h-5 w-5" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-4">
              <p className="text-4xl font-bold">{weeklyHours}</p>
              <p className="text-sm text-muted-foreground">hours worked</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Time Off Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-4">
              <p className="text-4xl font-bold">{myTimeOffRequests?.filter(r => r.status === "pending").length || 0}</p>
              <p className="text-sm text-muted-foreground">pending requests</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Clock In / Out</CardTitle>
          <CardDescription>
            {clockStatus?.isClockedIn 
              ? "You are currently clocked in. Clock out when you're done."
              : "Clock in to start tracking your work time."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Location (optional)</Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger data-testid="select-location">
                  <SelectValue placeholder="Select a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations?.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id.toString()}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {clockStatus?.isClockedIn && (
              <div className="space-y-2">
                <Label>Break Time (minutes)</Label>
                <Select value={breakMinutes.toString()} onValueChange={(v) => setBreakMinutes(parseInt(v))}>
                  <SelectTrigger data-testid="select-break">
                    <SelectValue placeholder="No break" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">No break</SelectItem>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea 
              placeholder="Add any notes about this clock entry..."
              value={clockNotes}
              onChange={(e) => setClockNotes(e.target.value)}
              data-testid="input-notes"
            />
          </div>
          <div className="flex gap-4">
            {clockStatus?.isClockedIn ? (
              <Button 
                onClick={() => clockOutMutation.mutate()} 
                disabled={clockOutMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
                data-testid="button-clock-out"
              >
                <LogOut className="h-4 w-4 mr-2" />
                {clockOutMutation.isPending ? "Clocking Out..." : "Clock Out"}
              </Button>
            ) : (
              <Button 
                onClick={() => clockInMutation.mutate()} 
                disabled={clockInMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
                data-testid="button-clock-in"
              >
                <LogIn className="h-4 w-4 mr-2" />
                {clockInMutation.isPending ? "Clocking In..." : "Clock In"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history" data-testid="tab-history">
            <History className="h-4 w-4 mr-2" />
            Time Clock History
          </TabsTrigger>
          <TabsTrigger value="timeoff" data-testid="tab-timeoff">
            <CalendarX className="h-4 w-4 mr-2" />
            Time Off Requests
          </TabsTrigger>
          <TabsTrigger value="mileage" data-testid="tab-mileage">
            <Truck className="h-4 w-4 mr-2" />
            Mileage
          </TabsTrigger>
          {isAdmin && (
            <>
              <TabsTrigger value="admin-requests" data-testid="tab-admin-requests">
                <Shield className="h-4 w-4 mr-2" />
                Manage Requests
              </TabsTrigger>
              <TabsTrigger value="admin-timesheets" data-testid="tab-admin-timesheets">
                <Users className="h-4 w-4 mr-2" />
                All Timesheets
              </TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Recent Time Clock Entries</CardTitle>
            </CardHeader>
            <CardContent>
              {timeClockEntries && timeClockEntries.length > 0 ? (
                <div className="space-y-3">
                  {timeClockEntries.slice(0, 10).map((entry) => (
                    <div 
                      key={entry.id} 
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                      data-testid={`entry-${entry.id}`}
                    >
                      <div>
                        <p className="font-medium">
                          {format(new Date(entry.clockInTime), "EEEE, MMM d, yyyy")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(entry.clockInTime), "h:mm a")} - {" "}
                          {entry.clockOutTime 
                            ? format(new Date(entry.clockOutTime), "h:mm a")
                            : "In progress"}
                        </p>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          {formatDuration(new Date(entry.clockInTime), entry.clockOutTime ? new Date(entry.clockOutTime) : null, entry.breakMinutes || 0)}
                        </p>
                        {entry.breakMinutes ? (
                          <p className="text-xs text-muted-foreground">{entry.breakMinutes}m break</p>
                        ) : null}
                        <Badge variant={entry.status === "active" ? "default" : "secondary"}>
                          {entry.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No time clock entries yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeoff">
          <Card>
            <CardHeader>
              <CardTitle>Your Time Off Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {myTimeOffRequests && myTimeOffRequests.length > 0 ? (
                <div className="space-y-3">
                  {myTimeOffRequests.map((request) => (
                    <div 
                      key={request.id} 
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                      data-testid={`timeoff-${request.id}`}
                    >
                      <div>
                        <p className="font-medium">
                          {format(parseISO(request.startDate), "MMM d")} - {format(parseISO(request.endDate), "MMM d, yyyy")}
                        </p>
                        <p className="text-sm text-muted-foreground">{getReasonLabel(request.reason)}</p>
                        {request.notes && (
                          <p className="text-xs text-muted-foreground mt-1">{request.notes}</p>
                        )}
                        {request.adminNotes && (
                          <p className="text-xs text-blue-600 mt-1">Admin: {request.adminNotes}</p>
                        )}
                      </div>
                      <div className="text-right">
                        {getStatusBadge(request.status)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No time off requests yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mileage">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                Mileage Tracking
              </CardTitle>
              <CardDescription>
                Your delivery and pickup mileage. Use <strong>Pet Crate</strong> on your phone to log trips.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                const ratePerMile = parseFloat(myMileageRate?.ratePerMile || "0.67");
                const totalMiles = myMileageEntries?.reduce((sum, e) => sum + parseFloat(e.miles), 0) || 0;
                const totalReimbursement = totalMiles * ratePerMile;
                return (
                  <>
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 text-center">
                        <Navigation className="h-4 w-4 mx-auto text-amber-600 mb-1" />
                        <p className="text-lg font-bold">{totalMiles.toFixed(1)}</p>
                        <p className="text-xs text-muted-foreground">Total Miles</p>
                      </div>
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 text-center">
                        <DollarSign className="h-4 w-4 mx-auto text-green-600 mb-1" />
                        <p className="text-lg font-bold">${totalReimbursement.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">Reimbursement</p>
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 text-center">
                        <Truck className="h-4 w-4 mx-auto text-blue-600 mb-1" />
                        <p className="text-lg font-bold">{myMileageEntries?.length || 0}</p>
                        <p className="text-xs text-muted-foreground">Total Trips</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mb-4">Your rate: ${ratePerMile}/mile</p>
                    {myMileageEntries && myMileageEntries.length > 0 ? (
                      <div className="space-y-3">
                        {myMileageEntries.map((entry) => (
                          <div key={entry.id} className="flex items-start justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className={
                                  entry.tripType === "pickup" ? "border-blue-300 text-blue-700" :
                                  entry.tripType === "delivery" ? "border-green-300 text-green-700" :
                                  entry.tripType === "round-trip" ? "border-purple-300 text-purple-700" :
                                  "border-gray-300 text-gray-700"
                                }>
                                  {entry.tripType === "round-trip" ? "Round Trip" : entry.tripType.charAt(0).toUpperCase() + entry.tripType.slice(1)}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(entry.tripDate + "T00:00:00"), "MMM d, yyyy")}
                                </span>
                              </div>
                              {(entry.petName || entry.clientName) && (
                                <p className="text-sm font-medium">
                                  {entry.petName && <><PawPrint className="h-3 w-3 inline mr-1" />{entry.petName}</>}
                                  {entry.petName && entry.clientName && " — "}
                                  {entry.clientName}
                                </p>
                              )}
                              {(entry.startLocation || entry.endLocation) && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {entry.startLocation}{entry.startLocation && entry.endLocation && " → "}{entry.endLocation}
                                </p>
                              )}
                              {entry.notes && <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>}
                            </div>
                            <div className="text-right ml-3">
                              <p className="font-bold">{parseFloat(entry.miles).toFixed(1)} mi</p>
                              <p className="text-xs text-green-600">${(parseFloat(entry.miles) * ratePerMile).toFixed(2)}</p>
                              <button onClick={() => { if (confirm("Delete this entry?")) deleteMileageMutation.mutate(entry.id); }} className="text-xs text-red-400 hover:text-red-600 mt-1">
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Truck className="h-12 w-12 mx-auto opacity-30 mb-3" />
                        <p>No mileage entries yet</p>
                        <p className="text-xs mt-1">Use Pet Crate on your phone to log delivery trips</p>
                      </div>
                    )}
                  </>
                );
              })()}
            </CardContent>
          </Card>

          {isAdmin && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Employee Mileage Rates
                </CardTitle>
                <CardDescription>Set the per-mile reimbursement rate for each employee</CardDescription>
              </CardHeader>
              <CardContent>
                {allUsersForMileage && allUsersForMileage.length > 0 ? (
                  <div className="space-y-3">
                    {allUsersForMileage
                      .filter(u => {
                        if (!mileageSearch) return true;
                        const name = `${u.firstName || ""} ${u.lastName || ""} ${u.username}`.toLowerCase();
                        return name.includes(mileageSearch.toLowerCase());
                      })
                      .sort((a, b) => {
                        const nameA = `${a.firstName || ""} ${a.lastName || ""}`.trim() || a.username;
                        const nameB = `${b.firstName || ""} ${b.lastName || ""}`.trim() || b.username;
                        return nameA.localeCompare(nameB);
                      })
                      .map((user) => {
                        const rate = allMileageRates?.find(r => r.userId === user.id);
                        const currentRate = rate?.ratePerMile || "0.67";
                        const userEntries = allMileageEntries?.filter(e => e.userId === user.id) || [];
                        const userTotalMiles = userEntries.reduce((sum, e) => sum + parseFloat(e.miles), 0);
                        const userReimbursement = userTotalMiles * parseFloat(currentRate);
                        
                        return (
                          <div key={user.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                            <div>
                              <p className="font-medium">{user.firstName || user.lastName ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : user.username}</p>
                              <p className="text-xs text-muted-foreground">
                                {userEntries.length} trips • {userTotalMiles.toFixed(1)} miles • ${userReimbursement.toFixed(2)} total
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {mileageRateEditing === user.id ? (
                                <>
                                  <div className="flex items-center gap-1">
                                    <span className="text-sm">$</span>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={mileageRateValue}
                                      onChange={(e) => setMileageRateValue(e.target.value)}
                                      className="w-20 h-8"
                                    />
                                    <span className="text-xs text-muted-foreground">/mi</span>
                                  </div>
                                  <Button
                                    size="sm"
                                    onClick={() => saveMileageRateMutation.mutate({ userId: user.id, ratePerMile: mileageRateValue })}
                                    disabled={saveMileageRateMutation.isPending}
                                  >
                                    <Save className="h-3 w-3" />
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => setMileageRateEditing(null)}>
                                    Cancel
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Badge variant="outline" className="font-mono">${currentRate}/mi</Badge>
                                  <Button size="sm" variant="ghost" onClick={() => { setMileageRateEditing(user.id); setMileageRateValue(currentRate); }}>
                                    <Edit className="h-3 w-3" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">No employees found</p>
                )}
              </CardContent>
            </Card>
          )}

          {isAdmin && allMileageEntries && allMileageEntries.length > 0 && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  All Employee Mileage
                </CardTitle>
                <CardDescription>
                  <div className="flex items-center gap-2 mt-2">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by pet, client, or location..."
                      value={mileageSearch}
                      onChange={(e) => setMileageSearch(e.target.value)}
                      className="max-w-sm h-8"
                    />
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {allMileageEntries
                    .filter(e => {
                      if (!mileageSearch) return true;
                      const search = mileageSearch.toLowerCase();
                      return (e.petName?.toLowerCase().includes(search) || 
                              e.clientName?.toLowerCase().includes(search) || 
                              e.startLocation?.toLowerCase().includes(search) || 
                              e.endLocation?.toLowerCase().includes(search) ||
                              e.notes?.toLowerCase().includes(search));
                    })
                    .map((entry) => {
                      const entryUser = allUsersForMileage?.find(u => u.id === entry.userId);
                      const userName = entryUser ? `${entryUser.firstName || ""} ${entryUser.lastName || ""}`.trim() || entryUser.username : "Unknown";
                      const rate = allMileageRates?.find(r => r.userId === entry.userId);
                      const ratePerMile = parseFloat(rate?.ratePerMile || "0.67");
                      
                      return (
                        <div key={entry.id} className="flex items-start justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-medium text-blue-600">{userName}</span>
                              <Badge variant="outline" className={
                                entry.tripType === "pickup" ? "border-blue-300 text-blue-700" :
                                entry.tripType === "delivery" ? "border-green-300 text-green-700" :
                                entry.tripType === "round-trip" ? "border-purple-300 text-purple-700" :
                                "border-gray-300 text-gray-700"
                              }>
                                {entry.tripType === "round-trip" ? "Round Trip" : entry.tripType.charAt(0).toUpperCase() + entry.tripType.slice(1)}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(entry.tripDate + "T00:00:00"), "MMM d, yyyy")}
                              </span>
                            </div>
                            {(entry.petName || entry.clientName) && (
                              <p className="text-sm">
                                {entry.petName && <><PawPrint className="h-3 w-3 inline mr-1" />{entry.petName}</>}
                                {entry.petName && entry.clientName && " — "}
                                {entry.clientName}
                              </p>
                            )}
                            {(entry.startLocation || entry.endLocation) && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {entry.startLocation}{entry.startLocation && entry.endLocation && " → "}{entry.endLocation}
                              </p>
                            )}
                          </div>
                          <div className="text-right ml-3 flex-shrink-0">
                            <p className="font-bold">{parseFloat(entry.miles).toFixed(1)} mi</p>
                            <p className="text-xs text-green-600">${(parseFloat(entry.miles) * ratePerMile).toFixed(2)}</p>
                            <button onClick={() => { if (confirm("Delete this entry?")) deleteMileageMutation.mutate(entry.id); }} className="text-xs text-red-400 hover:text-red-600 mt-1">
                              <Trash2 className="h-3 w-3 inline" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {isAdmin && (
          <>
            <TabsContent value="admin-requests">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Manage Time Off Requests
                  </CardTitle>
                  <CardDescription>
                    Review and approve or deny time off requests from team members
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {allTimeOffRequests && allTimeOffRequests.length > 0 ? (
                    <>
                      <div className="flex flex-col sm:flex-row gap-3 mb-4">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Search by employee name..."
                            value={requestSearch}
                            onChange={(e) => setRequestSearch(e.target.value)}
                            className="pl-9"
                          />
                        </div>
                        <Select value={requestStatusFilter} onValueChange={setRequestStatusFilter}>
                          <SelectTrigger className="w-full sm:w-[160px]">
                            <SelectValue placeholder="Filter status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="denied">Denied</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    <div className="space-y-3">
                      {allTimeOffRequests
                        .filter((request) => {
                          const name = request.user ? `${request.user.firstName || ''} ${request.user.lastName || ''} ${request.user.username}`.toLowerCase() : '';
                          const matchesSearch = !requestSearch || name.includes(requestSearch.toLowerCase());
                          const matchesStatus = requestStatusFilter === 'all' || request.status === requestStatusFilter;
                          return matchesSearch && matchesStatus;
                        })
                        .sort((a, b) => {
                          if (a.status === 'pending' && b.status !== 'pending') return -1;
                          if (a.status !== 'pending' && b.status === 'pending') return 1;
                          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
                        })
                        .map((request) => (
                        <div 
                          key={request.id} 
                          className={`flex items-center justify-between p-4 rounded-lg border ${request.status === 'pending' ? 'bg-yellow-50 border-yellow-200' : 'bg-slate-50'}`}
                          data-testid={`admin-timeoff-${request.id}`}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold">
                                {request.user ? `${request.user.firstName || ''} ${request.user.lastName || ''}`.trim() || request.user.username : `User #${request.userId}`}
                              </p>
                              {getStatusBadge(request.status)}
                            </div>
                            <p className="text-sm font-medium">
                              {format(parseISO(request.startDate), "MMM d")} - {format(parseISO(request.endDate), "MMM d, yyyy")}
                            </p>
                            <p className="text-sm text-muted-foreground">{getReasonLabel(request.reason)}</p>
                            {request.notes && (
                              <p className="text-xs text-muted-foreground mt-1">Notes: {request.notes}</p>
                            )}
                            {request.adminNotes && (
                              <p className="text-xs text-blue-600 mt-1">Admin notes: {request.adminNotes}</p>
                            )}
                          </div>
                          {request.status === 'pending' && (
                            <div className="flex gap-2 ml-4">
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => {
                                  setSelectedRequest(request);
                                  setApprovalModalOpen(true);
                                }}
                                data-testid={`approve-${request.id}`}
                              >
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Review
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    </>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No time off requests to manage.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="admin-timesheets">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Team Timesheets
                  </CardTitle>
                  <CardDescription>
                    Click on an employee to view their timesheet details and manage time off requests
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by employee name..."
                      value={timesheetSearch}
                      onChange={(e) => setTimesheetSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  {groupedEmployees.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {groupedEmployees
                        .filter((employee) => {
                          if (!timesheetSearch) return true;
                          const name = employee.user ? `${employee.user.firstName || ''} ${employee.user.lastName || ''} ${employee.user.username}`.toLowerCase() : '';
                          return name.includes(timesheetSearch.toLowerCase());
                        })
                        .map((employee) => (
                        <div 
                          key={employee.userId} 
                          className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-primary hover:bg-slate-100 cursor-pointer transition-all"
                          onClick={() => handleOpenEmployeeModal(employee)}
                          data-testid={`employee-card-${employee.userId}`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <Users className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-semibold">
                                  {employee.user ? `${employee.user.firstName || ''} ${employee.user.lastName || ''}`.trim() || employee.user.username : `User #${employee.userId}`}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {employee.entries.length} time entries
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <div>
                              <p className="text-muted-foreground">Total Hours</p>
                              <p className="font-semibold text-lg">{employee.totalHours.toFixed(1)}h</p>
                            </div>
                            {employee.pendingRequests > 0 && (
                              <Badge variant="destructive" className="animate-pulse">
                                {employee.pendingRequests} pending
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No time clock entries found.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </>
        )}
      </Tabs>

      <Dialog open={timeOffModalOpen} onOpenChange={setTimeOffModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Time Off</DialogTitle>
            <DialogDescription>
              Submit a request for time off. Your request will be reviewed by an administrator.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <input 
                  type="date" 
                  value={timeOffData.startDate}
                  onChange={(e) => setTimeOffData({ ...timeOffData, startDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  data-testid="input-start-date"
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <input 
                  type="date" 
                  value={timeOffData.endDate}
                  onChange={(e) => setTimeOffData({ ...timeOffData, endDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  data-testid="input-end-date"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Select 
                value={timeOffData.reason} 
                onValueChange={(v) => setTimeOffData({ ...timeOffData, reason: v })}
              >
                <SelectTrigger data-testid="select-reason">
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vacation">Vacation</SelectItem>
                  <SelectItem value="sick">Sick Leave</SelectItem>
                  <SelectItem value="personal">Personal</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea 
                placeholder="Add any additional notes..."
                value={timeOffData.notes}
                onChange={(e) => setTimeOffData({ ...timeOffData, notes: e.target.value })}
                data-testid="input-timeoff-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTimeOffModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => requestTimeOffMutation.mutate()} 
              disabled={requestTimeOffMutation.isPending || !timeOffData.startDate || !timeOffData.endDate}
              data-testid="button-submit-timeoff"
            >
              {requestTimeOffMutation.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={approvalModalOpen} onOpenChange={setApprovalModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Time Off Request</DialogTitle>
            <DialogDescription>
              Approve or deny this time off request. The team member will be notified of your decision.
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="bg-slate-50 p-4 rounded-lg space-y-2">
                <p className="font-semibold">
                  {selectedRequest.user ? `${selectedRequest.user.firstName || ''} ${selectedRequest.user.lastName || ''}`.trim() || selectedRequest.user.username : `User #${selectedRequest.userId}`}
                </p>
                <p className="text-sm">
                  <strong>Dates:</strong> {format(parseISO(selectedRequest.startDate), "MMM d, yyyy")} - {format(parseISO(selectedRequest.endDate), "MMM d, yyyy")}
                </p>
                <p className="text-sm">
                  <strong>Reason:</strong> {getReasonLabel(selectedRequest.reason)}
                </p>
                {selectedRequest.notes && (
                  <p className="text-sm">
                    <strong>Notes:</strong> {selectedRequest.notes}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Admin Notes (optional)</Label>
                <Textarea 
                  placeholder="Add any notes for the team member..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  data-testid="input-admin-notes"
                />
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => {
              setApprovalModalOpen(false);
              setSelectedRequest(null);
              setAdminNotes("");
            }}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={() => selectedRequest && approveTimeOffMutation.mutate({ 
                id: selectedRequest.id, 
                status: 'denied', 
                notes: adminNotes 
              })}
              disabled={approveTimeOffMutation.isPending}
              data-testid="button-deny"
            >
              <XCircle className="h-4 w-4 mr-1" />
              Deny
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={() => selectedRequest && approveTimeOffMutation.mutate({ 
                id: selectedRequest.id, 
                status: 'approved', 
                notes: adminNotes 
              })}
              disabled={approveTimeOffMutation.isPending}
              data-testid="button-approve"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editEntryModalOpen} onOpenChange={setEditEntryModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Time Entry
            </DialogTitle>
            <DialogDescription>
              Modify the clock in/out times, break duration, or notes for this entry.
            </DialogDescription>
          </DialogHeader>
          {editingEntry && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Clock In Time</Label>
                <Input
                  type="datetime-local"
                  value={editFormData.clockInTime}
                  onChange={(e) => setEditFormData({ ...editFormData, clockInTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Clock Out Time</Label>
                <Input
                  type="datetime-local"
                  value={editFormData.clockOutTime}
                  onChange={(e) => setEditFormData({ ...editFormData, clockOutTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Break (minutes)</Label>
                <Select
                  value={editFormData.breakMinutes.toString()}
                  onValueChange={(v) => setEditFormData({ ...editFormData, breakMinutes: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No break" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">No break</SelectItem>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  placeholder="Add notes..."
                  value={editFormData.notes}
                  onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditEntryModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveEditEntry}
              disabled={editTimeClockMutation.isPending}
            >
              {editTimeClockMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={employeeModalOpen} onOpenChange={setEmployeeModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              {selectedEmployee?.user ? `${selectedEmployee.user.firstName || ''} ${selectedEmployee.user.lastName || ''}`.trim() || selectedEmployee.user.username : `User #${selectedEmployee?.userId}`}
            </DialogTitle>
            <DialogDescription>
              View timesheet details and manage time off requests
            </DialogDescription>
          </DialogHeader>
          
          {selectedEmployee && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg text-center">
                  <p className="text-2xl font-bold text-primary">{selectedEmployee.totalHours.toFixed(1)}h</p>
                  <p className="text-sm text-muted-foreground">Total Hours</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg text-center">
                  <p className="text-2xl font-bold">{selectedEmployee.entries.length}</p>
                  <p className="text-sm text-muted-foreground">Time Entries</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg text-center">
                  <p className="text-2xl font-bold text-amber-600">{selectedEmployee.pendingRequests}</p>
                  <p className="text-sm text-muted-foreground">Pending Requests</p>
                </div>
              </div>

              {isOwnEmployee(selectedEmployee.userId) && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>This is your own profile. You cannot edit your own timesheets or approve your own time off requests. Another admin must review them.</span>
                </div>
              )}

              {selectedEmployee.timeOffRequests.length > 0 && (
                <div>
                  <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                    <CalendarX className="h-5 w-5" />
                    Time Off Requests
                  </h3>
                  <div className="space-y-2">
                    {selectedEmployee.timeOffRequests.map((request) => (
                      <div 
                        key={request.id} 
                        className={`flex items-center justify-between p-3 rounded-lg border ${request.status === 'pending' ? 'bg-yellow-50 border-yellow-200' : 'bg-slate-50 border-slate-200'}`}
                      >
                        <div>
                          <p className="font-medium">
                            {format(parseISO(request.startDate), "MMM d")} - {format(parseISO(request.endDate), "MMM d, yyyy")}
                          </p>
                          <p className="text-sm text-muted-foreground">{getReasonLabel(request.reason)}</p>
                          {request.notes && (
                            <p className="text-xs text-muted-foreground mt-1">{request.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(request.status)}
                          {request.status === 'pending' && !isOwnEmployee(selectedEmployee.userId) && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleApproveFromModal(request)}
                            >
                              Review
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recent Time Entries
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {selectedEmployee.entries.slice(0, 15).map((entry) => (
                    <div 
                      key={entry.id} 
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                    >
                      <div>
                        <p className="font-medium">
                          {format(new Date(entry.clockInTime), "EEEE, MMM d, yyyy")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(entry.clockInTime), "h:mm a")} - {" "}
                          {entry.clockOutTime 
                            ? format(new Date(entry.clockOutTime), "h:mm a")
                            : "In progress"}
                        </p>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-semibold">
                            {formatDuration(new Date(entry.clockInTime), entry.clockOutTime ? new Date(entry.clockOutTime) : null, entry.breakMinutes || 0)}
                          </p>
                          {entry.breakMinutes ? (
                            <p className="text-xs text-muted-foreground">{entry.breakMinutes}m break</p>
                          ) : null}
                          <Badge variant={entry.status === "active" ? "default" : "secondary"} className="text-xs">
                            {entry.status}
                          </Badge>
                        </div>
                        {isAdmin && !isOwnEmployee(selectedEmployee.userId) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditEntry(entry)}
                            title="Edit entry"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <Gift className="h-5 w-5" />
                    Benefits & PTO
                  </h3>
                  {!isOwnEmployee(selectedEmployee.userId) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleOpenBenefitsForm}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      {employeeBenefitsData ? "Edit Benefits" : "Set Up Benefits"}
                    </Button>
                  )}
                </div>

                {employeeBenefitsData ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <p className="text-xs text-blue-600 font-medium">PTO Hours/Year</p>
                        <p className="text-lg font-bold text-blue-800">{employeeBenefitsData.ptoRateHoursPerYear || "0"}h</p>
                        <p className="text-xs text-blue-600">{employeeBenefitsData.ptoUsedHours || "0"}h used</p>
                      </div>
                      <div className="p-3 bg-amber-50 rounded-lg">
                        <p className="text-xs text-amber-600 font-medium">Sick Days/Year</p>
                        <p className="text-lg font-bold text-amber-800">{employeeBenefitsData.sickDaysPerYear || "0"}</p>
                        <p className="text-xs text-amber-600">{employeeBenefitsData.sickDaysUsed || "0"} used</p>
                      </div>
                    </div>
                    {(employeeBenefitsData.healthInsurance || employeeBenefitsData.dentalInsurance || employeeBenefitsData.visionInsurance || employeeBenefitsData.retirementPlan) && (
                      <div className="grid grid-cols-2 gap-2">
                        {employeeBenefitsData.healthInsurance && (
                          <div className="p-2 bg-slate-50 rounded text-sm">
                            <span className="text-muted-foreground">Health: </span>
                            <span className="font-medium">{employeeBenefitsData.healthInsurance}</span>
                          </div>
                        )}
                        {employeeBenefitsData.dentalInsurance && (
                          <div className="p-2 bg-slate-50 rounded text-sm">
                            <span className="text-muted-foreground">Dental: </span>
                            <span className="font-medium">{employeeBenefitsData.dentalInsurance}</span>
                          </div>
                        )}
                        {employeeBenefitsData.visionInsurance && (
                          <div className="p-2 bg-slate-50 rounded text-sm">
                            <span className="text-muted-foreground">Vision: </span>
                            <span className="font-medium">{employeeBenefitsData.visionInsurance}</span>
                          </div>
                        )}
                        {employeeBenefitsData.retirementPlan && (
                          <div className="p-2 bg-slate-50 rounded text-sm">
                            <span className="text-muted-foreground">Retirement: </span>
                            <span className="font-medium">{employeeBenefitsData.retirementPlan}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No benefits configured for this employee.</p>
                )}

                {benefitsFormOpen && (
                  <div className="mt-4 p-4 border rounded-lg bg-slate-50 space-y-4">
                    <h4 className="font-semibold text-sm">Edit Benefits & PTO</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">PTO Hours/Year</Label>
                        <Input
                          type="number"
                          step="0.5"
                          value={benefitsFormData.ptoRateHoursPerYear}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, ptoRateHoursPerYear: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">PTO Hours Used</Label>
                        <Input
                          type="number"
                          step="0.5"
                          value={benefitsFormData.ptoUsedHours}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, ptoUsedHours: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Sick Days/Year</Label>
                        <Input
                          type="number"
                          step="0.5"
                          value={benefitsFormData.sickDaysPerYear}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, sickDaysPerYear: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Sick Days Used</Label>
                        <Input
                          type="number"
                          step="0.5"
                          value={benefitsFormData.sickDaysUsed}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, sickDaysUsed: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Health Insurance</Label>
                        <Input
                          placeholder="e.g., Blue Cross PPO"
                          value={benefitsFormData.healthInsurance}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, healthInsurance: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Dental Insurance</Label>
                        <Input
                          placeholder="e.g., Delta Dental"
                          value={benefitsFormData.dentalInsurance}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, dentalInsurance: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Vision Insurance</Label>
                        <Input
                          placeholder="e.g., VSP"
                          value={benefitsFormData.visionInsurance}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, visionInsurance: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Retirement Plan</Label>
                        <Input
                          placeholder="e.g., 401k with 4% match"
                          value={benefitsFormData.retirementPlan}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, retirementPlan: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Other Benefits</Label>
                      <Textarea
                        placeholder="Any additional benefits..."
                        value={benefitsFormData.otherBenefits}
                        onChange={(e) => setBenefitsFormData({ ...benefitsFormData, otherBenefits: e.target.value })}
                        rows={2}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Effective Date</Label>
                        <Input
                          type="date"
                          value={benefitsFormData.effectiveDate}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, effectiveDate: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Notes</Label>
                        <Input
                          placeholder="Internal notes..."
                          value={benefitsFormData.notes}
                          onChange={(e) => setBenefitsFormData({ ...benefitsFormData, notes: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setBenefitsFormOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => saveBenefitsMutation.mutate({ userId: selectedEmployee.userId, data: benefitsFormData })}
                        disabled={saveBenefitsMutation.isPending}
                      >
                        {saveBenefitsMutation.isPending ? "Saving..." : "Save Benefits"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmployeeModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
