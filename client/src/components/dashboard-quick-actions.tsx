import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UserPlus, Calendar, MapPin, Home, Settings } from "lucide-react";
import { useLocation } from "wouter";
import type { UserQuickAction } from "@shared/schema";

interface DashboardQuickActionsProps {
  userId: number;
}

const iconMap = {
  UserPlus,
  Calendar,
  MapPin,
  Home,
  Settings,
};

export function DashboardQuickActions({ userId }: DashboardQuickActionsProps) {
  const [, setLocation] = useLocation();
  
  const { data: quickActions = [], isLoading } = useQuery<UserQuickAction[]>({
    queryKey: [`/api/user/${userId}/quick-actions`],
  });

  const handleActionClick = (action: UserQuickAction) => {
    switch (action.action) {
      case "add_client":
        setLocation("/clients");
        break;
      case "schedule_appointment":
        setLocation("/appointments");
        break;
      case "boarding_checkout":
        setLocation("/calendar");
        break;
      case "custom":
        // Handle custom actions based on actionData
        if (action.actionData && typeof action.actionData === 'object' && 'url' in action.actionData) {
          setLocation(action.actionData.url as string);
        }
        break;
      default:
        console.log("Unknown action:", action.action);
    }
  };

  const getIconComponent = (iconName: string) => {
    return iconMap[iconName as keyof typeof iconMap] || UserPlus;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (quickActions.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <div className="mb-2">No quick actions configured</div>
            <div className="text-sm">Visit Settings to customize your quick actions</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {quickActions
            .filter(action => action.enabled)
            .map((action) => {
              const Icon = getIconComponent(action.icon);
              return (
                <Button
                  key={action.id}
                  variant="outline"
                  className="h-auto p-4 flex flex-col items-center gap-2 hover:scale-105 transition-transform"
                  onClick={() => handleActionClick(action)}
                  style={{
                    borderColor: action.color + "40",
                    backgroundColor: action.color + "10",
                  }}
                >
                  <div
                    className="p-2 rounded-md"
                    style={{ backgroundColor: action.color + "20", color: action.color }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-medium text-center leading-tight">
                    {action.name}
                  </span>
                </Button>
              );
            })}
        </div>
      </CardContent>
    </Card>
  );
}