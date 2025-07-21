import { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { GripVertical, Settings, X, MoreVertical, Maximize, Minimize, Square } from "lucide-react";

interface DashboardWidgetProps {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
  isCustomizing?: boolean;
  size?: "small" | "medium" | "large";
  onRemove?: (id: string) => void;
  onSettings?: (id: string) => void;
  onResize?: (id: string, size: "small" | "medium" | "large") => void;
}

export default function DashboardWidget({ 
  id, 
  title, 
  children, 
  className = "",
  isCustomizing = false,
  size = "medium",
  onRemove,
  onSettings,
  onResize 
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      <MoreVertical size={14} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {onResize && (
                      <>
                        <DropdownMenuItem onClick={() => onResize(id, "small")}>
                          <Minimize size={14} className="mr-2" />
                          Small Size
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onResize(id, "medium")}>
                          <Square size={14} className="mr-2" />
                          Medium Size
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onResize(id, "large")}>
                          <Maximize size={14} className="mr-2" />
                          Large Size
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    {onSettings && (
                      <DropdownMenuItem onClick={() => onSettings(id)}>
                        <Settings size={14} className="mr-2" />
                        Settings
                      </DropdownMenuItem>
                    )}
                    {onRemove && (
                      <DropdownMenuItem onClick={() => onRemove(id)} className="text-red-600">
                        <X size={14} className="mr-2" />
                        Remove Widget
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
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
        <CardContent className="p-4 overflow-hidden max-h-96">
          <div className="space-y-2 overflow-hidden">
            {children}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}