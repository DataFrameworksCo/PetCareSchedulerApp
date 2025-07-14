import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Check, Palette, Sun, Moon, Droplets, Heart, Leaf, Sunset, TreePine, Sparkles, Gem, Paintbrush, Flower } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

const themeOptions = [
  {
    id: "light",
    name: "Light",
    description: "Clean and bright",
    icon: Sun,
    colors: {
      primary: "#3b82f6",
      secondary: "#64748b",
      accent: "#f59e0b",
      background: "#ffffff",
      foreground: "#0f172a",
      muted: "#f1f5f9",
      border: "#e2e8f0",
    },
  },
  {
    id: "dark",
    name: "Dark",
    description: "Easy on the eyes",
    icon: Moon,
    colors: {
      primary: "#3b82f6",
      secondary: "#64748b",
      accent: "#10b981",
      background: "#1e293b",
      foreground: "#f1f5f9",
      muted: "#334155",
      border: "#334155",
    },
  },
  {
    id: "theme-ocean",
    name: "Ocean",
    description: "Calming blue tones",
    icon: Droplets,
    colors: {
      primary: "#0077be",
      secondary: "#64748b",
      accent: "#008080",
      background: "#cce7f0",
      foreground: "#0c2b35",
      muted: "#b3d9e6",
      border: "#99ccd9",
    },
  },
  {
    id: "theme-lavender",
    name: "Lavender",
    description: "Soft purple hues",
    icon: Heart,
    colors: {
      primary: "#8b5cf6",
      secondary: "#64748b",
      accent: "#c084fc",
      background: "#f0efff",
      foreground: "#2d1b69",
      muted: "#d4d1f0",
      border: "#c4bfdb",
    },
  },
  {
    id: "theme-mint",
    name: "Mint",
    description: "Fresh green theme",
    icon: Leaf,
    colors: {
      primary: "#059669",
      secondary: "#64748b",
      accent: "#22c55e",
      background: "#f0fdf4",
      foreground: "#0f2419",
      muted: "#d1f2d9",
      border: "#a7e6b7",
    },
  },
  {
    id: "theme-sunset",
    name: "Sunset",
    description: "Warm orange tones",
    icon: Sunset,
    colors: {
      primary: "#ea580c",
      secondary: "#64748b",
      accent: "#f59e0b",
      background: "#faf5f1",
      foreground: "#1a1410",
      muted: "#f0e8e0",
      border: "#d4c4b0",
    },
  },
  {
    id: "theme-forest",
    name: "Forest",
    description: "Natural green theme",
    icon: TreePine,
    colors: {
      primary: "#10b981",
      secondary: "#64748b",
      accent: "#059669",
      background: "#f1f5f1",
      foreground: "#0f1a0f",
      muted: "#e0f0e0",
      border: "#b0d4b0",
    },
  },
  {
    id: "theme-rose",
    name: "Rose",
    description: "Elegant pink theme",
    icon: Flower,
    colors: {
      primary: "#ec4899",
      secondary: "#64748b",
      accent: "#d946ef",
      background: "#faf1f5",
      foreground: "#1a0f14",
      muted: "#f0e0e8",
      border: "#d4b0c4",
    },
  },
  {
    id: "theme-purple",
    name: "Purple",
    description: "Rich purple theme",
    icon: Sparkles,
    colors: {
      primary: "#7c3aed",
      secondary: "#64748b",
      accent: "#a855f7",
      background: "#f5f1fa",
      foreground: "#14101a",
      muted: "#e8e0f0",
      border: "#c4b0d4",
    },
  },
  {
    id: "theme-emerald",
    name: "Emerald",
    description: "Professional green",
    icon: Gem,
    colors: {
      primary: "#059669",
      secondary: "#64748b",
      accent: "#10b981",
      background: "#f1faf5",
      foreground: "#0f1a14",
      muted: "#e0f0e8",
      border: "#b0d4c4",
    },
  },
];

export function ThemeSelector() {
  const { theme, customColors, setTheme, setCustomColors, saveTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [customTheme, setCustomTheme] = useState(customColors);
  const [isCustomizing, setIsCustomizing] = useState(false);

  const handleThemeSelect = (themeId: string) => {
    setTheme(themeId as any);
    if (themeId !== "custom") {
      setIsOpen(false);
    }
  };

  const handleCustomThemeSelect = () => {
    setIsCustomizing(true);
    setCustomTheme(customColors);
  };

  const handleSaveCustomTheme = async () => {
    await saveTheme("custom", customTheme);
    setIsCustomizing(false);
    setIsOpen(false);
  };

  const handleColorChange = (colorKey: string, value: string) => {
    setCustomTheme(prev => ({
      ...prev,
      [colorKey]: value,
    }));
  };

  const currentTheme = themeOptions.find(t => t.id === theme);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Palette className="h-4 w-4" />
          Theme
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Choose Theme
          </DialogTitle>
        </DialogHeader>

        {!isCustomizing ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {themeOptions.map((themeOption) => {
                const Icon = themeOption.icon;
                const isSelected = theme === themeOption.id;
                
                return (
                  <Card 
                    key={themeOption.id} 
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      isSelected ? "ring-2 ring-primary shadow-lg" : ""
                    }`}
                    onClick={() => handleThemeSelect(themeOption.id)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon className="h-5 w-5" />
                          <CardTitle className="text-sm">{themeOption.name}</CardTitle>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-primary" />}
                      </div>
                      <CardDescription className="text-xs">
                        {themeOption.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex gap-1 mb-2">
                        {Object.entries(themeOption.colors).slice(0, 5).map(([key, color]) => (
                          <div
                            key={key}
                            className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Separator />

            <div className="space-y-3">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Paintbrush className="h-5 w-5" />
                Custom Theme
              </h3>
              <p className="text-sm text-muted-foreground">
                Create your own personalized theme with custom colors
              </p>
              
              <Card 
                className={`cursor-pointer transition-all hover:shadow-md ${
                  theme === "custom" ? "ring-2 ring-primary shadow-lg" : ""
                }`}
                onClick={handleCustomThemeSelect}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Paintbrush className="h-5 w-5" />
                      <CardTitle className="text-sm">Custom Theme</CardTitle>
                    </div>
                    {theme === "custom" && <Check className="h-4 w-4 text-primary" />}
                  </div>
                  <CardDescription className="text-xs">
                    Create and customize your own theme
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex gap-1 mb-2">
                    {Object.entries(customColors).slice(0, 5).map(([key, color]) => (
                      <div
                        key={key}
                        className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Customize Theme</h3>
              <Button variant="outline" onClick={() => setIsCustomizing(false)}>
                Back to Themes
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium">Color Settings</h4>
                {Object.entries(customTheme).map(([key, value]) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={key} className="text-sm font-medium capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id={key}
                        type="color"
                        value={value}
                        onChange={(e) => handleColorChange(key, e.target.value)}
                        className="w-16 h-10 p-1 border rounded"
                      />
                      <Input
                        type="text"
                        value={value}
                        onChange={(e) => handleColorChange(key, e.target.value)}
                        className="flex-1"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Preview</h4>
                <div 
                  className="p-4 rounded-lg border-2 space-y-3"
                  style={{
                    backgroundColor: customTheme.background,
                    color: customTheme.foreground,
                    borderColor: customTheme.border,
                  }}
                >
                  <div className="space-y-2">
                    <div 
                      className="text-sm font-medium"
                      style={{ color: customTheme.foreground }}
                    >
                      Preview Text
                    </div>
                    <div 
                      className="text-xs"
                      style={{ color: customTheme.muted }}
                    >
                      This is how your theme will look
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <div
                      className="px-3 py-1 rounded text-white text-sm"
                      style={{ backgroundColor: customTheme.primary }}
                    >
                      Primary
                    </div>
                    <div
                      className="px-3 py-1 rounded text-white text-sm"
                      style={{ backgroundColor: customTheme.secondary }}
                    >
                      Secondary
                    </div>
                    <div
                      className="px-3 py-1 rounded text-white text-sm"
                      style={{ backgroundColor: customTheme.accent }}
                    >
                      Accent
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsCustomizing(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveCustomTheme}>
                Save Custom Theme
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}