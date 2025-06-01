import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth } from "date-fns";

interface MiniCalendarProps {
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  appointmentDates?: string[]; // Array of date strings that have appointments
}

export default function MiniCalendar({ selectedDate, onDateSelect, appointmentDates = [] }: MiniCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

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
    const dateString = format(date, "yyyy-MM-dd");
    return appointmentDates.includes(dateString);
  };

  const handleDateClick = (date: Date) => {
    if (onDateSelect) {
      onDateSelect(date);
    }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            {format(currentMonth, "MMMM yyyy")}
          </h3>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-8 h-8 p-0"
              onClick={previousMonth}
            >
              <ChevronLeft size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-8 h-8 p-0"
              onClick={nextMonth}
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-4 pt-0">
        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {/* Day headers */}
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
            <div key={index} className="p-2 text-slate-500 font-medium">
              {day}
            </div>
          ))}
          
          {/* Calendar days */}
          {allDays.map((day, index) => {
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const isTodayDate = isToday(day);
            const hasAppt = hasAppointment(day);
            
            return (
              <button
                key={index}
                onClick={() => handleDateClick(day)}
                className={`
                  p-2 text-sm rounded relative transition-colors
                  ${!isCurrentMonth ? "text-slate-400" : "text-slate-900"}
                  ${isTodayDate ? "bg-primary text-white font-semibold" : ""}
                  ${isSelected && !isTodayDate ? "bg-slate-200" : ""}
                  ${!isTodayDate && !isSelected ? "hover:bg-slate-100" : ""}
                `}
              >
                {format(day, "d")}
                {hasAppt && !isTodayDate && (
                  <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-green-600 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
