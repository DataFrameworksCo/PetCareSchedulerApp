import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile: {
      render: (element: HTMLElement | string, options: {
        sitekey: string;
        callback?: (token: string) => void;
        'error-callback'?: () => void;
        'expired-callback'?: () => void;
        theme?: 'light' | 'dark' | 'auto';
        size?: 'normal' | 'compact';
      }) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface TurnstileProps {
  onVerify: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact';
  className?: string;
}

export function Turnstile({
  onVerify,
  onError,
  onExpire,
  theme = 'auto',
  size = 'normal',
  className = ''
}: TurnstileProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [widgetId, setWidgetId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!siteKey) {
      console.error('VITE_TURNSTILE_SITE_KEY is not configured');
      return;
    }

    const checkTurnstileLoaded = () => {
      if (window.turnstile && elementRef.current && !widgetId) {
        // Clear any existing widgets first
        if (elementRef.current.children.length > 0) {
          elementRef.current.innerHTML = '';
        }
        
        setIsLoaded(true);
        const id = window.turnstile.render(elementRef.current, {
          sitekey: siteKey,
          callback: onVerify,
          'error-callback': onError,
          'expired-callback': onExpire,
          theme,
          size,
        });
        setWidgetId(id);
      } else if (!window.turnstile) {
        // Check again in 100ms if Turnstile hasn't loaded yet
        setTimeout(checkTurnstileLoaded, 100);
      }
    };

    checkTurnstileLoaded();

    return () => {
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch (e) {
          // Ignore errors if widget is already removed
        }
      }
      setWidgetId(null);
    };
  }, [siteKey, onVerify, onError, onExpire, theme, size]);

  const reset = () => {
    if (widgetId && window.turnstile) {
      window.turnstile.reset(widgetId);
    }
  };

  // Expose reset function to parent components
  useEffect(() => {
    if (elementRef.current) {
      (elementRef.current as any).reset = reset;
    }
  }, [widgetId]);

  if (!siteKey) {
    return (
      <div className="text-red-500 text-sm p-2 border border-red-200 rounded">
        Turnstile site key not configured
      </div>
    );
  }

  return (
    <div 
      ref={elementRef} 
      className={`turnstile-widget ${className}`}
      style={{ minHeight: size === 'compact' ? '130px' : '65px' }}
    />
  );
}

export default Turnstile;