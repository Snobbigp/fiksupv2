import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Car, MapPin, User, FileText, Loader2, Send, Package, ShoppingBag, Calendar, Phone, Mail } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import InvoicePaymentTypeSelector, { InvoicePaymentType } from "@/components/InvoicePaymentTypeSelector";
import InvoiceBusinessHeader from "@/components/invoice/InvoiceBusinessHeader";
import InvoiceLaborSection from "@/components/invoice/InvoiceLaborSection";
import InvoiceLineItemsSection, { LineItem } from "@/components/invoice/InvoiceLineItemsSection";
import InvoiceSummary from "@/components/invoice/InvoiceSummary";
import { getStateTaxRate } from "@/lib/taxRates";

interface RepairRequest {
  id: string;
  vehicle_year: number;
  vehicle_make: string;
  vehicle_model: string;
  service_type: string;
  description: string;
  city: string;
  state: string;
  zip_code: string;
  user_id: string;
}

interface CustomerInfo {
  email: string;
  full_name: string;
  phone: string;
}

interface ShopInfo {
  id: string;
  shop_name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  phone: string | null;
  email: string | null;
}



const createEmptyLineItem = (withQuantity = false): LineItem => ({
  id: crypto.randomUUID(),
  description: "",
  amount: 0,
  ...(withQuantity ? { quantity: 1 } : {}),
});

