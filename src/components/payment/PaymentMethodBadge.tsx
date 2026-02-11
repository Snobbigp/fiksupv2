import { Badge } from "@/components/ui/badge";
import { CreditCard, Building2, Banknote } from "lucide-react";

interface PaymentMethodBadgeProps {
  method: string;
  className?: string;
}

const PaymentMethodBadge = ({ method, className = "" }: PaymentMethodBadgeProps) => {
  const methodConfig: Record<string, { 
    label: string; 
    icon: React.ElementType;
    colorClass: string;
  }> = {
    card: {
      label: "Online",
      icon: CreditCard,
      colorClass: "bg-purple-100 text-purple-700 border-purple-200",
    },
    ach: {
      label: "Bank Transfer",
      icon: Building2,
      colorClass: "bg-blue-100 text-blue-700 border-blue-200",
    },
    cash: {
      label: "In Person",
      icon: Banknote,
      colorClass: "bg-green-100 text-green-700 border-green-200",
    },
    in_person: {
      label: "In Person",
      icon: Banknote,
      colorClass: "bg-green-100 text-green-700 border-green-200",
    },
    online: {
      label: "Online",
      icon: CreditCard,
      colorClass: "bg-purple-100 text-purple-700 border-purple-200",
    },
  };

  const config = methodConfig[method.toLowerCase()] || {
    label: method,
    icon: CreditCard,
    colorClass: "",
  };

  const Icon = config.icon;

  return (
    <Badge 
      variant="outline" 
      className={`${config.colorClass} ${className} flex items-center gap-1`}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
};

export default PaymentMethodBadge;
