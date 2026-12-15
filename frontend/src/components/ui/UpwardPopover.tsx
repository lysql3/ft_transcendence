import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type UpwardPopoverProps = {
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
  cardClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function UpwardPopover({
  trigger,
  children,
  className,
  cardClassName,
  open: controlledOpen,
  onOpenChange,
}: UpwardPopoverProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const panelId = useId();
  const triggerId = `${panelId}-trigger`;
  const Chevron = open ? ChevronDown : ChevronUp;

  function changeOpen(nextOpen: boolean) {
    if (controlledOpen === undefined) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
  }

  return (
    <div
      className={cn("relative w-full max-w-xs", className)}
      onKeyDown={(event) => {
        if (open && event.key === "Escape" && !event.defaultPrevented) {
          event.stopPropagation();
          changeOpen(false);
          event.currentTarget.ownerDocument.getElementById(triggerId)?.focus();
        }
      }}
    >
      <Button
        id={triggerId}
        variant="outline"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => changeOpen(!open)}
        className="w-full justify-between"
      >
        {trigger}
        <Chevron aria-hidden="true" className="size-4 shrink-0" />
      </Button>

      <div
        id={panelId}
        data-open={open}
        inert={!open}
        className="popover-motion absolute inset-x-0 bottom-full z-20 mb-2"
      >
        <Card
          variant="solid"
          padding="sm"
          className={cn("max-h-[50dvh] overflow-y-auto", cardClassName)}
        >
          {children}
        </Card>
      </div>
    </div>
  );
}
