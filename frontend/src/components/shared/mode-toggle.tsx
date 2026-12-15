import { useState } from "react";
import { Moon, Sun, Monitor } from "lucide-react";

import { useTheme } from "@/components/theme";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import "@/components/shared/styles.css"

type ThemeOption = "light" | "dark" | "system";
type LabelPhase = "idle" | "exit" | "enter";

interface ModeToggleProps {
  compactOnMobile?: boolean;
}

export function ModeToggle({ compactOnMobile = false }: ModeToggleProps) {
  const { theme, setTheme } = useTheme()
  const [labelPhase, setLabelPhase] = useState<LabelPhase>("idle")
  const [pendingTheme, setPendingTheme] = useState<ThemeOption | null>(null)
  const iconPosition = compactOnMobile
    ? "left-1/2 -translate-x-1/2 sm:left-3 sm:translate-x-0"
    : "left-3"

  const handleThemeSelect = (nextTheme: ThemeOption) => {
    if (nextTheme === theme) {
      if (pendingTheme) {
        setPendingTheme(null)
        setLabelPhase("idle")
      }
      return
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPendingTheme(null)
      setLabelPhase("idle")
      setTheme(nextTheme)
      return
    }

    setPendingTheme(nextTheme)
    setLabelPhase("exit")
  }

  const handleLabelAnimationEnd = () => {
    if (labelPhase === "exit" && pendingTheme) {
      setTheme(pendingTheme)
      setPendingTheme(null)
      setLabelPhase("enter")
    } else if (labelPhase === "enter") {
      setLabelPhase("idle")
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="default"
            className={cn(
              "relative inline-flex h-10 w-fit items-center rounded-full pl-3 pr-3",
              compactOnMobile && "size-10 p-0 sm:h-10 sm:w-fit sm:pl-3 sm:pr-3"
            )}
          >
            <Sun
              className={cn(
                "absolute top-1/2 h-[1.2rem] w-[1.2rem] -translate-y-1/2 transition-[opacity,rotate,scale] duration-300 ease-in-out motion-reduce:transition-none",
                iconPosition,
                theme === "light"
                  ? "scale-100 rotate-0 opacity-100"
                  : "scale-0 rotate-90 opacity-0"
              )}
              aria-hidden="true"
            />
            <Moon
              className={cn(
                "absolute top-1/2 h-[1.2rem] w-[1.2rem] -translate-y-1/2 transition-[opacity,rotate,scale] duration-300 ease-in-out motion-reduce:transition-none",
                iconPosition,
                theme === "dark"
                  ? "scale-100 rotate-0 opacity-100"
                  : "scale-0 rotate-90 opacity-0"
              )}
              aria-hidden="true"
            />
            <Monitor
              className={cn(
                "absolute top-1/2 h-[1.2rem] w-[1.2rem] -translate-y-1/2 transition-[opacity,rotate,scale] duration-300 ease-in-out motion-reduce:transition-none",
                iconPosition,
                theme === "system"
                  ? "scale-100 rotate-0 opacity-100"
                  : "scale-0 rotate-90 opacity-0"
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                "inline-block w-fit overflow-hidden text-left capitalize",
                compactOnMobile ? "ml-0 max-sm:sr-only sm:ml-7" : "ml-7",
                labelPhase === "exit" && "theme-label-exit",
                labelPhase === "enter" && "theme-label-enter"
              )}
              onAnimationEnd={handleLabelAnimationEnd}
            >
              {theme}
            </span>
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleThemeSelect("light")}>
          <Sun className="h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleThemeSelect("dark")}>
          <Moon className="h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleThemeSelect("system")}>
          <Monitor className="h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}