import { MoreVertical, Check, Clock } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppointmentWithDetails } from "@shared/schema";

interface AppointmentCardProps {
  appointment: AppointmentWithDetails;
  onEdit?: (appointment: AppointmentWithDetails) => void;
  onCheckout?: (appointment: AppointmentWithDetails) => void;
  onCheckIn?: (appointment: AppointmentWithDetails) => void;
}

export default function AppointmentCard({ appointment, onEdit, onCheckout, onCheckIn }: AppointmentCardProps) {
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
      case "checked-in":
        return "border-orange-500";
      case "in-progress":
        return "border-blue-500";
      case "completed":
        return "border-green-600";
      case "cancelled":
        return "border-red-600";
      default:
        return "border-slate-200";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Scheduled</Badge>;
      case "checked-in":
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Checked In</Badge>;
      case "in-progress":
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">In Progress</Badge>;
      case "completed":
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
      case "cancelled":
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className={`flex items-center space-x-2 p-3 rounded-lg border ${getStatusColor(appointment.status)} hover:border-primary transition-colors touch-manipulation overflow-hidden max-w-full`}>
      <div className="flex-shrink-0">
        <div 
          className="w-1 h-12 rounded-full" 
          style={{ backgroundColor: appointment.color || "#3b82f6" }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-slate-900 flex-shrink-0">
              {formatTime(appointment.time)}
            </span>
            <Badge className={`${getTypeColor(appointment.type)} w-fit text-xs flex-shrink-0`}>
              {appointment.type === "grooming" ? "Grooming" : "Boarding"}
            </Badge>
            {getStatusBadge(appointment.status)}
          </div>
          <div className="flex items-center gap-1 mt-1">
            {onCheckIn && appointment.status === "scheduled" && (
              <Button
                variant="outline"
                size="sm"
                className="text-orange-600 hover:text-orange-700 border-orange-200 hover:border-orange-300 text-xs px-2 py-1 h-auto"
                onClick={() => onCheckIn(appointment)}
              >
                <Clock size={12} className="mr-1" />
                Check In
              </Button>
            )}
            {onCheckout && (appointment.status === "checked-in" || appointment.status === "in-progress" || appointment.status === "completed") && (
              <Button
                variant="outline"
                size="sm"
                className="text-green-600 hover:text-green-700 border-green-200 hover:border-green-300 text-xs px-2 py-1 h-auto"
                onClick={() => onCheckout(appointment)}
              >
                <Check size={12} className="mr-1" />
                {appointment.status === "completed" ? "Update" : "Checkout"}
              </Button>
            )}
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-400 hover:text-slate-600 px-2 py-1 h-auto"
                onClick={() => onEdit(appointment)}
              >
                <MoreVertical size={12} />
              </Button>
            )}
          </div>
        </div>
        <div className="text-sm font-semibold text-slate-900 truncate">
          {appointment.isWalkIn ? (
            <span className="flex items-center gap-1">
              <span className="truncate">Walk-in Customer</span>
              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200 flex-shrink-0">
                Walk-in
              </Badge>
            </span>
          ) : (
            <span className="truncate">{appointment.client?.name || "Unknown Client"}</span>
          )}
        </div>
        <p className="text-xs text-slate-600 truncate">
          {appointment.isWalkIn ? (
            `${appointment.walkInPetName}${appointment.walkInPetBreed ? ` (${appointment.walkInPetBreed})` : ""}`
          ) : (
            appointment.pet ? `${appointment.pet.name} (${appointment.pet.breed})` : "Unknown Pet"
          )}
        </p>
        {appointment.notes && (
          <p className="text-xs text-slate-500 mt-1 line-clamp-1">{appointment.notes}</p>
        )}
      </div>
    </div>
  );
}
