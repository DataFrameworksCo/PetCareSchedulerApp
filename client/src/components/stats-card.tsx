import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: {
    value: string;
    label: string;
    type: "increase" | "decrease" | "neutral";
  };
  icon: LucideIcon;
  iconColor?: string;
  iconBgColor?: string;
}

export default function StatsCard({
  title,
  value,
  change,
  icon: Icon,
  iconColor = "text-primary",
  iconBgColor = "bg-primary bg-opacity-10"
}: StatsCardProps) {
  return (
    <Card className="border-slate-200 touch-manipulation">
      <CardContent className="p-3 sm:p-4 lg:p-6">
        <div className="flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-slate-600 text-xs sm:text-sm font-medium truncate">{title}</p>
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 mt-1 sm:mt-2">{value}</p>
          </div>
          <div className={`w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 ${iconBgColor} rounded-lg flex items-center justify-center flex-shrink-0 ml-2`}>
            <Icon className={iconColor} size={16} />
          </div>
        </div>
        {change && (
          <div className="flex items-center mt-2 sm:mt-3 lg:mt-4 text-xs sm:text-sm">
            <span className={`${
              change.type === "increase" ? "text-green-600" : 
              change.type === "decrease" ? "text-red-600" : 
              "text-slate-600"
            }`}>
              {change.type === "increase" && "↗"} 
              {change.type === "decrease" && "↘"}
              {change.value}
            </span>
            <span className="text-slate-600 ml-1 truncate">{change.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
