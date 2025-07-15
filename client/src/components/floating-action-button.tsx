import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, User2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface FloatingActionButtonProps {
  onNewAppointment: () => void;
  onNewClient: () => void;
  className?: string;
}

export default function FloatingActionButton({
  onNewAppointment,
  onNewClient,
  className
}: FloatingActionButtonProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const handleAction = (action: () => void) => {
    action();
    setIsExpanded(false);
  };

  return (
    <div className={cn("fixed bottom-20 right-4 z-40 lg:hidden", className)}>
      {/* Action buttons */}
      <div className={cn(
        "flex flex-col space-y-3 mb-3 transition-all duration-300",
        isExpanded ? "opacity-100 transform translate-y-0" : "opacity-0 transform translate-y-4 pointer-events-none"
      )}>
        <Button
          onClick={() => handleAction(onNewClient)}
          size="lg"
          variant="secondary"
          className="rounded-full h-12 w-12 shadow-lg hover:shadow-xl touch-manipulation"
        >
          <User2 size={20} />
        </Button>
        <Button
          onClick={() => handleAction(onNewAppointment)}
          size="lg"
          className="rounded-full h-12 w-12 shadow-lg hover:shadow-xl touch-manipulation"
        >
          <Calendar size={20} />
        </Button>
      </div>

      {/* Main FAB */}
      <Button
        onClick={toggleExpanded}
        size="lg"
        className={cn(
          "rounded-full h-14 w-14 shadow-lg hover:shadow-xl transition-all duration-300 touch-manipulation",
          isExpanded && "rotate-45"
        )}
      >
        {isExpanded ? <X size={24} /> : <Plus size={24} />}
      </Button>

      {/* Backdrop */}
      {isExpanded && (
        <div
          className="fixed inset-0 bg-black/20 -z-10"
          onClick={() => setIsExpanded(false)}
        />
      )}
    </div>
  );
}