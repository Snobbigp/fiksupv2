import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

export interface LineItem {
  id: string;
  description: string;
  amount: number;
  quantity?: number;
}

interface InvoiceLineItemsSectionProps {
  title: string;
  items: LineItem[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, field: "description" | "amount" | "quantity", value: string | number) => void;
  addButtonText: string;
  placeholder: string;
  showQuantity?: boolean;
}

const InvoiceLineItemsSection = ({
  title,
  items,
  onAdd,
  onRemove,
  onUpdate,
  addButtonText,
  placeholder,
  showQuantity = false,
}: InvoiceLineItemsSectionProps) => {
  return (
    <div className="space-y-3">
      <Label className="text-base font-medium">{title}</Label>
      {items.map((item) => {
        const lineTotal = showQuantity ? (item.quantity || 1) * (item.amount || 0) : item.amount || 0;
        return (
          <div key={item.id} className="flex gap-2 items-start">
            <div className="flex-1">
              <Input
                placeholder={placeholder}
                value={item.description}
                onChange={(e) => onUpdate(item.id, "description", e.target.value)}
              />
            </div>
            {showQuantity && (
              <div className="w-20">
                <Input
                  type="number"
                  placeholder="Qty"
                  min="1"
                  step="1"
                  value={item.quantity || ""}
                  onChange={(e) => onUpdate(item.id, "quantity", parseInt(e.target.value) || 1)}
                  className="text-center"
                />
              </div>
            )}
            <div className="w-28">
              <Input
                type="number"
                placeholder="0.00"
                min="0"
                step="0.01"
                value={item.amount || ""}
                onChange={(e) => onUpdate(item.id, "amount", parseFloat(e.target.value) || 0)}
                className="text-right"
              />
            </div>
            {showQuantity && (
              <div className="w-24 flex items-center justify-end text-sm text-muted-foreground">
                ${lineTotal.toFixed(2)}
              </div>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onRemove(item.id)}
              disabled={items.length === 1}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <Plus className="h-4 w-4 mr-2" />
        {addButtonText}
      </Button>
    </div>
  );
};

export default InvoiceLineItemsSection;
