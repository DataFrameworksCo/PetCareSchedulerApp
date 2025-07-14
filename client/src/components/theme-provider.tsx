import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";

type Theme = "light" | "dark" | "theme-ocean" | "theme-lavender" | "theme-mint" | "theme-sunset" | "theme-forest" | "theme-rose" | "theme-purple" | "theme-emerald" | "custom";

type CustomThemeColors = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  foreground: string;
  muted: string;
  border: string;
};

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
};

type ThemeProviderState = {
  theme: Theme;
  customColors: CustomThemeColors;
  setTheme: (theme: Theme) => void;
  setCustomColors: (colors: CustomThemeColors) => void;
  saveTheme: (theme: Theme, customColors?: CustomThemeColors) => Promise<void>;
};

const defaultCustomColors: CustomThemeColors = {
  primary: "#3b82f6",
  secondary: "#64748b",
  accent: "#f59e0b",
  background: "#ffffff",
  foreground: "#0f172a",
  muted: "#f1f5f9",
  border: "#e2e8f0",
};

const initialState: ThemeProviderState = {
  theme: "light",
  customColors: defaultCustomColors,
  setTheme: () => null,
  setCustomColors: () => null,
  saveTheme: async () => {},
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = "light",
  ...props
}: ThemeProviderProps) {
  const { user } = useAuth();
  const [theme, setTheme] = useState<Theme>(defaultTheme);
  const [customColors, setCustomColors] = useState<CustomThemeColors>(defaultCustomColors);

  // Initialize theme from user preference
  useEffect(() => {
    if (user?.themePreference) {
      const savedTheme = user.themePreference;
      if (savedTheme.startsWith("custom:")) {
        try {
          const customData = JSON.parse(savedTheme.replace("custom:", ""));
          setTheme("custom");
          setCustomColors(customData);
        } catch (error) {
          console.error("Failed to parse custom theme:", error);
          setTheme("light");
        }
      } else {
        setTheme(savedTheme as Theme);
      }
    }
  }, [user?.themePreference]);

  useEffect(() => {
    const root = window.document.documentElement;

    // Remove all theme classes
    root.classList.remove(
      "light", "dark", "theme-ocean", "theme-lavender", "theme-mint", 
      "theme-sunset", "theme-forest", "theme-rose", "theme-purple", 
      "theme-emerald", "custom"
    );

    if (theme === "custom") {
      root.classList.add("custom");
      // Apply custom CSS variables
      Object.entries(customColors).forEach(([key, value]) => {
        root.style.setProperty(`--${key}`, value);
      });
    } else {
      root.classList.add(theme);
      // Clear custom variables
      Object.keys(customColors).forEach(key => {
        root.style.removeProperty(`--${key}`);
      });
    }
  }, [theme, customColors]);

  const saveTheme = async (newTheme: Theme, newCustomColors?: CustomThemeColors) => {
    if (!user) return;

    let themeValue = newTheme;
    if (newTheme === "custom" && newCustomColors) {
      themeValue = `custom:${JSON.stringify(newCustomColors)}` as Theme;
    }

    try {
      await apiRequest("PUT", "/api/auth/theme", { themePreference: themeValue });
      setTheme(newTheme);
      if (newCustomColors) {
        setCustomColors(newCustomColors);
      }
    } catch (error) {
      console.error("Failed to save theme:", error);
    }
  };

  const value = {
    theme,
    customColors,
    setTheme: (newTheme: Theme) => {
      setTheme(newTheme);
      if (newTheme !== "custom") {
        saveTheme(newTheme);
      }
    },
    setCustomColors,
    saveTheme,
  };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider");

  return context;
};

export const themes = [
  {
    value: "light",
    label: "Light",
    description: "Clean and bright",
    color: "#3b82f6",
  },
  {
    value: "dark",
    label: "Dark",
    description: "Easy on the eyes",
    color: "#1e293b",
  },
  {
    value: "theme-ocean",
    label: "Ocean",
    description: "Calming blue tones",
    color: "#0077be",
  },
  {
    value: "theme-lavender",
    label: "Lavender",
    description: "Soft purple hues",
    color: "#8b5cf6",
  },
  {
    value: "theme-mint",
    label: "Mint",
    description: "Fresh green theme",
    color: "#059669",
  },
  {
    value: "theme-sunset",
    label: "Sunset",
    description: "Warm orange tones",
    color: "#ea580c",
  },
  {
    value: "theme-forest",
    label: "Forest",
    description: "Natural green theme",
    color: "#10b981",
  },
  {
    value: "theme-rose",
    label: "Rose",
    description: "Elegant pink theme",
    color: "#ec4899",
  },
  {
    value: "theme-purple",
    label: "Purple",
    description: "Rich purple theme",
    color: "#7c3aed",
  },
  {
    value: "theme-emerald",
    label: "Emerald",
    description: "Professional green",
    color: "#059669",
  },
  {
    value: "custom",
    label: "Custom",
    description: "Your personalized theme",
    color: "#3b82f6",
  },
];