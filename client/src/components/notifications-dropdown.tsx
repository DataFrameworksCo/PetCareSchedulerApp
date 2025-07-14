import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Bell, Check, CheckCircle, MessageSquare, AlertTriangle, Info, X } from "lucide-react";

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  relatedTicketId?: number;
}

const notificationIcons = {
  ticket_reply: MessageSquare,
  appointment_reminder: AlertTriangle,
  system_update: Info,
  payment_received: CheckCircle,
  default: Bell
};

const notificationColors = {
  ticket_reply: "text-blue-600",
  appointment_reminder: "text-orange-600",
  system_update: "text-green-600",
  payment_received: "text-emerald-600",
  default: "text-gray-600"
};

export default function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: unreadCount = 0 } = useQuery<{ count: number }>({
    queryKey: ["/api/notifications/unread-count"],
    refetchInterval: 30000,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      await apiRequest("PUT", `/api/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to mark notification as read",
        variant: "destructive",
      });
    },
  });

  const handleMarkAsRead = (notificationId: number) => {
    markAsReadMutation.mutate(notificationId);
  };

  const formatNotificationTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return format(date, "MMM d");
    }
  };

  const unreadNotifications = notifications.filter(n => !n.read);
  const readNotifications = notifications.filter(n => n.read);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          className="relative"
        >
          <Bell className="h-5 w-5" />
          {unreadCount.count > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount.count > 9 ? '9+' : unreadCount.count}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      
      <PopoverContent className="w-80 p-0" align="end">
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <span className="text-lg">Notifications</span>
              {unreadCount.count > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {unreadCount.count} new
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          
          <CardContent className="p-0">
            <ScrollArea className="h-96">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Bell className="h-12 w-12 text-gray-300 mb-4" />
                  <p className="text-gray-500">No notifications yet</p>
                  <p className="text-sm text-gray-400">You'll see updates here</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {/* Unread Notifications */}
                  {unreadNotifications.length > 0 && (
                    <div className="px-4 py-2">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">New</h4>
                      {unreadNotifications.map((notification) => {
                        const Icon = notificationIcons[notification.type as keyof typeof notificationIcons] || notificationIcons.default;
                        const iconColor = notificationColors[notification.type as keyof typeof notificationColors] || notificationColors.default;
                        
                        return (
                          <div
                            key={notification.id}
                            className="flex items-start space-x-3 p-3 hover:bg-blue-50 rounded-lg cursor-pointer group"
                            onClick={() => handleMarkAsRead(notification.id)}
                          >
                            <div className={`flex-shrink-0 mt-1 ${iconColor}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                  {notification.title}
                                </p>
                                <span className="text-xs text-gray-500 ml-2">
                                  {formatNotificationTime(notification.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                {notification.message}
                              </p>
                            </div>
                            <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAsRead(notification.id);
                                }}
                              >
                                <Check className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Separator */}
                  {unreadNotifications.length > 0 && readNotifications.length > 0 && (
                    <Separator className="my-2" />
                  )}

                  {/* Read Notifications */}
                  {readNotifications.length > 0 && (
                    <div className="px-4 py-2">
                      {unreadNotifications.length > 0 && (
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Earlier</h4>
                      )}
                      {readNotifications.slice(0, 10).map((notification) => {
                        const Icon = notificationIcons[notification.type as keyof typeof notificationIcons] || notificationIcons.default;
                        const iconColor = notificationColors[notification.type as keyof typeof notificationColors] || notificationColors.default;
                        
                        return (
                          <div
                            key={notification.id}
                            className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg opacity-75"
                          >
                            <div className={`flex-shrink-0 mt-1 ${iconColor}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-gray-700 truncate">
                                  {notification.title}
                                </p>
                                <span className="text-xs text-gray-500 ml-2">
                                  {formatNotificationTime(notification.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                                {notification.message}
                              </p>
                            </div>
                            <div className="flex-shrink-0">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>
          </CardContent>
          
          {notifications.length > 0 && (
            <div className="border-t p-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setIsOpen(false)}
              >
                View All Notifications
              </Button>
            </div>
          )}
        </Card>
      </PopoverContent>
    </Popover>
  );
}