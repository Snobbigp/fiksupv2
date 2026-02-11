import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Download, Car, User, FileText, Loader2, Store, Phone, Mail, MapPin, CreditCard, Building2, CheckCircle2, Banknote, Sparkles } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import PaymentStatusBadge from "@/components/payment/PaymentStatusBadge";
import PaymentMethodBadge from "@/components/payment/PaymentMethodBadge";

interface InvoiceData {
  id: string;
  request_id: string;
  total_amount: number;
  line_items: LineItem[];
  payment_method: string;
  payment_status: string;
  status: string;
  notes: string | null;
  created_at: string;
  stripe_payment_link: string | null;
  ach_status: string | null;
  financing_status: string | null;
  shop: {
    shop_name: string;
    address: string | null;
    city: string | null;
    state: string | null;
    zip_code: string | null;
    phone: string | null;
    email: string | null;
  };
  request: {
    vehicle_year: number;
    vehicle_make: string;
    vehicle_model: string;
    service_type: string;
    description: string;
  };
  customer: {
    full_name: string;
    email: string;
    phone: string;
  } | null;
}

interface LineItem {
  description: string;
  amount: number;
  type?: string;
  quantity?: number;
  unit_price?: number;
  vin?: string;
  mileage_in?: string;
  mileage_out?: string;
  date_dropped_off?: string;
  date_paid?: string;
  date_picked_up?: string;
}

const CustomerInvoiceView = () => {
  const { requestId } = useParams<{ requestId: string }>();
  const [searchParams] = useSearchParams();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);

  // Check for payment status from URL params
  useEffect(() => {
    const paymentStatus = searchParams.get("payment");
    if (paymentStatus === "success") {
      toast.success("Payment successful! Thank you for your payment.");
    } else if (paymentStatus === "cancelled") {
      toast.info("Payment was cancelled.");
    }
  }, [searchParams]);

  useEffect(() => {
    if (requestId) {
      fetchInvoice();
    }
  }, [requestId]);

  const fetchInvoice = async () => {
    try {
      // Fetch invoice with shop info
      const { data: invoiceData, error: invoiceError } = await supabase
        .from("job_invoices")
        .select(`
          id,
          request_id,
          total_amount,
          line_items,
          payment_method,
          payment_status,
          status,
          notes,
          created_at,
          stripe_payment_link,
          ach_status,
          financing_status,
          shop:repair_shops(shop_name, address, city, state, zip_code, phone, email)
        `)
        .eq("request_id", requestId)
        .maybeSingle();

      if (invoiceError || !invoiceData) {
        toast.error("Invoice not found");
        setIsLoading(false);
        return;
      }

      // Fetch request details
      const { data: requestData } = await supabase
        .from("repair_requests")
        .select("vehicle_year, vehicle_make, vehicle_model, service_type, description, user_id")
        .eq("id", requestId)
        .single();

      // Fetch customer info
      const { data: contactData } = await supabase.rpc("get_request_contact_info", {
        request_id: requestId,
      });

      setInvoice({
        ...invoiceData,
        line_items: (invoiceData.line_items as unknown) as LineItem[],
        shop: invoiceData.shop as InvoiceData['shop'],
        request: requestData || { vehicle_year: 0, vehicle_make: '', vehicle_model: '', service_type: '', description: '' },
        customer: contactData?.[0] || null,
      });
    } catch (error) {
      console.error("Error fetching invoice:", error);
      toast.error("Failed to load invoice");
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(cents / 100);
  };

  const formatServiceType = (type: string) => {
    return type
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current || !invoice) return;

    setIsDownloading(true);
    try {
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 10;

      pdf.addImage(imgData, "PNG", imgX, imgY, imgWidth * ratio, imgHeight * ratio);

      const vehicleInfo = `${invoice.request.vehicle_year}_${invoice.request.vehicle_make}_${invoice.request.vehicle_model}`.replace(/\s+/g, "_");
      const date = new Date(invoice.created_at).toISOString().split("T")[0];
      pdf.save(`Invoice_${vehicleInfo}_${date}.pdf`);

      toast.success("Invoice downloaded!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to download invoice");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCardPayment = async () => {
    if (!invoice) return;
    setIsProcessingPayment(true);
    try {
      // Use existing Stripe payment link if available
      if (invoice.stripe_payment_link) {
        window.open(invoice.stripe_payment_link, "_blank");
        return;
      }
      toast.error("Payment link not available. Please contact the shop.");
    } catch (error) {
      console.error("Error initiating card payment:", error);
      toast.error("Failed to initiate payment");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleACHPayment = async () => {
    if (!invoice) return;
    setIsProcessingPayment(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-ach-payment", {
        body: { invoiceId: invoice.id },
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, "_blank");
      } else {
        throw new Error("No payment URL returned");
      }
    } catch (error: any) {
      console.error("Error initiating ACH payment:", error);
      toast.error(error.message || "Failed to initiate bank transfer");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-background">
        <Header title="Invoice" />
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">Invoice not found</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const laborItems = invoice.line_items.filter((item) => item.type === "labor");
  const partsItems = invoice.line_items.filter((item) => item.type === "parts");
  const suppliesItems = invoice.line_items.filter((item) => item.type === "supplies");
  const taxItems = invoice.line_items.filter((item) => item.type === "tax");
  const vehicleInfo = invoice.line_items.find((item) => item.type === "vehicle_info");
  const subtotal = invoice.line_items.filter((item) => item.type !== "tax" && item.type !== "vehicle_info").reduce((sum, item) => sum + item.amount, 0);

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-background">
      <Header title="Invoice" />
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Download Button */}
        <div className="flex justify-end mb-4">
          <Button onClick={handleDownloadPDF} disabled={isDownloading}>
            {isDownloading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Download PDF
          </Button>
        </div>

        {/* Invoice Content - This will be captured for PDF */}
        <div ref={invoiceRef} className="bg-white p-6 rounded-lg shadow-sm">
          {/* Shop Header */}
          <div className="mb-6 pb-4 border-b">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Store className="h-5 w-5 text-primary" />
                  <h1 className="text-xl font-bold">{invoice.shop.shop_name}</h1>
                </div>
                {(invoice.shop.address || invoice.shop.city) && (
                  <div className="flex items-start gap-2 text-sm text-muted-foreground mb-1">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                      {[invoice.shop.address, invoice.shop.city, invoice.shop.state, invoice.shop.zip_code]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                )}
                {invoice.shop.phone && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Phone className="h-4 w-4" />
                    <span>{invoice.shop.phone}</span>
                  </div>
                )}
                {invoice.shop.email && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{invoice.shop.email}</span>
                  </div>
                )}
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-primary">INVOICE</h2>
                <p className="text-sm text-muted-foreground">
                  Date: {new Date(invoice.created_at).toLocaleDateString()}
                </p>
                <PaymentStatusBadge status={invoice.payment_status} className="mt-2" />
              </div>
            </div>
          </div>

          {/* Vehicle & Customer Info */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <Card className="shadow-none border">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Car className="h-4 w-4" />
                  Vehicle
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <p className="font-medium">
                  {invoice.request.vehicle_year} {invoice.request.vehicle_make} {invoice.request.vehicle_model}
                </p>
                <Badge variant="outline">
                  {formatServiceType(invoice.request.service_type)}
                </Badge>
                
                {vehicleInfo?.vin && (
                  <p className="text-xs">
                    <span className="font-medium">VIN:</span> {vehicleInfo.vin}
                  </p>
                )}
                
                {(vehicleInfo?.mileage_in || vehicleInfo?.mileage_out) && (
                  <div className="flex gap-4 text-xs">
                    {vehicleInfo.mileage_in && (
                      <span><span className="font-medium">Mileage In:</span> {vehicleInfo.mileage_in}</span>
                    )}
                    {vehicleInfo.mileage_out && (
                      <span><span className="font-medium">Mileage Out:</span> {vehicleInfo.mileage_out}</span>
                    )}
                  </div>
                )}
                
                {(vehicleInfo?.date_dropped_off || vehicleInfo?.date_paid || vehicleInfo?.date_picked_up) && (
                  <div className="text-xs space-y-1 pt-1 border-t">
                    {vehicleInfo.date_dropped_off && (
                      <p><span className="font-medium">Dropped Off:</span> {formatDate(vehicleInfo.date_dropped_off)}</p>
                    )}
                    {vehicleInfo.date_paid && (
                      <p><span className="font-medium">Paid:</span> {formatDate(vehicleInfo.date_paid)}</p>
                    )}
                    {vehicleInfo.date_picked_up && (
                      <p><span className="font-medium">Picked Up:</span> {formatDate(vehicleInfo.date_picked_up)}</p>
                    )}
                  </div>
                )}
                
                {invoice.request.description && (
                  <p className="text-muted-foreground mt-2 text-xs">{invoice.request.description}</p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-none border">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <User className="h-4 w-4" />
                  Bill To
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                {invoice.customer ? (
                  <>
                    {invoice.customer.full_name && <p className="font-medium">{invoice.customer.full_name}</p>}
                    <p>{invoice.customer.email}</p>
                    {invoice.customer.phone && <p>{invoice.customer.phone}</p>}
                  </>
                ) : (
                  <p className="text-muted-foreground">Customer info not available</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Line Items */}
          <Card className="shadow-none border mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4" />
                Invoice Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-semibold">Description</th>
                    <th className="text-right py-2 font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Labor */}
                  {laborItems.length > 0 && (
                    <>
                      <tr>
                        <td colSpan={2} className="pt-4 pb-1 font-medium text-muted-foreground">
                          Labor
                        </td>
                      </tr>
                      {laborItems.map((item, idx) => (
                        <tr key={`labor-${idx}`} className="border-b border-dashed">
                          <td className="py-2 pl-4">{item.description}</td>
                          <td className="py-2 text-right">{formatCurrency(item.amount)}</td>
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Parts */}
                  {partsItems.length > 0 && (
                    <>
                      <tr>
                        <td colSpan={2} className="pt-4 pb-1 font-medium text-muted-foreground">
                          Parts
                        </td>
                      </tr>
                      {partsItems.map((item, idx) => (
                        <tr key={`parts-${idx}`} className="border-b border-dashed">
                          <td className="py-2 pl-4">{item.description}</td>
                          <td className="py-2 text-right">{formatCurrency(item.amount)}</td>
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Supplies */}
                  {suppliesItems.length > 0 && (
                    <>
                      <tr>
                        <td colSpan={2} className="pt-4 pb-1 font-medium text-muted-foreground">
                          Supplies
                        </td>
                      </tr>
                      {suppliesItems.map((item, idx) => (
                        <tr key={`supplies-${idx}`} className="border-b border-dashed">
                          <td className="py-2 pl-4">{item.description}</td>
                          <td className="py-2 text-right">{formatCurrency(item.amount)}</td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>

              <Separator className="my-4" />

              {/* Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {taxItems.map((item, idx) => (
                  <div key={`tax-${idx}`} className="flex justify-between text-muted-foreground">
                    <span>{item.description}</span>
                    <span>{formatCurrency(item.amount)}</span>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(invoice.total_amount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method & Notes */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="text-sm flex items-center gap-2">
              <span className="font-medium">Payment Method: </span>
              <PaymentMethodBadge method={invoice.payment_method} />
            </div>
            {invoice.notes && (
              <div className="text-sm">
                <span className="font-medium">Notes: </span>
                <span className="text-muted-foreground">{invoice.notes}</span>
              </div>
            )}
          </div>

          {/* Payment Actions - Only show if not paid */}
          {invoice.payment_status !== "paid" && (
            <Card className="mt-6 border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Pay Now
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Choose your preferred payment method to complete your payment of{" "}
                  <span className="font-semibold text-foreground">{formatCurrency(invoice.total_amount)}</span>.
                </p>
                
                {/* Show all payment options for online invoices */}
                {invoice.payment_method !== "cash" && invoice.payment_method !== "in_person" ? (
                  <div className="grid gap-3">
                    {/* Card Payment */}
                    <Button
                      onClick={handleCardPayment}
                      disabled={isProcessingPayment}
                      className="w-full justify-start h-auto py-3"
                    >
                      {isProcessingPayment ? (
                        <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                      ) : (
                        <CreditCard className="h-5 w-5 mr-3" />
                      )}
                      <div className="text-left">
                        <div className="font-medium">Pay with Card</div>
                        <div className="text-xs opacity-80">Credit or debit card via Stripe</div>
                      </div>
                    </Button>

                    {/* ACH Bank Transfer */}
                    <Button
                      onClick={handleACHPayment}
                      disabled={isProcessingPayment}
                      variant="outline"
                      className="w-full justify-start h-auto py-3"
                    >
                      {isProcessingPayment ? (
                        <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                      ) : (
                        <Building2 className="h-5 w-5 mr-3" />
                      )}
                      <div className="text-left flex-1">
                        <div className="font-medium flex items-center gap-2">
                          Bank Transfer (ACH)
                          <Badge variant="secondary" className="text-xs">Lower Fees</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">Pay directly from your bank account</div>
                      </div>
                    </Button>

                    {/* Financing Option */}
                    <Button
                      onClick={handleCardPayment}
                      disabled={isProcessingPayment}
                      variant="outline"
                      className="w-full justify-start h-auto py-3"
                    >
                      {isProcessingPayment ? (
                        <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-5 w-5 mr-3" />
                      )}
                      <div className="text-left flex-1">
                        <div className="font-medium flex items-center gap-2">
                          Apply for Financing
                          <Badge variant="outline" className="text-xs">Pay Over Time</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">Split into monthly payments via Klarna</div>
                      </div>
                    </Button>

                    <Separator className="my-2" />

                    {/* Cash Option */}
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 text-sm">
                      <Banknote className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Prefer to pay in person?</p>
                        <p className="text-xs text-muted-foreground">
                          Contact the shop to arrange cash or in-person payment.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Cash/In-Person invoice */
                  <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                    <div className="flex items-center gap-3">
                      <Banknote className="h-6 w-6 text-green-600" />
                      <div>
                        <p className="font-medium text-green-800">Payment Due In Person</p>
                        <p className="text-sm text-green-600">
                          Please pay {formatCurrency(invoice.total_amount)} when you pick up your vehicle at the shop.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Payment Success Message */}
          {invoice.payment_status === "paid" && (
            <Card className="mt-6 border-green-500/20 bg-green-50">
              <CardContent className="py-4 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-800">Payment Complete</p>
                  <p className="text-sm text-green-600">
                    Thank you! This invoice has been paid.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Footer */}
          <div className="mt-8 pt-4 border-t text-center text-xs text-muted-foreground">
            <p>Thank you for your business!</p>
            <p className="mt-1">Generated via Fiksup</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerInvoiceView;
