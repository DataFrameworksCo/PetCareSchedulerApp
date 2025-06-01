import { useState, useRef, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileTouchInterfaceProps {
  children: React.ReactNode;
  onRefresh?: () => Promise<void> | void;
  pullToRefreshEnabled?: boolean;
  className?: string;
}

export default function MobileTouchInterface({
  children,
  onRefresh,
  pullToRefreshEnabled = true,
  className
}: MobileTouchInterfaceProps) {
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startY = useRef(0);
  const currentY = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!pullToRefreshEnabled || !containerRef.current) return;
    
    const scrollTop = containerRef.current.scrollTop;
    if (scrollTop > 0) return;

    startY.current = e.touches[0].clientY;
    setIsPulling(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || !pullToRefreshEnabled) return;

    currentY.current = e.touches[0].clientY;
    const diff = currentY.current - startY.current;

    if (diff > 0) {
      e.preventDefault();
      const distance = Math.min(diff * 0.5, 80);
      setPullDistance(distance);
    }
  };

  const handleTouchEnd = async () => {
    if (!isPulling || !pullToRefreshEnabled) return;

    setIsPulling(false);

    if (pullDistance > 60 && onRefresh) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } catch (error) {
        console.error("Refresh failed:", error);
      } finally {
        setIsRefreshing(false);
      }
    }

    setPullDistance(0);
  };

  useEffect(() => {
    const handleGlobalTouchEnd = () => {
      if (isPulling) {
        handleTouchEnd();
      }
    };

    document.addEventListener('touchend', handleGlobalTouchEnd);
    return () => document.removeEventListener('touchend', handleGlobalTouchEnd);
  }, [isPulling, pullDistance]);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* Pull to refresh indicator */}
      {pullToRefreshEnabled && (
        <div
          className={cn(
            "absolute top-0 left-0 right-0 flex items-center justify-center transition-all duration-200 z-10",
            "bg-gradient-to-b from-blue-50 to-transparent",
            isPulling || isRefreshing ? "h-16" : "h-0"
          )}
          style={{
            transform: `translateY(${Math.max(pullDistance - 60, -60)}px)`,
          }}
        >
          <div className="flex items-center space-x-2 text-blue-600">
            <RefreshCw 
              size={16} 
              className={cn(
                "transition-transform duration-200",
                isRefreshing && "animate-spin",
                pullDistance > 60 && !isRefreshing && "rotate-180"
              )}
            />
            <span className="text-sm font-medium">
              {isRefreshing 
                ? "Refreshing..." 
                : pullDistance > 60 
                  ? "Release to refresh" 
                  : "Pull to refresh"
              }
            </span>
          </div>
        </div>
      )}

      {/* Main content */}
      <div
        ref={containerRef}
        className="h-full overflow-y-auto scroll-smooth"
        style={{
          transform: `translateY(${isPulling ? Math.min(pullDistance, 80) : 0}px)`,
          transition: isPulling ? "none" : "transform 0.2s ease-out",
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {children}
      </div>
    </div>
  );
}