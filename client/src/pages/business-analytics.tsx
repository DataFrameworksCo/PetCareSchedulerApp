import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  Calendar, 
  Clock,
  BarChart3,
  PieChart,
  Target,
  Award
} from "lucide-react";
import { BusinessMetric, StaffPerformance } from "@shared/schema";

interface AnalyticsData {
  metrics: BusinessMetric[];
  staffPerformance: StaffPerformance[];
  revenueComparison: {
    current: number;
    previous: number;
    change: number;
  };
  clientMetrics: {
    total: number;
    new: number;
    returning: number;
    retentionRate: number;
  };
  popularServices: Array<{
    service: string;
    count: number;
    revenue: number;
  }>;
  peakHours: Array<{
    hour: string;
    appointments: number;
  }>;
}

export default function BusinessAnalyticsPage() {
  const [timeRange, setTimeRange] = useState("30");
  const [metricType, setMetricType] = useState("daily");

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", timeRange, metricType],
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
  };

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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Business Analytics</h1>
          <p className="text-muted-foreground">
            Insights and metrics to grow your business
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
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Select value={metricType} onValueChange={setMetricType}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(analytics?.revenueComparison.current || 0)}
            </div>
            <div className="flex items-center text-sm text-muted-foreground">
              {analytics?.revenueComparison.change && analytics.revenueComparison.change >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
              )}
              <span className={analytics?.revenueComparison.change && analytics.revenueComparison.change >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatPercentage(analytics?.revenueComparison.change || 0)}
              </span>
              <span className="ml-1">from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.clientMetrics.total || 0}</div>
            <div className="text-sm text-muted-foreground">
              {analytics?.clientMetrics.new || 0} new this period
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Client Retention</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(analytics?.clientMetrics.retentionRate || 0).toFixed(1)}%
            </div>
            <div className="text-sm text-muted-foreground">
              {analytics?.clientMetrics.returning || 0} returning clients
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Ticket Size</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(analytics?.metrics?.[0]?.averageTicketSize ? parseFloat(analytics.metrics[0].averageTicketSize) : 0)}
            </div>
            <div className="text-sm text-muted-foreground">
              Per appointment
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular Services */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Popular Services
            </CardTitle>
            <CardDescription>Most requested services this period</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics?.popularServices?.map((service, index) => (
                <div key={service.service} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      index === 0 ? 'bg-blue-500' :
                      index === 1 ? 'bg-green-500' :
                      index === 2 ? 'bg-yellow-500' : 'bg-gray-400'
                    }`} />
                    <span className="font-medium">{service.service}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{service.count} appointments</div>
                    <div className="text-sm text-muted-foreground">
                      {formatCurrency(service.revenue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Peak Hours */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Peak Hours
            </CardTitle>
            <CardDescription>Busiest times of day</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics?.peakHours?.map((hour) => (
                <div key={hour.hour} className="flex items-center justify-between">
                  <div className="font-medium">{hour.hour}</div>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full" 
                        style={{ 
                          width: `${(hour.appointments / Math.max(...(analytics.peakHours.map(h => h.appointments)))) * 100}%` 
                        }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground w-12 text-right">
                      {hour.appointments}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Staff Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Staff Performance
            </CardTitle>
            <CardDescription>Team performance metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics?.staffPerformance?.map((staff) => (
                <div key={staff.userId} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Staff Member #{staff.userId}</span>
                    <span className="text-sm text-muted-foreground">
                      {staff.appointmentsCompleted} appointments
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Revenue</div>
                      <div className="font-medium">{formatCurrency(parseFloat(staff.totalRevenue))}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Commission</div>
                      <div className="font-medium">{formatCurrency(parseFloat(staff.commissionEarned))}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Rebooking Rate</div>
                      <div className="font-medium">{parseFloat(staff.rebookingRate).toFixed(1)}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Revenue Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Revenue Trend
            </CardTitle>
            <CardDescription>Revenue over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics?.metrics?.slice(0, 7).map((metric, index) => (
                <div key={metric.id} className="flex items-center justify-between">
                  <div className="text-sm font-medium">{metric.date}</div>
                  <div className="flex items-center gap-2">
                    <div className="text-sm font-medium">
                      {formatCurrency(parseFloat(metric.totalRevenue))}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {metric.appointmentCount} appts
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Items */}
      <Card>
        <CardHeader>
          <CardTitle>Business Insights</CardTitle>
          <CardDescription>Recommendations based on your data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {analytics?.clientMetrics.retentionRate && analytics.clientMetrics.retentionRate < 70 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-900 mb-2">Improve Client Retention</h4>
                <p className="text-sm text-yellow-700">
                  Your retention rate is {analytics.clientMetrics.retentionRate.toFixed(1)}%. 
                  Consider implementing a loyalty program or follow-up campaigns.
                </p>
              </div>
            )}

            {analytics?.revenueComparison.change && analytics.revenueComparison.change < -10 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-900 mb-2">Revenue Decline</h4>
                <p className="text-sm text-red-700">
                  Revenue has decreased by {Math.abs(analytics.revenueComparison.change).toFixed(1)}%. 
                  Review pricing and promotional strategies.
                </p>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Peak Hour Optimization</h4>
              <p className="text-sm text-blue-700">
                Consider adjusting staff schedules to match your busiest hours for better efficiency.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}