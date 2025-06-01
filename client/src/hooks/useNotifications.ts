import { useQuery } from "@tanstack/react-query";
import { format, isToday, isTomorrow, addDays, parseISO } from "date-fns";

export interface Notification {
  id: string;
  type: 'appointment' | 'overdue' | 'reminder';
  title: string;
  message: string;
  time: string;
  priority: 'high' | 'medium' | 'low';
  actionUrl?: string;
}

export function useNotifications() {
  const { data: appointments = [] } = useQuery({
    queryKey: ["/api/appointments"],
    refetchInterval: 30000, // Refresh every 30 seconds for real-time updates
  });

  const notifications: Notification[] = [];

  // Process appointments for notifications
  appointments.forEach((appointment: any) => {
    try {
      // Parse the date and time from the appointment
      const appointmentDateTime = parseISO(`${appointment.date}T${appointment.time}`);
      const now = new Date();

      // Today's appointments
      if (isToday(appointmentDateTime)) {
        notifications.push({
          id: `today-${appointment.id}`,
          type: 'appointment',
          title: 'Today\'s Appointment',
          message: `${appointment.client?.name || 'Client'} - ${appointment.pet?.name || 'Pet'} (${appointment.type})`,
          time: format(appointmentDateTime, 'h:mm a'),
          priority: 'high',
          actionUrl: '/appointments'
        });
      }

      // Tomorrow's appointments
      if (isTomorrow(appointmentDateTime)) {
        notifications.push({
          id: `tomorrow-${appointment.id}`,
          type: 'reminder',
          title: 'Tomorrow\'s Appointment',
          message: `${appointment.client?.name || 'Client'} - ${appointment.pet?.name || 'Pet'} (${appointment.type})`,
          time: format(appointmentDateTime, 'MMM d, h:mm a'),
          priority: 'medium',
          actionUrl: '/appointments'
        });
      }

      // Recent appointments (past 7 days) that might need follow-up
      if (appointmentDateTime < now && appointmentDateTime > addDays(now, -7)) {
        const daysPast = Math.floor((now.getTime() - appointmentDateTime.getTime()) / (1000 * 60 * 60 * 24));
        if (daysPast > 0 && appointment.status === 'completed') {
          notifications.push({
            id: `recent-${appointment.id}`,
            type: 'overdue',
            title: 'Recent Service',
            message: `${appointment.client?.name || 'Client'} - ${appointment.pet?.name || 'Pet'} completed ${daysPast} day${daysPast > 1 ? 's' : ''} ago`,
            time: format(appointmentDateTime, 'MMM d'),
            priority: 'low',
            actionUrl: '/appointments'
          });
        }
      }
    } catch (error) {
      console.error('Error parsing appointment date:', error, appointment);
    }
  });

  // Sort by priority and time
  const sortedNotifications = notifications.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });

  return {
    notifications: sortedNotifications,
    unreadCount: sortedNotifications.length,
    hasHighPriority: sortedNotifications.some(n => n.priority === 'high')
  };
}