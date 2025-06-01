import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  LayoutGrid, 
  RotateCcw, 
  Save, 
  Eye, 
  Settings,
  BarChart3,
  Calendar,
  Users,
  Bell,
  CreditCard
} from "lucide-react";
import { DashboardWidget } from "@/hooks/useDashboardLayout";

interface DashboardCustomizationPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  widgets: DashboardWidget[];
  onToggleWidget: (id: string) => void;
  onResetLayout: () => void;
}

const widgetIcons = {
  "stats": BarChart3,
  "schedule": Calendar,
  "quick-actions": Settings,
  "calendar": Calendar,
  "recent-clients": Users,
  "notifications": Bell,
  "revenue-chart": CreditCard,
};

const widgetDescriptions = {
  "stats": "Overview of key business metrics",
  "schedule": "Today's appointments and bookings",
  "quick-actions": "Frequently used actions and shortcuts",
  "calendar": "Mini calendar with appointment indicators",
  "recent-clients": "List of recently added clients",
  "notifications": "Important alerts and reminders",
  "revenue-chart": "Visual revenue tracking chart",
};

export default function DashboardCustomizationPanel({ 
  open, 
  onOpenChange, 
  widgets, 
  onToggleWidget,
  onResetLayout 
}: DashboardCustomizationPanelProps) {
  const [activeTab, setActiveTab] = useState<"layout" | "widgets">("widgets");

  const enabledCount = widgets.filter(w => w.enabled).length;
  const totalCount = widgets.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LayoutGrid size={20} />
            Customize Dashboard
          </DialogTitle>
        </DialogHeader>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab("widgets")}
            className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "widgets"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            Widget Settings
          </button>
          <button
            onClick={() => setActiveTab("layout")}
            className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "layout"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            Layout Options
          </button>
        </div>

        {/* Widget Settings Tab */}
        {activeTab === "widgets" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-slate-900">Available Widgets</h3>
                <p className="text-sm text-slate-600">
                  {enabledCount} of {totalCount} widgets enabled
                </p>
              </div>
              <Badge variant="outline">
                {enabledCount}/{totalCount}
              </Badge>
            </div>

            <div className="space-y-3">
              {widgets.map((widget) => {
                const Icon = widgetIcons[widget.type as keyof typeof widgetIcons] || Settings;
                return (
                  <Card key={widget.id} className="border-slate-200">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                            <Icon size={18} className="text-slate-600" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{widget.title}</p>
                            <p className="text-sm text-slate-600">
                              {widgetDescriptions[widget.type as keyof typeof widgetDescriptions]}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={widget.size === "large" ? "default" : "secondary"}>
                            {widget.size}
                          </Badge>
                          <Switch
                            checked={widget.enabled}
                            onCheckedChange={() => onToggleWidget(widget.id)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Layout Options Tab */}
        {activeTab === "layout" && (
          <div className="space-y-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-start gap-3">
                <Eye size={20} className="text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-medium text-blue-900">Live Preview Mode</h3>
                  <p className="text-sm text-blue-700 mt-1">
                    Close this panel and click "Customize Layout" to drag and drop widgets to rearrange them.
                  </p>
                </div>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Layout Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-900">Reset to Default</p>
                    <p className="text-sm text-slate-600">
                      Restore the original dashboard layout and widget settings
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={onResetLayout}
                    className="flex items-center gap-2"
                  >
                    <RotateCcw size={16} />
                    Reset
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-900">Auto-Save</p>
                    <p className="text-sm text-slate-600">
                      Changes are automatically saved to your browser
                    </p>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    <Save size={14} className="mr-1" />
                    Enabled
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <div className="bg-slate-50 p-4 rounded-lg">
              <h4 className="font-medium text-slate-900 mb-2">Tips for Customization</h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Drag widgets by their handle to reorder them</li>
                <li>• Use the widget toggle to show/hide sections</li>
                <li>• Layout changes are saved automatically</li>
                <li>• Different widget sizes affect layout flow</li>
              </ul>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex justify-between pt-4 border-t border-slate-200">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <div className="flex gap-2">
            {activeTab === "widgets" && (
              <Button onClick={() => setActiveTab("layout")}>
                Layout Options
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}