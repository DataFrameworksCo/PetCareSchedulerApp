import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Users, 
  Plus, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  Clock,
  Award,
  Target,
  BarChart3,
  Edit,
  Settings,
  CheckCircle,
  XCircle,
  AlertCircle,
  CalendarX
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Staff, StaffPerformance, StaffSchedule, StaffTimeOffRequest } from "@shared/schema";
import AddStaffModal from "@/components/add-staff-modal";
import TimeOffRequestModal from "@/components/time-off-request-modal";

type StaffMemberWithDetails = Staff & {
  performance: StaffPerformance[];
  schedules: StaffSchedule[];
  totalRevenue: number;
  totalCommission: number;
  appointmentsCompleted: number;
  averageRating: number;
  rebookingRate: number;
};

export default function StaffManagementPage() {
  const { toast } = useToast();
  const [timeRange, setTimeRange] = useState("30");
  const [selectedStaff, setSelectedStaff] = useState<number | null>(null);
  const [addStaffModalOpen, setAddStaffModalOpen] = useState(false);
  const [timeOffModalOpen, setTimeOffModalOpen] = useState(false);

  const { data: timeOffRequests } = useQuery<StaffTimeOffRequest[]>({
    queryKey: ["/api/staff/time-off"],
  });

  const { data: staff, isLoading } = useQuery<StaffMemberWithDetails[]>({
    queryKey: ["/api/staff", timeRange],
  });

  const { data: staffSchedules } = useQuery<StaffSchedule[]>({
    queryKey: ["/api/staff/schedules"],
  });

  const updateStaffMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest("PATCH", `/api/staff/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({
        title: "Staff updated",
        description: "Staff member updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating staff",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateTimeOffMutation = useMutation({
    mutationFn: async ({ id, status, adminNotes }: { id: number; status: string; adminNotes?: string }) => {
      const response = await apiRequest("PATCH", `/api/staff/time-off/${id}`, { status, adminNotes });
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff/time-off"] });
      toast({
        title: variables.status === "approved" ? "Time Off Approved" : "Time Off Denied",
        description: `The time off request has been ${variables.status}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating request",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getPerformanceLevel = (score: number) => {
    if (score >= 90) return { label: "Excellent", color: "bg-green-100 text-green-800" };
    if (score >= 80) return { label: "Good", color: "bg-blue-100 text-blue-800" };
    if (score >= 70) return { label: "Average", color: "bg-yellow-100 text-yellow-800" };
    return { label: "Needs Improvement", color: "bg-red-100 text-red-800" };
  };

  const getCommissionRate = (revenue: number) => {
    // Example commission structure - customize as needed
    if (revenue >= 5000) return 15; // 15% for top performers
    if (revenue >= 3000) return 12; // 12% for good performers
    if (revenue >= 1000) return 10; // 10% standard rate
    return 8; // 8% for new staff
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

  const getStaffNameById = (staffId: number) => {
    const member = staff?.find(s => s.id === staffId);
    return member ? `${member.firstName} ${member.lastName}` : `Staff #${staffId}`;
  };

  const pendingTimeOffRequests = timeOffRequests?.filter(r => r.status === "pending") || [];

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const totalStaff = staff?.length || 0;
  const totalRevenue = staff?.reduce((sum, member) => sum + member.totalRevenue, 0) || 0;
  const totalCommissions = staff?.reduce((sum, member) => sum + member.totalCommission, 0) || 0;
  const averagePerformance = totalStaff > 0 ? (staff?.reduce((sum, member) => sum + member.averageRating, 0) || 0) / totalStaff : 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
          <p className="text-muted-foreground">
            Monitor performance, schedules, and commission tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setTimeOffModalOpen(true)} data-testid="button-time-off">
            <Calendar className="h-4 w-4 mr-2" />
            Request Time Off
          </Button>
          <Button onClick={() => setAddStaffModalOpen(true)} data-testid="button-add-staff">
            <Plus className="h-4 w-4 mr-2" />
            Add Staff
          </Button>
        </div>
      </div>

      <AddStaffModal open={addStaffModalOpen} onOpenChange={setAddStaffModalOpen} />
      <TimeOffRequestModal open={timeOffModalOpen} onOpenChange={setTimeOffModalOpen} />

      {/* Staff Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStaff}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Commissions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalCommissions)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Performance</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averagePerformance.toFixed(1)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Time Off Approval Section */}
      {pendingTimeOffRequests.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <CalendarX className="h-5 w-5" />
              Pending Time Off Requests ({pendingTimeOffRequests.length})
            </CardTitle>
            <CardDescription>Review and approve or deny staff time off requests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingTimeOffRequests.map((request) => (
                <div 
                  key={request.id} 
                  className="flex items-center justify-between p-4 bg-white rounded-lg border shadow-sm"
                  data-testid={`timeoff-request-${request.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold">{getStaffNameById(request.staffId)}</p>
                      <Badge variant="outline">{getReasonLabel(request.reason)}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()}
                    </p>
                    {request.notes && (
                      <p className="text-sm text-gray-600 mt-1 italic">"{request.notes}"</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => updateTimeOffMutation.mutate({ id: request.id, status: "denied" })}
                      disabled={updateTimeOffMutation.isPending}
                      data-testid={`button-deny-${request.id}`}
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Deny
                    </Button>
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => updateTimeOffMutation.mutate({ id: request.id, status: "approved" })}
                      disabled={updateTimeOffMutation.isPending}
                      data-testid={`button-approve-${request.id}`}
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Time Off Requests */}
      {timeOffRequests && timeOffRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              All Time Off Requests
            </CardTitle>
            <CardDescription>History of all time off requests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {timeOffRequests.slice(0, 10).map((request) => (
                <div 
                  key={request.id} 
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  data-testid={`timeoff-history-${request.id}`}
                >
                  <div>
                    <p className="font-medium">{getStaffNameById(request.staffId)}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()} • {getReasonLabel(request.reason)}
                    </p>
                  </div>
                  <div>
                    {getStatusBadge(request.status)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Staff Members */}
      {staff?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No staff members</h3>
            <p className="text-muted-foreground text-center mb-4">
              Add your first staff member to start tracking performance
            </p>
            <Button onClick={() => setAddStaffModalOpen(true)} data-testid="button-add-first-staff">
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Staff Member
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {staff?.map((member) => {
            const performance = getPerformanceLevel(member.averageRating * 20); // Convert 5-star to 100-point scale
            const commissionRate = getCommissionRate(member.totalRevenue);
            
            return (
              <Card key={member.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        {member.firstName} {member.lastName}
                        <Badge variant="outline">{member.positionTitle || "Staff"}</Badge>
                      </CardTitle>
                      <CardDescription>
                        {member.email} • Member since {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'N/A'}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={performance.color}>
                        {performance.label}
                      </Badge>
                      <Badge variant={member.isActive ? "default" : "secondary"}>
                        {member.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Performance Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Revenue Generated</p>
                      <p className="text-lg font-semibold">{formatCurrency(member.totalRevenue)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Commission Earned</p>
                      <p className="text-lg font-semibold">{formatCurrency(member.totalCommission)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Appointments</p>
                      <p className="text-lg font-semibold">{member.appointmentsCompleted}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Avg Rating</p>
                      <p className="text-lg font-semibold">{(member.averageRating ?? 0).toFixed(1)} ⭐</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Rebooking Rate</p>
                      <p className="text-lg font-semibold">{(member.rebookingRate ?? 0).toFixed(1)}%</p>
                    </div>
                  </div>

                  {/* Commission Structure */}
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-900">Current Commission Rate</p>
                        <p className="text-lg font-semibold text-green-800">{commissionRate}%</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-green-700">Next tier at</p>
                        <p className="text-sm font-medium text-green-800">
                          {member.totalRevenue < 1000 ? formatCurrency(1000) :
                           member.totalRevenue < 3000 ? formatCurrency(3000) :
                           member.totalRevenue < 5000 ? formatCurrency(5000) : "Max tier reached"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Recent Performance */}
                  {member.performance.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Recent Performance</h4>
                      {member.performance.slice(0, 3).map((perf) => (
                        <div key={perf.id} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">
                              Week of {new Date(perf.periodStart).toLocaleDateString()}
                            </span>
                            <Badge variant="outline">
                              {perf.appointmentsCompleted} appointments
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">Revenue</p>
                              <p className="font-medium">{formatCurrency(parseFloat(perf.totalRevenue || "0"))}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Commission</p>
                              <p className="font-medium">{formatCurrency(parseFloat(perf.commissionEarned || "0"))}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Rebooking Rate</p>
                              <p className="font-medium">{parseFloat(perf.rebookingRate || "0").toFixed(1)}%</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Upcoming Schedule */}
                  {member.schedules.length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-medium text-sm text-blue-900 mb-2">This Week's Schedule</h4>
                      <div className="space-y-1">
                        {member.schedules.slice(0, 3).map((schedule) => (
                          <div key={schedule.id} className="flex items-center justify-between text-sm">
                            <span className="text-blue-700">
                              {new Date(schedule.date).toLocaleDateString()} - {schedule.scheduleType || 'regular'}
                            </span>
                            <span className="text-blue-600">
                              {schedule.startTime} - {schedule.endTime}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t mt-4">
                    <div className="text-sm text-muted-foreground">
                      Member since: {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'N/A'}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Calendar className="h-4 w-4 mr-1" />
                        Schedule
                      </Button>
                      <Button variant="outline" size="sm">
                        <BarChart3 className="h-4 w-4 mr-1" />
                        Performance
                      </Button>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Performance Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Performance Insights
          </CardTitle>
          <CardDescription>Team performance analysis and recommendations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {averagePerformance < 3.5 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-900 mb-2">Performance Training Needed</h4>
                <p className="text-sm text-yellow-700">
                  Average team performance is below target. Consider additional training or support.
                </p>
              </div>
            )}

            {staff?.some(member => member.rebookingRate < 50) && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-900 mb-2">Low Rebooking Rates</h4>
                <p className="text-sm text-red-700">
                  Some staff members have low client rebooking rates. Review service quality and client communication.
                </p>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Commission Optimization</h4>
              <p className="text-sm text-blue-700">
                Consider adjusting commission tiers to motivate higher performance levels.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}