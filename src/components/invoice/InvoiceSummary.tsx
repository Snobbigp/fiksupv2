import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface InvoiceSummaryProps {
  laborTotal: number;
  partsTotal: number;
  suppliesTotal: number;
  taxRate: number;
  onTaxRateChange: (value: number) => void;
  shopState?: string | null;
}

const InvoiceSummary = ({
  laborTotal,
  partsTotal,
  suppliesTotal,
  taxRate,
  onTaxRateChange,
  shopState,
}: InvoiceSummaryProps) => {
  const subtotal = laborTotal + partsTotal + suppliesTotal;
  // Tax applies only to parts and supplies, not labor
  const taxableAmount = partsTotal + suppliesTotal;
  const taxAmount = taxableAmount * (taxRate / 100);
  const total = subtotal + taxAmount;

  return (
    <div className="space-y-3 bg-muted/50 rounded-lg p-4">
      <div className="space-y-2">
        {laborTotal > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Labor</span>
            <span>${laborTotal.toFixed(2)}</span>
          </div>
        )}
        {partsTotal > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Parts</span>
            <span>${partsTotal.toFixed(2)}</span>
          </div>
        )}
        {suppliesTotal > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Supplies</span>
            <span>${suppliesTotal.toFixed(2)}</span>
          </div>
        )}
      </div>

      <Separator />

      <div className="flex justify-between font-medium">
        <span>Subtotal</span>
        <span>${subtotal.toFixed(2)}</span>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="tax-rate" className="text-muted-foreground whitespace-nowrap">
            Tax Rate{shopState ? ` (${shopState})` : ""}
          </Label>
          <div className="relative">
            <Input
              id="tax-rate"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={taxRate || ""}
              onChange={(e) => onTaxRateChange(parseFloat(e.target.value) || 0)}
              className="w-20 text-right pr-7"
              placeholder="0"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
          </div>
        </div>
        <span>${taxAmount.toFixed(2)}</span>
      </div>
      {shopState && taxRate > 0 && (
        <p className="text-xs text-muted-foreground">
          Auto-filled based on shop location. Adjust if local rates differ.
        </p>
      )}

      <Separator />

      <div className="flex justify-between text-lg font-bold">
        <span>TOTAL</span>
        <span>${total.toFixed(2)}</span>
      </div>
    </div>
  );
};

export default InvoiceSummary;
