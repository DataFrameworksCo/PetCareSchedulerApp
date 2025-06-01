import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "theme-dark-blue" | "theme-ocean" | "theme-lavender" | "theme-ice" | "theme-mint";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const initialState: ThemeProviderState = {
  theme: "light",
  setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = "light",
  storageKey = "vite-ui-theme",
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(storageKey) as Theme) || defaultTheme
  );

  useEffect(() => {
    const root = window.document.documentElement;

    // Remove all theme classes
    root.classList.remove("light", "theme-dark-blue", "theme-ocean", "theme-lavender", "theme-ice", "theme-mint", "dark");

    if (theme === "light") {
      root.classList.add("light");
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  const value = {
    theme,
    setTheme: (theme: Theme) => {
      localStorage.setItem(storageKey, theme);
      setTheme(theme);
    },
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
  { value: "light", label: "Light", description: "Clean and bright" },
  { value: "theme-dark-blue", label: "Dark Blue", description: "Professional dark theme" },
  { value: "theme-ocean", label: "Ocean", description: "Calm blue tones" },
  { value: "theme-lavender", label: "Lavender", description: "Soft purple elegance" },
  { value: "theme-ice", label: "Ice", description: "Cool and crisp" },
  { value: "theme-mint", label: "Mint", description: "Fresh green vibes" },
] as const;