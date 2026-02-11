import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { CreditCard, Banknote, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type PaymentMethod = "card" | "cash" | "ach";

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange: (value: PaymentMethod) => void;
  showFees?: boolean;
  disabledMethods?: PaymentMethod[];
}

const PaymentMethodSelector = ({ 
  value, 
  onChange, 
  showFees = false,
  disabledMethods = [] 
}: PaymentMethodSelectorProps) => {
  const methods = [
    {
      id: "card" as PaymentMethod,
      icon: CreditCard,
      iconColor: "text-primary",
      title: "Pay by Card",
      description: "Customer pays online via Stripe",
      processingFee: "2.9% + 30¢",
      platformFee: "5%",
    },
    {
      id: "ach" as PaymentMethod,
      icon: Building2,
      iconColor: "text-blue-600",
      title: "Bank Transfer (ACH)",
      description: "Customer pays directly from bank account",
      processingFee: "0.8%",
      platformFee: "5%",
      badge: "Lower Processing",
    },
    {
      id: "cash" as PaymentMethod,
      icon: Banknote,
      iconColor: "text-green-600",
      title: "Pay with Cash",
      description: "Customer pays in person",
      processingFee: "None",
      platformFee: "7%",
    },
  ];

  return (
    <RadioGroup 
      value={value} 
      onValueChange={(v) => onChange(v as PaymentMethod)} 
      className="space-y-3"
    >
      {methods.map((method) => {
        const isDisabled = disabledMethods.includes(method.id);
        const Icon = method.icon;
        
        return (
          <div 
            key={method.id}
            className={`flex items-center space-x-3 border rounded-lg p-4 transition-colors ${
              isDisabled 
                ? "opacity-50 cursor-not-allowed bg-muted/30" 
                : "cursor-pointer hover:bg-muted/50"
            }`}
          >
            <RadioGroupItem 
              value={method.id} 
              id={method.id} 
              disabled={isDisabled}
            />
            <Label 
              htmlFor={method.id} 
              className={`flex items-center gap-3 flex-1 ${
                isDisabled ? "cursor-not-allowed" : "cursor-pointer"
              }`}
            >
              <Icon className={`h-5 w-5 ${method.iconColor}`} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">{method.title}</p>
                  {method.badge && (
                    <Badge variant="secondary" className="text-xs">
                      {method.badge}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{method.description}</p>
                {showFees && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Processing: {method.processingFee} • Platform: {method.platformFee}
                  </p>
                )}
              </div>
            </Label>
          </div>
        );
      })}
    </RadioGroup>
  );
};

export default PaymentMethodSelector;
