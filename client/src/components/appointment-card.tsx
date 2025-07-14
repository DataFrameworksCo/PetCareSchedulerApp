import { MoreVertical } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppointmentWithDetails } from "@shared/schema";

interface AppointmentCardProps {
  appointment: AppointmentWithDetails;
  onEdit?: (appointment: AppointmentWithDetails) => void;
}

export default function AppointmentCard({ appointment, onEdit }: AppointmentCardProps) {
  const getTypeColor = (type: string) => {
    switch (type) {
      case "grooming":
        return "bg-yellow-500 text-black";
      case "boarding":
        return "bg-green-600 text-white";
      default:
        return "bg-slate-600 text-white";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "border-primary";
      case "completed":
        return "border-green-600";
      case "cancelled":
        return "border-red-600";
      default:
        return "border-slate-200";
    }
  };

  return (
    <div className={`flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg border ${getStatusColor(appointment.status)} hover:border-primary transition-colors touch-manipulation`}>
      <div className="flex-shrink-0">
        <div 
          className="w-1.5 sm:w-2 h-12 sm:h-16 rounded-full" 
          style={{ backgroundColor: appointment.color || "#3b82f6" }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <span className="text-sm sm:text-base font-medium text-slate-900">
              {formatTime(appointment.time)}
            </span>
            <Badge className={`${getTypeColor(appointment.type)} w-fit text-xs sm:text-sm`}>
              {appointment.type === "grooming" ? "Grooming" : "Boarding"}
            </Badge>
          </div>
          {onEdit && (
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-slate-600"
              onClick={() => onEdit(appointment)}
            >
              <MoreVertical size={16} />
            </Button>
          )}
        </div>
        <p className="text-lg font-semibold text-slate-900 mt-1">
          {appointment.isWalkIn ? (
            <span className="flex items-center gap-2">
              Walk-in Customer
              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                Walk-in
              </Badge>
            </span>
          ) : (
            appointment.client?.name || "Unknown Client"
          )}
        </p>
        <p className="text-slate-600">
          {appointment.isWalkIn ? (
            `${appointment.walkInPetName}${appointment.walkInPetBreed ? ` (${appointment.walkInPetBreed})` : ""}${appointment.walkInPetGender ? ` - ${appointment.walkInPetGender.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}` : ""}`
          ) : (
            appointment.pet ? `${appointment.pet.name} (${appointment.pet.breed})` : "Unknown Pet"
          )}
        </p>
        {appointment.notes && (
          <p className="text-sm text-slate-500 mt-2">{appointment.notes}</p>
        )}
      </div>
    </div>
  );
}
