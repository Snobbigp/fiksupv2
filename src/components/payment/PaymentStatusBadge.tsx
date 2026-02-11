import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, XCircle, RefreshCw, AlertCircle } from "lucide-react";

interface PaymentStatusBadgeProps {
  status: string;
  className?: string;
}

const PaymentStatusBadge = ({ status, className = "" }: PaymentStatusBadgeProps) => {
  const statusConfig: Record<string, { 
    label: string; 
    variant: "default" | "secondary" | "destructive" | "outline";
    icon: React.ElementType;
    colorClass: string;
  }> = {
    paid: {
      label: "Paid",
      variant: "default",
      icon: CheckCircle2,
      colorClass: "bg-green-500 hover:bg-green-600",
    },
    succeeded: {
      label: "Paid",
      variant: "default",
      icon: CheckCircle2,
      colorClass: "bg-green-500 hover:bg-green-600",
    },
    pending: {
      label: "Pending",
      variant: "secondary",
      icon: Clock,
      colorClass: "",
    },
    processing: {
      label: "Processing",
      variant: "secondary",
      icon: RefreshCw,
      colorClass: "bg-blue-100 text-blue-700",
    },
    failed: {
      label: "Failed",
      variant: "destructive",
      icon: XCircle,
      colorClass: "",
    },
    refunded: {
      label: "Refunded",
      variant: "outline",
      icon: RefreshCw,
      colorClass: "border-orange-500 text-orange-600",
    },
    cancelled: {
      label: "Cancelled",
      variant: "outline",
      icon: AlertCircle,
      colorClass: "",
    },
  };

  const config = statusConfig[status.toLowerCase()] || {
    label: status,
    variant: "secondary" as const,
    icon: Clock,
    colorClass: "",
  };

  const Icon = config.icon;

  return (
    <Badge 
      variant={config.variant} 
      className={`${config.colorClass} ${className} flex items-center gap-1`}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
};

export default PaymentStatusBadge;
