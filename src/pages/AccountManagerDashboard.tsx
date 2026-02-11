import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Search, Store, Users, DollarSign, Star, Edit, Eye, RefreshCw, Plus, Trash2 } from "lucide-react";
import { AddNewAccountModal } from "@/components/admin/AddNewAccountModal";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface Shop {
  id: string;
  shop_name: string;
  owner_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  subscription_status: string | null;
  subscription_tier: string | null;
  subscription_end: string | null;
  created_at: string;
  account_number: string | null;
  assigned_account_manager_id: string | null;
}

// Generate a unique 6-digit account number
const generateAccountNumber = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

interface ShopAnalytics {
  shop_id: string;
  total_jobs: number;
  completed_jobs: number;
  total_revenue: number;
  avg_rating: number;
}

const AccountManagerDashboard = () => {
  const { user, roles, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [shops, setShops] = useState<Shop[]>([]);
  const [analytics, setAnalytics] = useState<Map<string, ShopAnalytics>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [addAccountModalOpen, setAddAccountModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [shopToDelete, setShopToDelete] = useState<Shop | null>(null);
  const [managerName, setManagerName] = useState<string>("");

  // Edit form state
  const [editForm, setEditForm] = useState({
    shop_name: "",
    owner_name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    subscription_status: "",
    subscription_tier: "",
    account_number: "",
  });

  // Fetch account manager's name
  useEffect(() => {
    const fetchManagerName = async () => {
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();
      if (data?.full_name) {
        setManagerName(data.full_name);
      }
    };
    fetchManagerName();
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      if (!user || !roles.includes("account_manager")) {
        navigate("/account-manager-login");
        return;
      }
      fetchShops();
    }
  }, [user, roles, authLoading, navigate]);

  const fetchShops = async () => {
    setLoading(true);
    try {
      const { data: shopsData, error: shopsError } = await supabase
        .from("repair_shops")
        .select("*")
        .order("created_at", { ascending: false });

      if (shopsError) throw shopsError;
      setShops(shopsData || []);

      // Fetch analytics for each shop
      const analyticsMap = new Map<string, ShopAnalytics>();
      
      for (const shop of shopsData || []) {
        // Get job counts
        const { data: requests } = await supabase
          .from("repair_requests")
          .select("id, status")
          .eq("accepted_by_shop_id", shop.id);

        // Get revenue
        const { data: invoices } = await supabase
          .from("job_invoices")
          .select("total_amount, payment_status")
          .eq("shop_id", shop.id)
          .eq("payment_status", "paid");

        // Get ratings
        const { data: ratings } = await supabase
          .from("shop_ratings")
          .select("work_quality, friendliness, honesty, timeliness, cost_value")
          .eq("shop_id", shop.id);

        const totalJobs = requests?.length || 0;
        const completedJobs = requests?.filter(r => r.status === "work completed" || r.status === "closed").length || 0;
        const totalRevenue = invoices?.reduce((sum, inv) => sum + (inv.total_amount || 0), 0) || 0;
        
        let avgRating = 0;
        if (ratings && ratings.length > 0) {
          const allRatings = ratings.flatMap(r => [r.work_quality, r.friendliness, r.honesty, r.timeliness, r.cost_value]);
          avgRating = allRatings.reduce((a, b) => a + b, 0) / allRatings.length;
        }

        analyticsMap.set(shop.id, {
          shop_id: shop.id,
          total_jobs: totalJobs,
          completed_jobs: completedJobs,
          total_revenue: totalRevenue,
          avg_rating: avgRating,
        });
      }

      setAnalytics(analyticsMap);
    } catch (error: any) {
      toast({
        title: "Error loading shops",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditShop = (shop: Shop) => {
    setSelectedShop(shop);
    setEditForm({
      shop_name: shop.shop_name || "",
      owner_name: shop.owner_name || "",
      email: shop.email || "",
      phone: shop.phone || "",
      address: shop.address || "",
      city: shop.city || "",
      state: shop.state || "",
      zip_code: shop.zip_code || "",
      subscription_status: shop.subscription_status || "inactive",
      subscription_tier: shop.subscription_tier || "",
      account_number: shop.account_number || "",
    });
    setEditDialogOpen(true);
  };

  const handleViewDetails = (shop: Shop) => {
    setSelectedShop(shop);
    setDetailDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedShop || !user) return;

    try {
      const updateData: Record<string, any> = {
        shop_name: editForm.shop_name.trim() || selectedShop.shop_name,
        owner_name: editForm.owner_name.trim() || null,
        email: editForm.email.trim() || null,
        phone: editForm.phone.trim() || null,
        address: editForm.address.trim() || null,
        city: editForm.city.trim() || null,
        state: editForm.state.trim() || null,
        zip_code: editForm.zip_code.trim() || null,
        subscription_status: editForm.subscription_status,
        subscription_tier: editForm.subscription_tier || null,
      };

      // If setting to active/pro and no account number exists, generate one and assign to current AM
      if (
        editForm.subscription_status === "active" &&
        editForm.subscription_tier === "pro" &&
        !selectedShop.account_number &&
        editForm.account_number
      ) {
        updateData.account_number = editForm.account_number;
        updateData.assigned_account_manager_id = user.id;
      }

      const { error } = await supabase
        .from("repair_shops")
        .update(updateData)
        .eq("id", selectedShop.id);

      if (error) throw error;

      toast({
        title: "Shop updated",
        description: "Account information has been saved.",
      });

      setEditDialogOpen(false);
      fetchShops();
    } catch (error: any) {
      toast({
        title: "Error updating shop",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleGenerateAccountNumber = async () => {
    let newAccountNumber = generateAccountNumber();
    
    // Check if account number already exists
    const { data: existing } = await supabase
      .from("repair_shops")
      .select("id")
      .eq("account_number", newAccountNumber)
      .maybeSingle();
    
    // If exists, generate a new one (simple retry)
    if (existing) {
      newAccountNumber = generateAccountNumber();
    }
    
    setEditForm(prev => ({ ...prev, account_number: newAccountNumber }));
  };

  const handleDeleteShop = (shop: Shop) => {
    setShopToDelete(shop);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteShop = async () => {
    if (!shopToDelete) return;

    try {
      const { error } = await supabase
        .from("repair_shops")
        .delete()
        .eq("id", shopToDelete.id);

      if (error) throw error;

      toast({
        title: "Account deleted",
        description: `${shopToDelete.shop_name} has been removed.`,
      });

      setDeleteDialogOpen(false);
      setShopToDelete(null);
      fetchShops();
    } catch (error: any) {
      toast({
        title: "Error deleting account",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const filteredShops = shops.filter(shop => {
    const query = searchQuery.toLowerCase();
    return (
      shop.shop_name.toLowerCase().includes(query) ||
      shop.owner_name?.toLowerCase().includes(query) ||
      shop.email?.toLowerCase().includes(query) ||
      shop.city?.toLowerCase().includes(query)
    );
  });

  const totalActiveShops = shops.filter(s => s.subscription_status === "active").length;
  const totalRevenue = Array.from(analytics.values()).reduce((sum, a) => sum + a.total_revenue, 0);
  const totalJobs = Array.from(analytics.values()).reduce((sum, a) => sum + a.total_jobs, 0);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Account Manager Dashboard" />

      <main className="container mx-auto py-6 px-4 space-y-6">
        {/* Welcome Message */}
        {managerName && (
          <div className="text-lg text-muted-foreground">
            Welcome back, <span className="font-semibold text-foreground">{managerName}</span>
          </div>
        )}
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shops</CardTitle>
              <Store className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{shops.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalActiveShops}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalJobs}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Platform Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(totalRevenue / 100).toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <CardTitle>Repair Shops</CardTitle>
                <CardDescription>Manage all registered professional shops</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search shops..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Button onClick={() => setAddAccountModalOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Account
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">All Shops</TabsTrigger>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="inactive">Inactive</TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                <ShopTable
                  shops={filteredShops}
                  analytics={analytics}
                  onEdit={handleEditShop}
                  onView={handleViewDetails}
                  onDelete={handleDeleteShop}
                />
              </TabsContent>

              <TabsContent value="active">
                <ShopTable
                  shops={filteredShops.filter(s => s.subscription_status === "active")}
                  analytics={analytics}
                  onEdit={handleEditShop}
                  onView={handleViewDetails}
                  onDelete={handleDeleteShop}
                />
              </TabsContent>

              <TabsContent value="inactive">
                <ShopTable
                  shops={filteredShops.filter(s => s.subscription_status !== "active")}
                  analytics={analytics}
                  onEdit={handleEditShop}
                  onView={handleViewDetails}
                  onDelete={handleDeleteShop}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Account</DialogTitle>
            <DialogDescription>
              Update account information for {selectedShop?.shop_name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="font-medium text-sm text-muted-foreground">Account Information</h3>
              
              <div className="space-y-2">
                <Label>Shop Name</Label>
                <Input
                  value={editForm.shop_name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, shop_name: e.target.value }))}
                  placeholder="Shop name"
                />
              </div>

              <div className="space-y-2">
                <Label>Owner Name</Label>
                <Input
                  value={editForm.owner_name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, owner_name: e.target.value }))}
                  placeholder="Owner name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="shop@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-sm text-muted-foreground">Address</h3>
              
              <div className="space-y-2">
                <Label>Street Address</Label>
                <Input
                  value={editForm.address}
                  onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="123 Main St"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input
                    value={editForm.city}
                    onChange={(e) => setEditForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="City"
                  />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input
                    value={editForm.state}
                    onChange={(e) => setEditForm(prev => ({ ...prev, state: e.target.value }))}
                    placeholder="CA"
                  />
                </div>
                <div className="space-y-2">
                  <Label>ZIP Code</Label>
                  <Input
                    value={editForm.zip_code}
                    onChange={(e) => setEditForm(prev => ({ ...prev, zip_code: e.target.value }))}
                    placeholder="90001"
                  />
                </div>
              </div>
            </div>

            {/* Subscription Settings */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-sm text-muted-foreground">Subscription</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={editForm.subscription_status}
                    onValueChange={(value) => setEditForm(prev => ({ ...prev, subscription_status: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                      <SelectItem value="past_due">Past Due</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Tier</Label>
                  <Select
                    value={editForm.subscription_tier}
                    onValueChange={(value) => setEditForm(prev => ({ ...prev, subscription_tier: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select tier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="basic">Basic</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Show account number section for Pro subscribers */}
              {editForm.subscription_status === "active" && editForm.subscription_tier === "pro" && (
                <div className="space-y-2">
                  <Label>Account Number</Label>
                  {selectedShop?.account_number ? (
                    <div className="flex items-center gap-2">
                      <Input 
                        value={selectedShop.account_number} 
                        disabled 
                        className="font-mono"
                      />
                      <Badge variant="secondary">Assigned</Badge>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Input 
                        value={editForm.account_number} 
                        placeholder="Click generate"
                        disabled
                        className="font-mono"
                      />
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={handleGenerateAccountNumber}
                      >
                        Generate
                      </Button>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {selectedShop?.account_number 
                      ? "Account number is already assigned and cannot be changed."
                      : "Generate a unique 6-digit account number for this Pro subscriber."}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedShop?.shop_name}</DialogTitle>
            <DialogDescription>Complete shop details and analytics</DialogDescription>
          </DialogHeader>

          {selectedShop && (
            <div className="space-y-6 py-4">
              {/* Account Number Banner for Pro Subscribers */}
              {selectedShop.account_number && (
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <Label className="text-muted-foreground text-xs">Account Number</Label>
                    <p className="font-mono text-2xl font-bold text-primary">{selectedShop.account_number}</p>
                  </div>
                  <Badge>Pro Subscriber</Badge>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Owner</Label>
                  <p className="font-medium">{selectedShop.owner_name || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="font-medium">{selectedShop.email || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Phone</Label>
                  <p className="font-medium">{selectedShop.phone || "Not set"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Location</Label>
                  <p className="font-medium">
                    {selectedShop.city && selectedShop.state
                      ? `${selectedShop.city}, ${selectedShop.state}`
                      : "Not set"}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Subscription Status</Label>
                  <Badge variant={selectedShop.subscription_status === "active" ? "default" : "secondary"}>
                    {selectedShop.subscription_status || "Inactive"}
                  </Badge>
                </div>
                <div>
                  <Label className="text-muted-foreground">Member Since</Label>
                  <p className="font-medium">
                    {new Date(selectedShop.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Analytics</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">
                      {analytics.get(selectedShop.id)?.total_jobs || 0}
                    </p>
                    <p className="text-sm text-muted-foreground">Total Jobs</p>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">
                      {analytics.get(selectedShop.id)?.completed_jobs || 0}
                    </p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">
                      ${((analytics.get(selectedShop.id)?.total_revenue || 0) / 100).toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground">Revenue</p>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">
                      {(analytics.get(selectedShop.id)?.avg_rating || 0).toFixed(1)}
                    </p>
                    <p className="text-sm text-muted-foreground">Avg Rating</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add New Account Modal */}
      {user && (
        <AddNewAccountModal
          open={addAccountModalOpen}
          onOpenChange={setAddAccountModalOpen}
          onSuccess={fetchShops}
          accountManagerId={user.id}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{shopToDelete?.shop_name}</strong>? 
              This action cannot be undone and will permanently remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShopToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteShop}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

// Shop Table Component
interface ShopTableProps {
  shops: Shop[];
  analytics: Map<string, ShopAnalytics>;
  onEdit: (shop: Shop) => void;
  onView: (shop: Shop) => void;
  onDelete: (shop: Shop) => void;
}

const ShopTable = ({ shops, analytics, onEdit, onView, onDelete }: ShopTableProps) => {
  if (shops.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No shops found
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Account #</TableHead>
            <TableHead>Shop Name</TableHead>
            <TableHead>Owner</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Jobs</TableHead>
            <TableHead>Rating</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shops.map((shop) => {
            const shopAnalytics = analytics.get(shop.id);
            return (
              <TableRow key={shop.id}>
                <TableCell className="font-mono text-sm">
                  {shop.account_number || <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="font-medium">{shop.shop_name}</TableCell>
                <TableCell>{shop.owner_name || "—"}</TableCell>
                <TableCell>
                  {shop.city && shop.state ? `${shop.city}, ${shop.state}` : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={shop.subscription_status === "active" ? "default" : "secondary"}>
                    {shop.subscription_status || "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell>{shopAnalytics?.total_jobs || 0}</TableCell>
                <TableCell>
                  {shopAnalytics?.avg_rating ? shopAnalytics.avg_rating.toFixed(1) : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => onView(shop)} title="View details">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => onEdit(shop)} title="Edit account">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => onDelete(shop)} 
                      title="Delete account"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

export default AccountManagerDashboard;
