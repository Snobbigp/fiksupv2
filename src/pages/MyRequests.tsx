import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Car, MapPin, Clock, Phone, Mail, MessageSquare, RefreshCw, Star, Receipt, CreditCard, Banknote, Trash2, Pencil } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import RatingForm from "@/components/RatingForm";
import Header from "@/components/Header";

type Invoice = {
  id: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  status: string;
  stripe_payment_link: string | null;
  notes: string | null;
  line_items: any[];
};

type RepairRequest = {
  id: string;
  service_type: string;
  description: string;
  vehicle_year: number;
  vehicle_make: string;
  vehicle_model: string | null;
  urgency: string;
  city: string;
  state: string;
  zip_code: string;
  status: string | null;
  preferred_contact_method: string | null;
  contact_phone: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  created_at: string;
  accepted_by_shop_id: string | null;
  shop_name?: string;
  has_rating?: boolean;
  invoice?: Invoice | null;
};

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  "not reviewed": { label: "Not Reviewed", variant: "secondary" },
  "pending": { label: "Not Reviewed", variant: "secondary" },
  "reviewed": { label: "Reviewed", variant: "outline" },
  "accepted": { label: "Accepted", variant: "default" },
  "invoiced": { label: "Invoice Sent", variant: "default" },
  "payment_pending": { label: "Payment Pending", variant: "outline" },
  "payment_received": { label: "Paid", variant: "default" },
  "work completed": { label: "Work Completed", variant: "default" },
};

