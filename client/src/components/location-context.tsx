import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";

interface LocationContextValue {
  currentLocationId: number | null;
  setCurrentLocationId: (locationId: number) => void;
  locations: Location[];
  isLoadingLocations: boolean;
  currentLocation: Location | null;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

const STORAGE_KEY = "purrfectlea-selected-location";

interface LocationProviderProps {
  children: ReactNode;
}

export function LocationProvider({ children }: LocationProviderProps) {
  const [currentLocationId, setCurrentLocationIdState] = useState<number | null>(() => {
    // Try to get from localStorage on initial load
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? parseInt(stored, 10) : null;
  });

  // Fetch all locations for the organization
  const { data: locations = [], isLoading: isLoadingLocations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  // Set default location when locations load and no location is selected
  useEffect(() => {
    if (locations.length > 0 && currentLocationId === null) {
      const defaultLocation = locations.find(loc => loc.isActive) || locations[0];
      if (defaultLocation) {
        setCurrentLocationId(defaultLocation.id);
      }
    }
  }, [locations, currentLocationId]);

  // Persist location selection to localStorage
  const setCurrentLocationId = (locationId: number) => {
    setCurrentLocationIdState(locationId);
    localStorage.setItem(STORAGE_KEY, locationId.toString());
  };

  // Get current location object
  const currentLocation = currentLocationId 
    ? locations.find(loc => loc.id === currentLocationId) || null
    : null;

  const value: LocationContextValue = {
    currentLocationId,
    setCurrentLocationId,
    locations,
    isLoadingLocations,
    currentLocation,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useCurrentLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error("useCurrentLocation must be used within a LocationProvider");
  }
  return context;
}