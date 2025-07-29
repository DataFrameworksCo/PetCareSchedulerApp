import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar, X } from "lucide-react";

interface ScheduleMoreModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName: string;
  onScheduleMore: () => void;
}

export default function ScheduleMoreModal({
  open,
  onOpenChange,
  clientName,
  onScheduleMore
}: ScheduleMoreModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Schedule Another Appointment
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-center text-gray-700">
            Would you like to schedule another appointment for{" "}
            <span className="font-semibold">{clientName}</span>?
          </p>
          
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => {
                onScheduleMore();
                onOpenChange(false);
              }}
              className="flex-1"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Yes, Schedule More
            </Button>
            
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              <X className="h-4 w-4 mr-2" />
              No, Thanks
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}