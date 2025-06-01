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
    <Card className="border-slate-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-slate-600 text-sm font-medium">{title}</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">{value}</p>
          </div>
          <div className={`w-12 h-12 ${iconBgColor} rounded-lg flex items-center justify-center`}>
            <Icon className={iconColor} size={20} />
          </div>
        </div>
        {change && (
          <div className="flex items-center mt-4 text-sm">
            <span className={`${
              change.type === "increase" ? "text-green-600" : 
              change.type === "decrease" ? "text-red-600" : 
              "text-slate-600"
            }`}>
              {change.type === "increase" && "↗"} 
              {change.type === "decrease" && "↘"}
              {change.value}
            </span>
            <span className="text-slate-600 ml-1">{change.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
