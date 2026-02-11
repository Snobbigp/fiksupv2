import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  CreditCard,
  Building2,
  Banknote,
  FileText,
  RefreshCw,
  Download,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import PaymentStatusBadge from "@/components/payment/PaymentStatusBadge";
import PaymentMethodBadge from "@/components/payment/PaymentMethodBadge";

interface PaymentTransaction {
  id: string;
  invoice_id: string;
  payment_method: string;
  amount_cents: number;
  fee_cents: number;
  status: string;
  created_at: string;
  invoice?: {
    request_id: string;
    customer_email: string;
    request?: {
      vehicle_year: number;
      vehicle_make: string;
      vehicle_model: string;
    };
  };
}

interface PaymentStats {
  totalRevenue: number;
  pendingPayments: number;
  completedPayments: number;
  totalFees: number;
  byMethod: Record<string, { count: number; amount: number }>;
}

const PaymentDashboard = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [shopId, setShopId] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [stats, setStats] = useState<PaymentStats>({
    totalRevenue: 0,
    pendingPayments: 0,
    completedPayments: 0,
    totalFees: 0,
    byMethod: {},
  });
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (!loading && !user) {
      toast.error("Please sign in to access this page");
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchShopAndTransactions();
    }
  }, [user]);

  const fetchShopAndTransactions = async () => {
    if (!user) return;

    try {
      // Get shop
      const { data: shop, error: shopError } = await supabase
        .from("repair_shops")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (shopError || !shop) {
        toast.error("Shop not found. Please set up your shop profile first.");
        navigate("/shop-profile");
        return;
      }

      setShopId(shop.id);

      // Fetch transactions
      const { data: txData, error: txError } = await supabase
        .from("payment_transactions")
        .select(`
          id,
          invoice_id,
          payment_method,
          amount_cents,
          fee_cents,
          status,
          created_at
        `)
        .eq("shop_id", shop.id)
        .order("created_at", { ascending: false });

      if (txError) {
        console.error("Error fetching transactions:", txError);
        throw txError;
      }

      // Fetch invoice details for each transaction
      const transactionsWithDetails: PaymentTransaction[] = [];
      
      for (const tx of txData || []) {
        const { data: invoiceData } = await supabase
          .from("job_invoices")
          .select("request_id, customer_email")
          .eq("id", tx.invoice_id)
          .maybeSingle();

        let requestData = null;
        if (invoiceData?.request_id) {
          const { data: reqData } = await supabase
            .from("repair_requests")
            .select("vehicle_year, vehicle_make, vehicle_model")
            .eq("id", invoiceData.request_id)
            .maybeSingle();
          requestData = reqData;
        }

        transactionsWithDetails.push({
          ...tx,
          invoice: invoiceData ? {
            ...invoiceData,
            request: requestData || undefined,
          } : undefined,
        });
      }

      setTransactions(transactionsWithDetails);

      // Calculate stats
      const newStats: PaymentStats = {
        totalRevenue: 0,
        pendingPayments: 0,
        completedPayments: 0,
        totalFees: 0,
        byMethod: {},
      };

      transactionsWithDetails.forEach((tx) => {
        // Count by method
        if (!newStats.byMethod[tx.payment_method]) {
          newStats.byMethod[tx.payment_method] = { count: 0, amount: 0 };
        }
        newStats.byMethod[tx.payment_method].count++;

        if (tx.status === "succeeded") {
          newStats.totalRevenue += tx.amount_cents;
          newStats.completedPayments++;
          newStats.totalFees += tx.fee_cents;
          newStats.byMethod[tx.payment_method].amount += tx.amount_cents;
        } else if (tx.status === "pending" || tx.status === "processing") {
          newStats.pendingPayments++;
        }
      });

      setStats(newStats);
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to load payment data");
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (activeTab === "all") return true;
    if (activeTab === "pending") return tx.status === "pending" || tx.status === "processing";
    if (activeTab === "completed") return tx.status === "succeeded";
    return tx.payment_method === activeTab;
  });

  const handleExportCSV = () => {
    const headers = ["Date", "Vehicle", "Customer", "Method", "Amount", "Fee", "Status"];
    const rows = transactions.map((tx) => [
      formatDate(tx.created_at),
      tx.invoice?.request
        ? `${tx.invoice.request.vehicle_year} ${tx.invoice.request.vehicle_make} ${tx.invoice.request.vehicle_model}`
        : "N/A",
      tx.invoice?.customer_email || "N/A",
      tx.payment_method,
      formatCurrency(tx.amount_cents),
      formatCurrency(tx.fee_cents),
      tx.status,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payments-export-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded!");
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Payment Dashboard" />
      <div className="container mx-auto px-4 py-8">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/dashboard")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(stats.totalRevenue)}
              </div>
              <p className="text-xs text-muted-foreground">
                From {stats.completedPayments} payments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {stats.pendingPayments}
              </div>
              <p className="text-xs text-muted-foreground">Awaiting payment</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Platform Fees</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-muted-foreground">
                {formatCurrency(stats.totalFees)}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.totalRevenue > 0
                  ? `${((stats.totalFees / stats.totalRevenue) * 100).toFixed(2)}% of revenue`
                  : "No fees yet"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedPayments}</div>
              <p className="text-xs text-muted-foreground">Successful payments</p>
            </CardContent>
          </Card>
        </div>

        {/* Payment Method Breakdown */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
            <CardDescription>Revenue breakdown by payment method</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              {[
                { method: "card", icon: CreditCard, label: "Card" },
                { method: "ach", icon: Building2, label: "ACH" },
                { method: "cash", icon: Banknote, label: "Cash" },
              ].map(({ method, icon: Icon, label }) => {
                const data = stats.byMethod[method] || { count: 0, amount: 0 };
                return (
                  <div
                    key={method}
                    className="p-4 border rounded-lg flex items-center gap-3"
                  >
                    <div className="p-2 bg-muted rounded-lg">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{label}</p>
                      <p className="text-sm text-muted-foreground">
                        {data.count} payments • {formatCurrency(data.amount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Transactions</CardTitle>
              <CardDescription>All payment transactions</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={fetchShopAndTransactions}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportCSV}>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
                <TabsTrigger value="card">Card</TabsTrigger>
                <TabsTrigger value="ach">ACH</TabsTrigger>
                <TabsTrigger value="cash">Cash</TabsTrigger>
              </TabsList>

              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Fee</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No transactions found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <TableRow key={tx.id}>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(tx.created_at)}
                          </TableCell>
                          <TableCell>
                            {tx.invoice?.request
                              ? `${tx.invoice.request.vehicle_year} ${tx.invoice.request.vehicle_make} ${tx.invoice.request.vehicle_model}`
                              : "N/A"}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {tx.invoice?.customer_email || "N/A"}
                          </TableCell>
                          <TableCell>
                            <PaymentMethodBadge method={tx.payment_method} />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(tx.amount_cents)}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {formatCurrency(tx.fee_cents)}
                          </TableCell>
                          <TableCell>
                            <PaymentStatusBadge status={tx.status} />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PaymentDashboard;