const MyRequests = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [resubmittingId, setResubmittingId] = useState<string | null>(null);
  const [ratingDialogOpen, setRatingDialogOpen] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleResubmit = async (request: RepairRequest) => {
    if (!user) {
      toast.error("Please log in to resubmit requests.");
      navigate("/auth");
      return;
    }
    
    setResubmittingId(request.id);
    try {
      // Force refresh the session to get a fresh token
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      
      // Check if refresh failed or no valid session
      if (refreshError || !refreshData?.session?.access_token) {
        console.error("Session refresh failed:", refreshError);
        toast.error("Your session has expired. Please log in again.");
        // Clear any stale auth state
        await supabase.auth.signOut({ scope: 'local' });
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase.functions.invoke("notify-shops", {
        body: {
          requestId: request.id,
          serviceType: request.service_type,
          vehicleInfo: `${request.vehicle_year} ${request.vehicle_make} ${request.vehicle_model || ""}`.trim(),
          city: request.city,
          state: request.state,
          urgency: request.urgency,
        },
      });

      if (error) {
        const errorMessage = error.message || "";
        console.error("Edge function error:", error);
        
        // Handle auth errors - redirect to login
        if (errorMessage.includes("Invalid authentication") || 
            errorMessage.includes("Unauthorized") ||
            errorMessage.includes("401") ||
            errorMessage.includes("JWT") ||
            errorMessage.includes("Auth session")) {
          toast.error("Your session has expired. Please log in again.");
          await supabase.auth.signOut({ scope: 'local' });
          navigate("/auth");
          return;
        }
        throw new Error(errorMessage || "Failed to notify shops");
      }

      // Check if we got a success response
      if (data && (data.successCount > 0 || data.message)) {
        toast.success("Request resubmitted! Shops in your area have been notified.");
      } else {
        toast.success("Request resubmitted successfully.");
      }
    } catch (error: any) {
      console.error("Error resubmitting request:", error);
      
      // Check for network/fetch errors
      if (error.message?.includes("Failed to fetch") || error.message?.includes("NetworkError")) {
        toast.error("Network error. Please check your connection and try again.");
      } else {
        toast.error(error.message || "Failed to resubmit request. Please try again.");
      }
    } finally {
      setResubmittingId(null);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    setDeletingId(requestId);
    try {
      const { error } = await supabase
        .from("repair_requests")
        .delete()
        .eq("id", requestId);

      if (error) {
        console.error("Error deleting request:", error);
        toast.error("Failed to delete request. Please try again.");
        return;
      }

      toast.success("Request deleted successfully.");
      setRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (error) {
      console.error("Error deleting request:", error);
      toast.error("Failed to delete request. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  const fetchRequests = async () => {
    if (!user) return;

    // Fetch requests with shop info
    const { data: requestsData, error: requestsError } = await supabase
      .from("repair_requests")
      .select(`
        *,
        repair_shops:accepted_by_shop_id (
          shop_name
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (requestsError) {
      console.error("Error fetching requests:", requestsError);
      setLoadingRequests(false);
      return;
    }

    // Fetch invoices for user's requests
    const requestIds = (requestsData || []).map(r => r.id);
    let invoicesMap = new Map<string, Invoice>();
    
    if (requestIds.length > 0) {
      const { data: invoicesData } = await supabase
        .from("job_invoices")
        .select("id, request_id, total_amount, payment_method, payment_status, status, stripe_payment_link, notes, line_items")
        .in("request_id", requestIds);

      if (invoicesData) {
        invoicesData.forEach(inv => invoicesMap.set(inv.request_id, inv as Invoice));
      }
    }

    // Check which requests already have ratings
    const acceptedRequestIds = (requestsData || [])
      .filter(r => r.accepted_by_shop_id)
      .map(r => r.id);

    let ratingsMap = new Map<string, boolean>();
    if (acceptedRequestIds.length > 0) {
      const { data: ratingsData } = await supabase
        .from("shop_ratings")
        .select("request_id")
        .in("request_id", acceptedRequestIds)
        .eq("user_id", user.id);

      if (ratingsData) {
        ratingsData.forEach(r => ratingsMap.set(r.request_id!, true));
      }
    }

    // Combine data
    const enrichedRequests: RepairRequest[] = (requestsData || []).map(r => ({
      ...r,
      shop_name: r.repair_shops?.shop_name || undefined,
      has_rating: ratingsMap.has(r.id),
      invoice: invoicesMap.get(r.id) || null,
    }));

    setRequests(enrichedRequests);
    setLoadingRequests(false);
  };

  useEffect(() => {
    if (user) {
      fetchRequests();
    }
  }, [user]);

  const formatServiceType = (type: string) => {
    return type.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const getContactIcon = (method: string | null) => {
    switch (method) {
      case "phone": return <Phone className="h-4 w-4" />;
      case "text": return <MessageSquare className="h-4 w-4" />;
      default: return <Mail className="h-4 w-4" />;
    }
  };

  if (loading || loadingRequests) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="My Requests" />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8" />
              <span className="text-muted-foreground">Track the status of your repair requests</span>
            </div>
          </div>
          <Button onClick={() => navigate("/submit")}>
            Submit New Request
          </Button>
        </div>

        {requests.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Requests Yet</h3>
              <p className="text-muted-foreground mb-4">
                You haven't submitted any repair requests yet.
              </p>
              <Button onClick={() => navigate("/submit")}>
                Submit Your First Request
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {requests.map((request) => {
              const status = statusConfig[request.status || "pending"] || statusConfig["pending"];
              return (
                <Card key={request.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {formatServiceType(request.service_type)}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1">
                          <Car className="h-4 w-4" />
                          {request.vehicle_year} {request.vehicle_make} {request.vehicle_model || ""}
                        </CardDescription>
                      </div>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {request.description}
                    </p>
                    
                    {/* Invoice Section */}
                    {request.invoice && (
                      <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Receipt className="h-4 w-4 text-primary" />
                            <span className="font-medium">Invoice</span>
                          </div>
                          <span className="text-lg font-bold">
                            ${(request.invoice.total_amount / 100).toFixed(2)}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            {request.invoice.payment_method === "card" ? (
                              <CreditCard className="h-4 w-4" />
                            ) : (
                              <Banknote className="h-4 w-4" />
                            )}
                            <span className="capitalize">{request.invoice.payment_method}</span>
                          </div>
                          <Badge variant={request.invoice.payment_status === "paid" ? "default" : "secondary"}>
                            {request.invoice.payment_status === "paid" ? "Paid" : "Payment Pending"}
                          </Badge>
                        </div>

                        {request.invoice.notes && (
                          <p className="text-sm text-muted-foreground italic">
                            "{request.invoice.notes}"
                          </p>
                        )}
                        
                        {request.invoice.payment_method === "card" && 
                         request.invoice.stripe_payment_link && 
                         request.invoice.payment_status !== "paid" && (
                          <Button 
                            className="w-full" 
                            onClick={() => window.open(request.invoice!.stripe_payment_link!, "_blank")}
                          >
                            <CreditCard className="h-4 w-4 mr-2" />
                            Pay Now - ${(request.invoice.total_amount / 100).toFixed(2)}
                          </Button>
                        )}
                        
                        {request.invoice.payment_method === "cash" && request.invoice.payment_status !== "paid" && (
                          <div className="text-sm bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 p-3 rounded-md">
                            💵 Please pay ${(request.invoice.total_amount / 100).toFixed(2)} in cash when you pick up your vehicle.
                          </div>
                        )}
                        
                      </div>
                    )}
                    
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        {request.city}, {request.state} {request.zip_code}
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {new Date(request.created_at).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        {getContactIcon(request.preferred_contact_method)}
                        {request.preferred_contact_method === "email" 
                          ? "Email" 
                          : request.preferred_contact_method === "phone" 
                            ? `Phone: ${request.contact_phone}` 
                            : request.preferred_contact_method === "text"
                              ? `Text: ${request.contact_phone}`
                              : "Email"}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {request.urgency} Priority
                        </Badge>
                        {request.preferred_date && (
                          <Badge variant="outline">
                            Preferred: {new Date(request.preferred_date).toLocaleDateString()}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {/* Edit button - only for requests not yet accepted */}
                        {!request.accepted_by_shop_id && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/submit?edit=${request.id}`)}
                          >
                            <Pencil className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                        )}
                        {/* Delete button - only for requests not yet accepted */}
                        {!request.accepted_by_shop_id && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
                                disabled={deletingId === request.id}
                              >
                                {deletingId === request.id ? (
                                  <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4 mr-1" />
                                )}
                                Delete
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Request?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete your repair request for the {request.vehicle_year} {request.vehicle_make} {request.vehicle_model || ""}. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteRequest(request.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete Request
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                        {(request.status === "not reviewed" || request.status === "pending" || !request.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResubmit(request)}
                            disabled={resubmittingId === request.id}
                            className="bg-orange-500 hover:bg-orange-600 text-white border-orange-500 hover:border-orange-600"
                          >
                            {resubmittingId === request.id ? (
                              <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4 mr-1" />
                            )}
                            Resubmit
                          </Button>
                        )}
                        {/* Rate Shop Button - shown for completed work that hasn't been rated */}
                        {request.status === "work completed" && request.accepted_by_shop_id && !request.has_rating && user && (
                          <Dialog 
                            open={ratingDialogOpen === request.id} 
                            onOpenChange={(open) => setRatingDialogOpen(open ? request.id : null)}
                          >
                            <DialogTrigger asChild>
                              <Button size="sm" variant="default">
                                <Star className="h-4 w-4 mr-1" />
                                Rate Shop
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                              <RatingForm
                                requestId={request.id}
                                shopId={request.accepted_by_shop_id}
                                shopName={request.shop_name || "the shop"}
                                userId={user.id}
                                onSuccess={() => {
                                  setRatingDialogOpen(null);
                                  fetchRequests();
                                }}
                                onCancel={() => setRatingDialogOpen(null)}
                              />
                            </DialogContent>
                          </Dialog>
                        )}
                        {/* Already rated indicator */}
                        {request.status === "work completed" && request.has_rating && (
                          <Badge variant="secondary" className="gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            Rated
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRequests;