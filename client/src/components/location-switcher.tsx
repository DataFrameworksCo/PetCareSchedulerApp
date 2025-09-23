import { MapPin } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrentLocation } from "./location-context";

interface LocationSwitcherProps {
  showLabel?: boolean;
  variant?: "default" | "minimal";
}

export default function LocationSwitcher({ 
  showLabel = false, 
  variant = "default" 
}: LocationSwitcherProps) {
  const { 
    currentLocationId, 
    setCurrentLocationId, 
    locations, 
    isLoadingLocations,
    currentLocation 
  } = useCurrentLocation();

  if (isLoadingLocations || locations.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin className="h-4 w-4" />
        {showLabel && <span>Loading locations...</span>}
      </div>
    );
  }

  // Show single location name if only one location
  if (locations.length === 1) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin className="h-4 w-4" />
        {(showLabel || variant !== "minimal") && <span>{currentLocation?.name || "Location"}</span>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {showLabel && (
        <label className="text-sm font-medium text-muted-foreground">
          Location:
        </label>
      )}
      <Select
        value={currentLocationId?.toString() || ""}
        onValueChange={(value) => setCurrentLocationId(parseInt(value, 10))}
        data-testid="select-location"
      >
        <SelectTrigger className={variant === "minimal" ? "w-auto border-0 shadow-none bg-transparent px-2" : "w-[200px]"}>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <SelectValue placeholder="Select location" />
          </div>
        </SelectTrigger>
        <SelectContent>
          {locations.map((location) => (
            <SelectItem 
              key={location.id} 
              value={location.id.toString()}
              data-testid={`option-location-${location.id}`}
            >
              <div className="flex items-center gap-2">
                <span className="font-medium">{location.name}</span>
                {!location.isActive && (
                  <span className="text-xs text-muted-foreground">(Inactive)</span>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}