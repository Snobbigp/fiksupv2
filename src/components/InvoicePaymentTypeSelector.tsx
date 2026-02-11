import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Globe, Store } from "lucide-react";

export type InvoicePaymentType = "online" | "in_person";

interface InvoicePaymentTypeSelectorProps {
  value: InvoicePaymentType;
  onChange: (value: InvoicePaymentType) => void;
}

const InvoicePaymentTypeSelector = ({ value, onChange }: InvoicePaymentTypeSelectorProps) => {
  const types = [
    {
      id: "online" as InvoicePaymentType,
      icon: Globe,
      iconColor: "text-primary",
      title: "Pay Online",
      description: "Customer chooses: Card, Bank Transfer (ACH), or Financing",
    },
    {
      id: "in_person" as InvoicePaymentType,
      icon: Store,
      iconColor: "text-green-600",
      title: "Pay In Person",
      description: "Customer pays at the shop (cash, card, etc.)",
    },
  ];

  return (
    <RadioGroup 
      value={value} 
      onValueChange={(v) => onChange(v as InvoicePaymentType)} 
      className="space-y-3"
    >
      {types.map((type) => {
        const Icon = type.icon;
        
        return (
          <div 
            key={type.id}
            className="flex items-center space-x-3 border rounded-lg p-4 transition-colors cursor-pointer hover:bg-muted/50"
          >
            <RadioGroupItem value={type.id} id={type.id} />
            <Label htmlFor={type.id} className="flex items-center gap-3 flex-1 cursor-pointer">
              <Icon className={`h-5 w-5 ${type.iconColor}`} />
              <div className="flex-1">
                <p className="font-medium">{type.title}</p>
                <p className="text-sm text-muted-foreground">{type.description}</p>
              </div>
            </Label>
          </div>
        );
      })}
    </RadioGroup>
  );
};

export default InvoicePaymentTypeSelector;
