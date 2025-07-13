import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, DollarSign, Users, TrendingUp, FileText, CheckCircle, Edit, Plus, RefreshCw, ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PeriodicReport } from "@shared/schema";
import { Link } from "wouter";

export function PeriodicReportsWidget() {
  const { toast } = useToast();

  // Fetch today's report
  const { data: todayReport, isLoading } = useQuery<PeriodicReport | null>({
    queryKey: ["/api/periodic-reports/today"],
  });

  // Fetch current week's report
  const { data: weekReport } = useQuery<PeriodicReport | null>({
    queryKey: ["/api/periodic-reports/current-week"],
  });

  // Generate End of Day report mutation
  const generateDailyReport = useMutation({
    mutationFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      return await apiRequest("POST", "/api/periodic-reports/end-of-day", { date: today });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports/today"] });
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
    mutationFn: async () => {
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0 = Sunday
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - dayOfWeek);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      
      return await apiRequest("POST", "/api/periodic-reports/end-of-week", {
        weekStartDate: startOfWeek.toISOString().split('T')[0],
        weekEndDate: endOfWeek.toISOString().split('T')[0],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/periodic-reports/current-week"] });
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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Periodic Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Periodic Reports
          </div>
          <Link href="/periodic-reports">
            <Button variant="ghost" size="sm">
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Today's Report */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Today's Report</h4>
            <Badge variant={todayReport?.isFinalized ? "default" : "secondary"}>
              {todayReport?.isFinalized ? "Finalized" : "Draft"}
            </Badge>
          </div>
          
          {todayReport ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-blue-600">{todayReport.totalAppointments}</div>
                <div className="text-xs text-muted-foreground">Appointments</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-green-600">${todayReport.totalRevenue}</div>
                <div className="text-xs text-muted-foreground">Revenue</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-green-600">{todayReport.completedAppointments}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-purple-600">{todayReport.newClients}</div>
                <div className="text-xs text-muted-foreground">New Clients</div>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">No report generated yet for today</p>
              <Button 
                size="sm" 
                onClick={() => generateDailyReport.mutate()}
                disabled={generateDailyReport.isPending}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate Today's Report
              </Button>
            </div>
          )}
        </div>

        {/* This Week's Report */}
        <div className="space-y-3 border-t pt-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">This Week's Report</h4>
            <Badge variant={weekReport?.isFinalized ? "default" : "secondary"}>
              {weekReport?.isFinalized ? "Finalized" : "Draft"}
            </Badge>
          </div>
          
          {weekReport ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-blue-600">{weekReport.totalAppointments}</div>
                <div className="text-xs text-muted-foreground">Appointments</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-green-600">${weekReport.totalRevenue}</div>
                <div className="text-xs text-muted-foreground">Revenue</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-green-600">{weekReport.completedAppointments}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-purple-600">{weekReport.newClients}</div>
                <div className="text-xs text-muted-foreground">New Clients</div>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">No report generated yet for this week</p>
              <Button 
                size="sm" 
                onClick={() => generateWeeklyReport.mutate()}
                disabled={generateWeeklyReport.isPending}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate This Week's Report
              </Button>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Link href="/periodic-reports">
            <Button variant="outline" size="sm" className="flex-1">
              View All Reports
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}