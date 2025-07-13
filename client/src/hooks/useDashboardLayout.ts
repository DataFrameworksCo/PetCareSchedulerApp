import { useState, useEffect } from "react";

export interface DashboardWidget {
  id: string;
  title: string;
  type: string;
  enabled: boolean;
  size: "small" | "medium" | "large";
  order: number;
}

export const defaultWidgets: DashboardWidget[] = [
  { id: "stats", title: "Statistics Overview", type: "stats", enabled: true, size: "large", order: 0 },
  { id: "schedule", title: "Today's Schedule", type: "schedule", enabled: true, size: "large", order: 1 },
  { id: "quick-actions", title: "Quick Actions", type: "quick-actions", enabled: true, size: "medium", order: 2 },
  { id: "periodic-reports", title: "Periodic Reports", type: "periodic-reports", enabled: true, size: "medium", order: 3 },
  { id: "calendar", title: "Mini Calendar", type: "calendar", enabled: true, size: "medium", order: 4 },
  { id: "recent-clients", title: "Recent Clients", type: "recent-clients", enabled: true, size: "medium", order: 5 },
  { id: "notifications", title: "Notifications", type: "notifications", enabled: false, size: "medium", order: 6 },
  { id: "revenue-chart", title: "Revenue Chart", type: "revenue-chart", enabled: false, size: "large", order: 7 },
];

export function useDashboardLayout() {
  const [widgets, setWidgets] = useState<DashboardWidget[]>(() => {
    const saved = localStorage.getItem("dashboard-layout");
    return saved ? JSON.parse(saved) : defaultWidgets;
  });

  const [isCustomizing, setIsCustomizing] = useState(false);

  useEffect(() => {
    localStorage.setItem("dashboard-layout", JSON.stringify(widgets));
  }, [widgets]);

  const updateWidgetOrder = (activeId: string, overId: string) => {
    const activeIndex = widgets.findIndex(w => w.id === activeId);
    const overIndex = widgets.findIndex(w => w.id === overId);

    if (activeIndex === -1 || overIndex === -1) return;

    const newWidgets = [...widgets];
    const [movedWidget] = newWidgets.splice(activeIndex, 1);
    newWidgets.splice(overIndex, 0, movedWidget);

    // Update order numbers
    const updatedWidgets = newWidgets.map((widget, index) => ({
      ...widget,
      order: index
    }));

    setWidgets(updatedWidgets);
  };

  const toggleWidget = (id: string) => {
    setWidgets(widgets.map(widget => 
      widget.id === id 
        ? { ...widget, enabled: !widget.enabled }
        : widget
    ));
  };

  const removeWidget = (id: string) => {
    setWidgets(widgets.map(widget => 
      widget.id === id 
        ? { ...widget, enabled: false }
        : widget
    ));
  };

  const resizeWidget = (id: string, size: "small" | "medium" | "large") => {
    setWidgets(widgets.map(widget => 
      widget.id === id 
        ? { ...widget, size }
        : widget
    ));
  };

  const resetLayout = () => {
    setWidgets(defaultWidgets);
  };

  const getEnabledWidgets = () => {
    return widgets.filter(w => w.enabled).sort((a, b) => a.order - b.order);
  };

  return {
    widgets,
    isCustomizing,
    setIsCustomizing,
    updateWidgetOrder,
    toggleWidget,
    removeWidget,
    resizeWidget,
    resetLayout,
    getEnabledWidgets,
  };
}