import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth } from "date-fns";
import { formatLocalDate } from "@/lib/date-utils";

interface MiniCalendarProps {
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  appointmentDates?: string[]; // Array of date strings that have appointments
}

export default function MiniCalendar({ selectedDate, onDateSelect, appointmentDates = [] }: MiniCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Fetch closure dates to mark them on calendar
  const { data: closureDates = [] } = useQuery({
    queryKey: ["/api/closure-dates"],
  });

  // Fetch business hours to check if days are open
  const { data: businessHours = [] } = useQuery({
    queryKey: ["/api/business-hours"],
  });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get days to show (including previous/next month for full grid)
  const startDate = new Date(monthStart);
  startDate.setDate(startDate.getDate() - monthStart.getDay());
  
  const endDate = new Date(monthEnd);
  endDate.setDate(endDate.getDate() + (6 - monthEnd.getDay()));
  
  const allDays = eachDayOfInterval({ start: startDate, end: endDate });

  const previousMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1));
  };

  const hasAppointment = (date: Date) => {
    const dateString = formatLocalDate(date);
    return appointmentDates.includes(dateString);
  };

  const isClosedDate = (date: Date) => {
    const dateString = formatLocalDate(date);
    return (closureDates as any[]).some((closure: any) => closure.date === dateString);
  };

  const isBusinessClosed = (date: Date) => {
    const dayOfWeek = date.getDay();
    const dayHours = (businessHours as any[]).find((h: any) => h.dayOfWeek === dayOfWeek);
    return dayHours && !dayHours.isOpen;
  };

  const isDateUnavailable = (date: Date) => {
    return isClosedDate(date) || isBusinessClosed(date);
  };

  const handleDateClick = (date: Date) => {
    if (onDateSelect && !isDateUnavailable(date)) {
      onDateSelect(date);
    }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader className="p-3 sm:p-4 pb-2">
        <div className="flex items-center justify-between">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900">
            {format(currentMonth, "MMMM yyyy")}
          </h3>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              className="w-8 h-8 p-0 touch-manipulation"
              onClick={previousMonth}
            >
              <ChevronLeft size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-8 h-8 p-0 touch-manipulation"
              onClick={nextMonth}
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-3 sm:p-4 pt-0">
        <div className="grid grid-cols-7 gap-1 text-center text-xs sm:text-sm">
          {/* Day headers */}
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
            <div key={index} className="p-1 sm:p-2 text-slate-500 font-medium">
              {day}
            </div>
          ))}
          
          {/* Calendar days */}
          {allDays.map((day, index) => {
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const isTodayDate = isToday(day);
            const hasAppt = hasAppointment(day);
            const isClosed = isClosedDate(day);
            const isBusinessClosedDay = isBusinessClosed(day);
            const isUnavailable = isDateUnavailable(day);
            
            return (
              <button
                key={index}
                onClick={() => handleDateClick(day)}
                disabled={isUnavailable}
                className={`
                  p-2 sm:p-3 text-xs sm:text-sm rounded relative transition-colors touch-manipulation min-h-[2rem] sm:min-h-[2.5rem]
                  ${!isCurrentMonth ? "text-slate-400" : "text-slate-900"}
                  ${isTodayDate ? "bg-primary text-white font-semibold" : ""}
                  ${isSelected && !isTodayDate ? "bg-slate-200" : ""}
                  ${isClosed ? "bg-red-100 text-red-800 line-through" : ""}
                  ${isBusinessClosedDay && !isClosed ? "bg-gray-100 text-gray-500" : ""}
                  ${!isTodayDate && !isSelected && !isUnavailable ? "hover:bg-slate-100 active:bg-slate-200" : ""}
                  ${isUnavailable ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
                `}
                title={
                  isClosed ? "Business closed" : 
                  isBusinessClosedDay ? "Closed day" : 
                  undefined
                }
              >
                {format(day, "d")}
                {hasAppt && !isTodayDate && (
                  <div className="absolute bottom-0.5 sm:bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-green-600 rounded-full" />
                )}
                {isClosed && (
                  <div className="absolute top-0.5 sm:top-1 right-0.5 sm:right-1 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-red-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
