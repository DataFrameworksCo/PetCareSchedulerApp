import { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GripVertical, Settings, X } from "lucide-react";

interface DashboardWidgetProps {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
  isCustomizing?: boolean;
  onRemove?: (id: string) => void;
  onSettings?: (id: string) => void;
}

export default function DashboardWidget({ 
  id, 
  title, 
  children, 
  className = "",
  isCustomizing = false,
  onRemove,
  onSettings 
}: DashboardWidgetProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${className} ${isDragging ? 'opacity-50' : ''}`}
    >
      <Card className={`border-slate-200 ${isCustomizing ? 'ring-2 ring-blue-200' : ''}`}>
        <CardHeader className={`${isCustomizing ? 'bg-slate-50' : ''}`}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{title}</CardTitle>
            {isCustomizing && (
              <div className="flex items-center gap-2">
                {onSettings && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSettings(id)}
                  >
                    <Settings size={14} />
                  </Button>
                )}
                {onRemove && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onRemove(id)}
                  >
                    <X size={14} />
                  </Button>
                )}
                <div
                  {...attributes}
                  {...listeners}
                  className="cursor-grab active:cursor-grabbing p-2 rounded hover:bg-slate-200"
                >
                  <GripVertical size={16} className="text-slate-500" />
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {children}
        </CardContent>
      </Card>
    </div>
  );
}