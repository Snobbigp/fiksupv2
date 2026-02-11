import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wrench } from "lucide-react";

interface InvoiceLaborSectionProps {
  laborRate: number;
  laborHours: number;
  onRateChange: (value: number) => void;
  onHoursChange: (value: number) => void;
}

const InvoiceLaborSection = ({
  laborRate,
  laborHours,
  onRateChange,
  onHoursChange,
}: InvoiceLaborSectionProps) => {
  const laborTotal = laborRate * laborHours;

  return (
    <div className="space-y-3">
      <Label className="text-base font-medium flex items-center gap-2">
        <Wrench className="h-4 w-4" />
        Labor Charges
      </Label>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5">
          <Label htmlFor="labor-rate" className="text-sm text-muted-foreground">
            Rate ($/hr)
          </Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
            <Input
              id="labor-rate"
              type="number"
              min="0"
              step="0.01"
              value={laborRate || ""}
              onChange={(e) => onRateChange(parseFloat(e.target.value) || 0)}
              className="w-28 pl-7 text-right"
              placeholder="0.00"
            />
          </div>
        </div>
        <div className="text-muted-foreground self-center">×</div>
        <div className="space-y-1.5">
          <Label htmlFor="labor-hours" className="text-sm text-muted-foreground">
            Hours
          </Label>
          <Input
            id="labor-hours"
            type="number"
            min="0"
            step="0.25"
            value={laborHours || ""}
            onChange={(e) => onHoursChange(parseFloat(e.target.value) || 0)}
            className="w-24 text-right"
            placeholder="0"
          />
        </div>
        <div className="text-muted-foreground self-center">=</div>
        <div className="space-y-1.5">
          <Label className="text-sm text-muted-foreground">Labor Total</Label>
          <div className="h-10 px-3 flex items-center bg-muted rounded-md font-medium min-w-[100px] justify-end">
            ${laborTotal.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceLaborSection;
