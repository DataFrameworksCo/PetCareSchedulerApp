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
  Search
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { TimeClockEntry, StaffTimeOffRequest, Location, User } from "@shared/schema";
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
    setEmployeeModalOpen(true);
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
