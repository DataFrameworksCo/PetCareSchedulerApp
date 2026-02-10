import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  User as UserIcon,
  Calendar,
  Clock,
  Heart,
  Shield,
  Gift,
  Stethoscope,
  Eye,
  PiggyBank,
  FileText,
  CalendarDays,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

interface EmployeeBenefitsData {
  id: number;
  organizationId: number;
  userId: number;
  ptoRateHoursPerYear: string | null;
  ptoUsedHours: string | null;
  sickDaysPerYear: string | null;
  sickDaysUsed: string | null;
  healthInsurance: string | null;
  dentalInsurance: string | null;
  visionInsurance: string | null;
  retirementPlan: string | null;
  otherBenefits: string | null;
  notes: string | null;
  effectiveDate: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

interface TimeOffRequest {
  id: number;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  notes: string | null;
  adminNotes: string | null;
  createdAt: string | null;
}

export default function MyProfilePage() {
  const { user } = useAuth();

  const { data: benefits, isLoading: benefitsLoading } = useQuery<EmployeeBenefitsData | null>({
    queryKey: ["/api/employee-benefits/me"],
  });

  const { data: timeOffRequests } = useQuery<TimeOffRequest[]>({
    queryKey: ["/api/my-time-off"],
  });

  const ptoRate = parseFloat(benefits?.ptoRateHoursPerYear || "0");
  const ptoUsed = parseFloat(benefits?.ptoUsedHours || "0");
  const ptoRemaining = Math.max(0, ptoRate - ptoUsed);
  const sickDaysTotal = parseFloat(benefits?.sickDaysPerYear || "0");
  const sickDaysUsed = parseFloat(benefits?.sickDaysUsed || "0");
  const sickDaysRemaining = Math.max(0, sickDaysTotal - sickDaysUsed);

  const approvedTimeOff = timeOffRequests?.filter(r => r.status === "approved") || [];
  const pendingTimeOff = timeOffRequests?.filter(r => r.status === "pending") || [];

  const getReasonLabel = (reason: string) => {
    const labels: Record<string, string> = { vacation: "Vacation", sick: "Sick Leave", personal: "Personal", other: "Other" };
    return labels[reason] || reason;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved": return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case "denied": return <Badge variant="destructive">Denied</Badge>;
      case "pending": return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <UserIcon className="h-6 w-6" />
          My Profile
        </h1>
        <p className="text-muted-foreground mt-1">View your personal information, benefits, and PTO balance</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="h-5 w-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">
                {user?.firstName && user?.lastName
                  ? `${user.firstName} ${user.lastName}`
                  : user?.username || "N/A"}
              </span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">Username</span>
              <span className="font-medium">{user?.username || "N/A"}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{user?.email || "N/A"}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              PTO & Sick Leave Balance
            </CardTitle>
            <CardDescription>Your current time off balances</CardDescription>
          </CardHeader>
          <CardContent>
            {benefitsLoading ? (
              <p className="text-muted-foreground text-center py-4">Loading...</p>
            ) : benefits ? (
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-blue-700">PTO Hours</span>
                    <span className="text-xs text-blue-600">{ptoRate}h/year</span>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="text-3xl font-bold text-blue-800">{ptoRemaining}</span>
                    <span className="text-sm text-blue-600 mb-1">hours remaining</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${ptoRate > 0 ? Math.min(100, (ptoRemaining / ptoRate) * 100) : 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-blue-600 mt-1">{ptoUsed}h used of {ptoRate}h</p>
                </div>

                <div className="p-4 bg-amber-50 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-amber-700">Sick Days</span>
                    <span className="text-xs text-amber-600">{sickDaysTotal} days/year</span>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="text-3xl font-bold text-amber-800">{sickDaysRemaining}</span>
                    <span className="text-sm text-amber-600 mb-1">days remaining</span>
                  </div>
                  <div className="w-full bg-amber-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-amber-600 h-2 rounded-full transition-all"
                      style={{ width: `${sickDaysTotal > 0 ? Math.min(100, (sickDaysRemaining / sickDaysTotal) * 100) : 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-amber-600 mt-1">{sickDaysUsed} used of {sickDaysTotal} days</p>
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">No benefits information has been set up yet. Contact your administrator.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Benefits
          </CardTitle>
          <CardDescription>Your current benefits package</CardDescription>
        </CardHeader>
        <CardContent>
          {benefitsLoading ? (
            <p className="text-muted-foreground text-center py-4">Loading...</p>
          ) : benefits && (benefits.healthInsurance || benefits.dentalInsurance || benefits.visionInsurance || benefits.retirementPlan || benefits.otherBenefits) ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {benefits.healthInsurance && (
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    <span className="font-medium text-sm">Health Insurance</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{benefits.healthInsurance}</p>
                </div>
              )}
              {benefits.dentalInsurance && (
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Stethoscope className="h-4 w-4 text-blue-500" />
                    <span className="font-medium text-sm">Dental Insurance</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{benefits.dentalInsurance}</p>
                </div>
              )}
              {benefits.visionInsurance && (
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="h-4 w-4 text-purple-500" />
                    <span className="font-medium text-sm">Vision Insurance</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{benefits.visionInsurance}</p>
                </div>
              )}
              {benefits.retirementPlan && (
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <PiggyBank className="h-4 w-4 text-green-500" />
                    <span className="font-medium text-sm">Retirement Plan</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{benefits.retirementPlan}</p>
                </div>
              )}
              {benefits.otherBenefits && (
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Gift className="h-4 w-4 text-orange-500" />
                    <span className="font-medium text-sm">Other Benefits</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{benefits.otherBenefits}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">No benefits information available. Contact your administrator for details.</p>
          )}
          {benefits?.effectiveDate && (
            <p className="text-xs text-muted-foreground mt-4">
              Effective since: {benefits.effectiveDate}
            </p>
          )}
          {benefits?.notes && (
            <div className="mt-4 p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Notes</span>
              </div>
              <p className="text-sm text-muted-foreground">{benefits.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Time Off Requests
          </CardTitle>
          <CardDescription>Your recent time off request history</CardDescription>
        </CardHeader>
        <CardContent>
          {timeOffRequests && timeOffRequests.length > 0 ? (
            <div className="space-y-3">
              {timeOffRequests.map((request) => (
                <div
                  key={request.id}
                  className={`flex items-center justify-between p-3 rounded-lg border ${request.status === 'pending' ? 'bg-yellow-50 border-yellow-200' : 'bg-slate-50'}`}
                >
                  <div>
                    <p className="font-medium">
                      {request.startDate} - {request.endDate}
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
    </div>
  );
}