const JobInvoice = () => {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [shopInfo, setShopInfo] = useState<ShopInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  // Labor
  const [laborRate, setLaborRate] = useState<number>(0);
  const [laborHours, setLaborHours] = useState<number>(0);

  // Parts
  const [parts, setParts] = useState<LineItem[]>([createEmptyLineItem(true)]);

  // Supplies
  const [supplies, setSupplies] = useState<LineItem[]>([createEmptyLineItem()]);

  // Tax
  const [taxRate, setTaxRate] = useState<number>(0);

  // Vehicle tracking
  const [vin, setVin] = useState("");
  const [mileageIn, setMileageIn] = useState("");
  const [mileageOut, setMileageOut] = useState("");
  const [dateDroppedOff, setDateDroppedOff] = useState("");
  const [datePaid, setDatePaid] = useState("");
  const [datePickedUp, setDatePickedUp] = useState("");

  const [paymentType, setPaymentType] = useState<InvoicePaymentType>("online");
  const [notes, setNotes] = useState("");

  // Editable contact info
  const [editableEmail, setEditableEmail] = useState("");
  const [editablePhone, setEditablePhone] = useState("");

  // Calculations
  const laborTotal = laborRate * laborHours;
  const partsTotal = parts.reduce((sum, item) => sum + ((item.quantity || 1) * (item.amount || 0)), 0);
  const suppliesTotal = supplies.reduce((sum, item) => sum + (item.amount || 0), 0);
  const subtotal = laborTotal + partsTotal + suppliesTotal;
  // Tax applies only to parts and supplies, not labor
  const taxableAmount = partsTotal + suppliesTotal;
  const taxAmount = taxableAmount * (taxRate / 100);
  const total = subtotal + taxAmount;

  useEffect(() => {
    if (!loading && !user) {
      toast.error("Please sign in to access this page");
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && requestId) {
      fetchData();
    }
  }, [user, requestId]);

  const fetchData = async () => {
    if (!user || !requestId) return;

    try {
      // Get current shop with all business info
      const { data: shopData } = await supabase
        .from("repair_shops")
        .select("id, shop_name, address, city, state, zip_code, phone, email")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!shopData) {
        toast.error("Shop profile not found");
        navigate("/browse");
        return;
      }
      setShopInfo(shopData);
      
      // Auto-populate tax rate based on shop's state
      if (shopData.state) {
        const stateTaxRate = getStateTaxRate(shopData.state);
        setTaxRate(stateTaxRate);
      }

      // Get the repair request
      const { data: requestData, error: requestError } = await supabase
        .from("repair_requests")
        .select("*")
        .eq("id", requestId)
        .eq("accepted_by_shop_id", shopData.id)
        .maybeSingle();

      if (requestError || !requestData) {
        toast.error("Request not found or not assigned to your shop");
        navigate("/browse");
        return;
      }
      setRequest(requestData);

      // Get customer contact info
      const { data: contactData } = await supabase.rpc("get_request_contact_info", {
        request_id: requestId,
      });

      if (contactData && contactData.length > 0) {
        setCustomerInfo(contactData[0]);
        // Initialize editable fields with fetched data
        setEditableEmail(contactData[0].email || "");
        setEditablePhone(contactData[0].phone || "");
      }

      // Check if there's an existing invoice
      const { data: existingInvoice } = await supabase
        .from("job_invoices")
        .select("*")
        .eq("request_id", requestId)
        .eq("shop_id", shopData.id)
        .maybeSingle();

      if (existingInvoice) {
        loadExistingInvoice(existingInvoice);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load job details");
    } finally {
      setIsLoading(false);
    }
  };

  const loadExistingInvoice = (invoice: any) => {
    const lineItems = invoice.line_items || [];

    // Parse labor from line items
    const laborItem = lineItems.find((item: any) => item.type === "labor");
    if (laborItem) {
      // Try to parse rate and hours from description
      const match = laborItem.description?.match(/\((\d+\.?\d*)\s*hrs?\s*@\s*\$(\d+\.?\d*)\/hr\)/);
      if (match) {
        setLaborHours(parseFloat(match[1]));
        setLaborRate(parseFloat(match[2]));
      }
    }

    // Parse parts
    const partsItems = lineItems.filter((item: any) => item.type === "parts");
    if (partsItems.length > 0) {
      setParts(
        partsItems.map((item: any) => ({
          id: crypto.randomUUID(),
          description: item.description || "",
          amount: (item.unit_price || item.amount || 0) / 100,
          quantity: item.quantity || 1,
        }))
      );
    }

    // Parse supplies
    const suppliesItems = lineItems.filter((item: any) => item.type === "supplies");
    if (suppliesItems.length > 0) {
      setSupplies(
        suppliesItems.map((item: any) => ({
          id: crypto.randomUUID(),
          description: item.description || "",
          amount: (item.amount || 0) / 100,
        }))
      );
    }

    // Parse tax rate from line items
    const taxItem = lineItems.find((item: any) => item.type === "tax");
    if (taxItem) {
      const taxMatch = taxItem.description?.match(/Tax\s*\((\d+\.?\d*)%\)/);
      if (taxMatch) {
        setTaxRate(parseFloat(taxMatch[1]));
      }
    }

    // Load vehicle tracking info
    const vehicleInfo = lineItems.find((item: any) => item.type === "vehicle_info");
    if (vehicleInfo) {
      setVin(vehicleInfo.vin || "");
      setMileageIn(vehicleInfo.mileage_in || "");
      setMileageOut(vehicleInfo.mileage_out || "");
      setDateDroppedOff(vehicleInfo.date_dropped_off || "");
      setDatePaid(vehicleInfo.date_paid || "");
      setDatePickedUp(vehicleInfo.date_picked_up || "");
    }

    // Map legacy payment methods to new payment types
    const method = invoice.payment_method;
    if (method === "cash" || method === "in_person") {
      setPaymentType("in_person");
    } else {
      setPaymentType("online");
    }
    setNotes(invoice.notes || "");
  };

  const formatServiceType = (type: string) => {
    return type
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Parts handlers
  const addPart = () => setParts([...parts, createEmptyLineItem(true)]);
  const removePart = (id: string) => {
    if (parts.length > 1) setParts(parts.filter((item) => item.id !== id));
  };
  const updatePart = (id: string, field: "description" | "amount" | "quantity", value: string | number) => {
    setParts(parts.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  // Supplies handlers
  const addSupply = () => setSupplies([...supplies, createEmptyLineItem()]);
  const removeSupply = (id: string) => {
    if (supplies.length > 1) setSupplies(supplies.filter((item) => item.id !== id));
  };
  const updateSupply = (id: string, field: "description" | "amount", value: string | number) => {
    setSupplies(supplies.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  // Use editable fields for contact validation
  const hasEmail = !!editableEmail.trim();
  const hasPhone = !!editablePhone.trim();
  const canSendInvoice = hasEmail || hasPhone;

  // Basic email validation
  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  // Basic phone validation (10-11 digits)
  const isValidPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 11;
  };

  const handleSendInvoice = async () => {
    if (total <= 0) {
      toast.error("Please add items to the invoice");
      return;
    }

    if (!canSendInvoice) {
      toast.error("Please add an email or phone number");
      return;
    }

    // Validate email if provided
    if (hasEmail && !isValidEmail(editableEmail)) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Validate phone if provided (and no email)
    if (!hasEmail && hasPhone && !isValidPhone(editablePhone)) {
      toast.error("Please enter a valid phone number (10 digits)");
      return;
    }

    setIsSending(true);

    try {
      // Build all line items with types
      const validParts = parts.filter((p) => p.description.trim() && p.amount > 0);
      const validSupplies = supplies.filter((s) => s.description.trim() && s.amount > 0);

      const allLineItems = [
        // Vehicle tracking info (stored but not displayed as line item)
        {
          type: "vehicle_info",
          description: "Vehicle Information",
          amount: 0,
          vin: vin.trim(),
          mileage_in: mileageIn.trim(),
          mileage_out: mileageOut.trim(),
          date_dropped_off: dateDroppedOff,
          date_paid: datePaid,
          date_picked_up: datePickedUp,
        },
        // Labor
        ...(laborTotal > 0
          ? [
              {
                description: `Labor (${laborHours} hrs @ $${laborRate}/hr)`,
                amount: Math.round(laborTotal * 100),
                type: "labor",
              },
            ]
          : []),
        // Parts
        ...validParts.map((p) => ({
          description: `${p.description}${(p.quantity || 1) > 1 ? ` (x${p.quantity})` : ""}`,
          amount: Math.round((p.quantity || 1) * p.amount * 100),
          unit_price: Math.round(p.amount * 100),
          quantity: p.quantity || 1,
          type: "parts",
        })),
        // Supplies
        ...validSupplies.map((s) => ({
          description: s.description,
          amount: Math.round(s.amount * 100),
          type: "supplies",
        })),
        // Tax
        ...(taxAmount > 0
          ? [
              {
                description: `Tax (${taxRate}%)`,
                amount: Math.round(taxAmount * 100),
                type: "tax",
              },
            ]
          : []),
      ];

      // Map payment type to payment method for storage
      // "online" = customer will choose (card/ach/financing), "in_person" = cash
      const paymentMethod = paymentType === "in_person" ? "cash" : "card";

      // Create the invoice with the editable contact info
      const response = await supabase.functions.invoke("create-job-invoice", {
        body: {
          requestId,
          lineItems: allLineItems,
          paymentMethod,
          notes: notes.trim() || undefined,
          sendEmail: hasEmail,
          customerEmail: hasEmail ? editableEmail.trim() : undefined,
          customerPhone: hasPhone ? editablePhone.trim() : undefined,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const { invoiceId } = response.data;

      // If no email but we have phone, send SMS
      if (!hasEmail && hasPhone && invoiceId) {
        const smsResponse = await supabase.functions.invoke("send-invoice-sms", {
          body: {
            invoiceId,
            phoneNumber: editablePhone.trim(),
          },
        });

        if (smsResponse.error) {
          console.error("SMS sending error:", smsResponse.error);
          toast.warning("Invoice created but SMS notification failed");
        } else {
          toast.success("Invoice sent via SMS!");
        }
      } else if (hasEmail) {
        toast.success("Invoice sent to customer!");
      }

      navigate("/browse");
    } catch (error: any) {
      console.error("Error sending invoice:", error);
      toast.error(error.message || "Failed to send invoice");
    } finally {
      setIsSending(false);
    }
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!request) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Create Invoice" />
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Business Header */}
        <InvoiceBusinessHeader shopInfo={shopInfo} />

        {/* Job Details Card */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Car className="h-5 w-5" />
              Vehicle & Job Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="font-medium">
                {request.vehicle_year} {request.vehicle_make} {request.vehicle_model}
              </span>
              <span className="text-primary">{formatServiceType(request.service_type)}</span>
            </div>
            <p className="text-muted-foreground text-sm">{request.description}</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {request.city}, {request.state} {request.zip_code}
            </div>

            <Separator />

            {/* VIN */}
            <div className="space-y-2">
              <Label htmlFor="vin">VIN</Label>
              <Input
                id="vin"
                placeholder="Vehicle Identification Number"
                value={vin}
                onChange={(e) => setVin(e.target.value.toUpperCase())}
                maxLength={17}
              />
            </div>

            {/* Mileage */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="mileage-in">Mileage In</Label>
                <Input
                  id="mileage-in"
                  placeholder="e.g., 45,230"
                  value={mileageIn}
                  onChange={(e) => setMileageIn(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mileage-out">Mileage Out</Label>
                <Input
                  id="mileage-out"
                  placeholder="e.g., 45,245"
                  value={mileageOut}
                  onChange={(e) => setMileageOut(e.target.value)}
                />
              </div>
            </div>

            {/* Dates */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>Important Dates</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date-dropped-off">Date Dropped Off</Label>
                  <Input
                    id="date-dropped-off"
                    type="date"
                    value={dateDroppedOff}
                    onChange={(e) => setDateDroppedOff(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date-paid">Date Paid</Label>
                  <Input
                    id="date-paid"
                    type="date"
                    value={datePaid}
                    onChange={(e) => setDatePaid(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date-picked-up">Date Picked Up</Label>
                  <Input
                    id="date-picked-up"
                    type="date"
                    value={datePickedUp}
                    onChange={(e) => setDatePickedUp(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Customer Info Card */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5" />
              Bill To
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {customerInfo?.full_name && (
              <p className="font-medium text-sm">{customerInfo.full_name}</p>
            )}
            
            {/* Editable Email */}
            <div className="space-y-2">
              <Label htmlFor="customer-email" className="flex items-center gap-1.5 text-sm">
                <Mail className="h-3.5 w-3.5" />
                Email
              </Label>
              <Input
                id="customer-email"
                type="email"
                placeholder="customer@email.com"
                value={editableEmail}
                onChange={(e) => setEditableEmail(e.target.value)}
              />
            </div>

            {/* Editable Phone */}
            <div className="space-y-2">
              <Label htmlFor="customer-phone" className="flex items-center gap-1.5 text-sm">
                <Phone className="h-3.5 w-3.5" />
                Phone
              </Label>
              <Input
                id="customer-phone"
                type="tel"
                placeholder="(555) 123-4567"
                value={editablePhone}
                onChange={(e) => setEditablePhone(e.target.value)}
              />
            </div>

            {/* Status indicator */}
            {hasEmail && (
              <p className="text-xs text-muted-foreground">
                Invoice will be sent via email
              </p>
            )}
            {!hasEmail && hasPhone && (
              <p className="text-xs text-amber-600">
                No email provided — invoice will be sent via SMS
              </p>
            )}
            {!hasEmail && !hasPhone && (
              <p className="text-xs text-destructive">
                Please add an email or phone number to send the invoice
              </p>
            )}
          </CardContent>
        </Card>

        {/* Invoice Form */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Invoice Details
            </CardTitle>
            <CardDescription>Add labor, parts, and supplies for this job</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Labor Section */}
            <InvoiceLaborSection
              laborRate={laborRate}
              laborHours={laborHours}
              onRateChange={setLaborRate}
              onHoursChange={setLaborHours}
            />

            <Separator />

            {/* Parts Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-muted-foreground" />
                <span className="text-base font-medium">Parts</span>
              </div>
              <InvoiceLineItemsSection
                title=""
                items={parts}
                onAdd={addPart}
                onRemove={removePart}
                onUpdate={updatePart}
                addButtonText="Add Part"
                placeholder="Part description (e.g., Brake pads, Oil filter)"
                showQuantity={true}
              />
            </div>

            <Separator />

            {/* Supplies Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                <span className="text-base font-medium">Miscellaneous Supplies</span>
              </div>
              <InvoiceLineItemsSection
                title=""
                items={supplies}
                onAdd={addSupply}
                onRemove={removeSupply}
                onUpdate={updateSupply}
                addButtonText="Add Supply"
                placeholder="Supply description (e.g., Shop rags, Disposal fee)"
              />
            </div>

            <Separator />

            {/* Summary */}
            <InvoiceSummary
              laborTotal={laborTotal}
              partsTotal={partsTotal}
              suppliesTotal={suppliesTotal}
              taxRate={taxRate}
              onTaxRateChange={setTaxRate}
              shopState={shopInfo?.state}
            />

            <Separator />

            {/* Payment Type */}
            <div className="space-y-3">
              <Label>How will the customer pay?</Label>
              <InvoicePaymentTypeSelector value={paymentType} onChange={setPaymentType} />
            </div>

            <Separator />

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any additional notes for the customer..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4">
          <Button variant="outline" className="flex-1" onClick={() => navigate("/browse")}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleSendInvoice} disabled={isSending || total <= 0 || !canSendInvoice}>
            {isSending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : hasEmail ? (
              <Send className="h-4 w-4 mr-2" />
            ) : (
              <Phone className="h-4 w-4 mr-2" />
            )}
            {hasEmail ? "Send Invoice" : "Send via SMS"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default JobInvoice;
