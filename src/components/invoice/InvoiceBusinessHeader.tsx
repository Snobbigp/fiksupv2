import { Building2, Phone, Mail, MapPin } from "lucide-react";

interface ShopInfo {
  shop_name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  phone: string | null;
  email: string | null;
}

interface InvoiceBusinessHeaderProps {
  shopInfo: ShopInfo | null;
}

const InvoiceBusinessHeader = ({ shopInfo }: InvoiceBusinessHeaderProps) => {
  if (!shopInfo) return null;

  const hasAddress = shopInfo.address || shopInfo.city || shopInfo.state || shopInfo.zip_code;
  const cityStateZip = [
    shopInfo.city,
    shopInfo.state,
    shopInfo.zip_code
  ].filter(Boolean).join(", ");

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-lg p-6 mb-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary tracking-tight">INVOICE</h1>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-2 mb-2">
            <Building2 className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold">{shopInfo.shop_name}</h2>
          </div>
          {hasAddress && (
            <div className="text-sm text-muted-foreground space-y-0.5">
              {shopInfo.address && <p>{shopInfo.address}</p>}
              {cityStateZip && <p>{cityStateZip}</p>}
            </div>
          )}
          <div className="flex items-center justify-end gap-4 mt-2 text-sm text-muted-foreground">
            {shopInfo.phone && (
              <span className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                {shopInfo.phone}
              </span>
            )}
            {shopInfo.email && (
              <span className="flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {shopInfo.email}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceBusinessHeader;
