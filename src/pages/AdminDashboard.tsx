import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Store, 
  Eye, 
  CreditCard, 
  BarChart3,
  LogOut,
  TrendingUp,
  DollarSign,
  ChevronRight,
  UserPlus
} from "lucide-react";
import ProSubscribersModal from "@/components/admin/ProSubscribersModal";
import RetailUsersModal from "@/components/admin/RetailUsersModal";
import AccountManagersModal from "@/components/admin/AccountManagersModal";
import ActiveJobsModal from "@/components/admin/ActiveJobsModal";
import SiteVisitsModal from "@/components/admin/SiteVisitsModal";
import { AddAccountManagerModal } from "@/components/admin/AddAccountManagerModal";

interface DashboardStats {
  proSubscribers: number;
  retailUsers: number;
  totalTransactions: number;
  totalRevenue: number;
  accountManagers: number;
  activeJobs: number;
  siteVisits: number;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    proSubscribers: 0,
    retailUsers: 0,
    totalTransactions: 0,
    totalRevenue: 0,
    accountManagers: 0,
    activeJobs: 0,
    siteVisits: 0,
  });

  // Modal states
  const [proSubscribersOpen, setProSubscribersOpen] = useState(false);
  const [retailUsersOpen, setRetailUsersOpen] = useState(false);
  const [accountManagersOpen, setAccountManagersOpen] = useState(false);
  const [activeJobsOpen, setActiveJobsOpen] = useState(false);
  const [siteVisitsOpen, setSiteVisitsOpen] = useState(false);
  const [addAccountManagerOpen, setAddAccountManagerOpen] = useState(false);

  useEffect(() => {
    checkAdminAccess();
  }, [user]);

  const checkAdminAccess = async () => {
    if (!user) {
      navigate("/admin-login");
      return;
    }

    try {
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .single();

      if (roleError || !roleData) {
        toast({
          title: "Access Denied",
          description: "You don't have admin privileges.",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      setIsAdmin(true);
      await fetchStats();
    } catch (error) {
      console.error("Error checking admin access:", error);
      navigate("/");
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch pro subscribers (active subscriptions)
      const { count: proCount } = await supabase
        .from("repair_shops")
        .select("*", { count: "exact", head: true })
        .eq("subscription_status", "active");

      // Fetch retail users (customers)
      const { data: customerRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "customer");

      // Fetch account managers count
      const { data: managerRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "account_manager");

      // Fetch total transactions
      const { data: transactions, count: txCount } = await supabase
        .from("payment_transactions")
        .select("amount_cents", { count: "exact" });

      // Calculate total revenue
      const totalRevenue = transactions?.reduce((sum, tx) => sum + (tx.amount_cents || 0), 0) || 0;

      // Fetch active jobs
      const { count: activeJobsCount } = await supabase
        .from("repair_requests")
        .select("*", { count: "exact", head: true })
        .not("status", "eq", "work completed")
        .not("status", "eq", "cancelled");

      // Fetch site visits count
      const { count: siteVisitsCount } = await supabase
        .from("page_views")
        .select("*", { count: "exact", head: true });

      setStats({
        proSubscribers: proCount || 0,
        retailUsers: customerRoles?.length || 0,
        totalTransactions: txCount || 0,
        totalRevenue: totalRevenue / 100,
        accountManagers: managerRoles?.length || 0,
        activeJobs: activeJobsCount || 0,
        siteVisits: siteVisitsCount || 0,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard statistics.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/admin-login");
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Checking access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Admin Dashboard" />
      
      <main className="container mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Site Overview</h1>
            <p className="text-muted-foreground">
              Fiksup<span className="text-[0.6em] align-super">™</span> Business Intelligence
            </p>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-2">
                  <div className="h-4 bg-muted rounded w-24"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-muted rounded w-16"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Pro Subscribers - Clickable */}
            <Card 
              className="border-l-4 border-l-primary cursor-pointer hover:shadow-md transition-shadow group"
              onClick={() => setProSubscribersOpen(true)}
            >
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Store className="h-4 w-4" />
                    Current Pro Subscribers
                  </span>
                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className="text-4xl font-bold text-primary">
                  {stats.proSubscribers}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Click to view details</p>
              </CardContent>
            </Card>

            {/* Retail Users - Clickable */}
            <Card 
              className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow group"
              onClick={() => setRetailUsersOpen(true)}
            >
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Current Retail Users
                  </span>
                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className="text-4xl font-bold text-blue-500">
                  {stats.retailUsers}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Click to view details</p>
              </CardContent>
            </Card>

            {/* Site Visits - Clickable */}
            <Card 
              className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow group"
              onClick={() => setSiteVisitsOpen(true)}
            >
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Eye className="h-4 w-4" />
                    Site Visits
                  </span>
                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className="text-4xl font-bold text-green-500">
                  {stats.siteVisits.toLocaleString()}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Click to view details</p>
              </CardContent>
            </Card>

            {/* Transactions Tracked */}
            <Card className="border-l-4 border-l-orange-500">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Transactions Tracked
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className="text-4xl font-bold text-orange-500">
                  {stats.totalTransactions}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Total payment transactions</p>
              </CardContent>
            </Card>

            {/* Total Revenue */}
            <Card className="border-l-4 border-l-emerald-500">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Total Revenue Processed
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className="text-4xl font-bold text-emerald-500">
                  ${stats.totalRevenue.toLocaleString()}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Through the platform</p>
              </CardContent>
            </Card>

            {/* Account Manager Performance - Clickable */}
            <Card 
              className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow group"
              onClick={() => setAccountManagersOpen(true)}
            >
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Account Manager Performance
                  </span>
                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className="text-4xl font-bold text-purple-500">
                  {stats.accountManagers}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Click to view details</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card 
            className="cursor-pointer hover:shadow-md transition-shadow group"
            onClick={() => setActiveJobsOpen(true)}
          >
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Active Jobs
                </span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </CardTitle>
              <CardDescription>Current repair requests in progress</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.activeJobs}</p>
              <p className="text-sm text-muted-foreground mt-1">Click to view details</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-5 w-5 text-primary" />
                Quick Actions
              </CardTitle>
              <CardDescription>Admin shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button 
                variant="default" 
                size="sm" 
                onClick={() => setAddAccountManagerOpen(true)}
                className="gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Add Account Manager
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate("/account-manager")}>
                View as Account Manager
              </Button>
              <Button variant="outline" size="sm" onClick={fetchStats}>
                Refresh Stats
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Modals */}
      <ProSubscribersModal open={proSubscribersOpen} onOpenChange={setProSubscribersOpen} />
      <RetailUsersModal open={retailUsersOpen} onOpenChange={setRetailUsersOpen} />
      <AccountManagersModal open={accountManagersOpen} onOpenChange={setAccountManagersOpen} />
      <ActiveJobsModal open={activeJobsOpen} onOpenChange={setActiveJobsOpen} />
      <SiteVisitsModal open={siteVisitsOpen} onOpenChange={setSiteVisitsOpen} />
      <AddAccountManagerModal 
        open={addAccountManagerOpen} 
        onOpenChange={setAddAccountManagerOpen}
        onSuccess={fetchStats}
      />
    </div>
  );
};

export default AdminDashboard;
