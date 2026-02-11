import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { MapPin, Calendar, Car, Mail, Phone, Filter, Lock, MessageSquare, CheckCircle, XCircle, Loader2, FileText, Star, Send, ArrowUpDown, Eye } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import CustomerRatingForm from "@/components/CustomerRatingForm";

interface RepairRequest {
  id: string;
  user_id: string;
  vehicle_year: number;
  vehicle_make: string;
  vehicle_model: string;
  service_type: string;
  description: string;
  urgency: string;
  preferred_date: string | null;
  city: string;
  state: string;
  zip_code: string;
  status: string;
  created_at: string;
  preferred_contact_method: string | null;
  contact_phone: string | null;
  accepted_by_shop_id: string | null;
  profiles?: {
    email: string;
    full_name: string;
    phone: string;
  };
}

const BrowseRequests = () => {
  const navigate = useNavigate();
  const { user, roles, subscription, loading } = useAuth();
  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [locationFilter, setLocationFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("open");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [acceptedSortOrder, setAcceptedSortOrder] = useState<"newest" | "oldest">("newest");
  const [revealedContacts, setRevealedContacts] = useState<Set<string>>(new Set());
  const [currentShopId, setCurrentShopId] = useState<string | null>(null);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const [ratingDialogOpen, setRatingDialogOpen] = useState<string | null>(null);
  const [customerRatings, setCustomerRatings] = useState<Set<string>>(new Set());
  const [invoices, setInvoices] = useState<Record<string, any>>({});
  const [resendingInvoice, setResendingInvoice] = useState<string | null>(null);

  const isRepairShop = roles.includes("repair_shop");
  const hasActiveSubscription = subscription?.subscribed;

  useEffect(() => {
    if (!loading && !user) {
      toast.error("Please sign in to browse requests");
      navigate("/auth");
      return;
    }

    if (!loading && user && !isRepairShop) {
      toast.error("Only repair shops can browse requests");
      navigate("/");
      return;
    }

    if (!loading && isRepairShop && !hasActiveSubscription) {
      toast.error("Please subscribe to browse requests");
      navigate("/pricing");
      return;
    }
  }, [user, loading, isRepairShop, hasActiveSubscription, navigate]);

  useEffect(() => {
    if (hasActiveSubscription && user) {
      fetchCurrentShop();
      fetchRequests();
      fetchCustomerRatings();
      fetchInvoices();
    }
  }, [hasActiveSubscription, user]);

  const fetchCurrentShop = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("repair_shops")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data) {
      setCurrentShopId(data.id);
    }
  };

  const fetchCustomerRatings = async () => {
    if (!user) return;
    const { data: shop } = await supabase
      .from("repair_shops")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    
    if (!shop) return;
    
    const { data: ratings } = await supabase
      .from("customer_ratings" as any)
      .select("request_id")
      .eq("shop_id", shop.id);
    
    if (ratings) {
      setCustomerRatings(new Set(ratings.map((r: any) => r.request_id)));
    }
  };

  const fetchInvoices = async () => {
    if (!user) return;
    const { data: shop } = await supabase
      .from("repair_shops")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    
    if (!shop) return;
    
    const { data: invoicesData } = await supabase
      .from("job_invoices")
      .select("id, request_id, total_amount, payment_status, status")
      .eq("shop_id", shop.id);
    
    if (invoicesData) {
      const invoiceMap: Record<string, any> = {};
      invoicesData.forEach((inv: any) => {
        invoiceMap[inv.request_id] = inv;
      });
      setInvoices(invoiceMap);
    }
  };

  const fetchRequests = async () => {
    try {
      // Use the secure view which masks contact info for non-accepting shops
      const { data, error } = await supabase
        .from("repair_requests_secure" as any)
        .select("*")
        .in("status", ["not reviewed", "reviewed", "under review", "accepted", "invoiced", "work completed", "payment processed", "vehicle picked up"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Fetch profile contact info for each request using the security definer function
      const requestsWithProfiles = await Promise.all(
        (data || []).map(async (req: any) => {
          const { data: contactInfo } = await supabase
            .rpc("get_request_contact_info", { request_id: req.id });
          
          const profile = contactInfo && contactInfo.length > 0 ? contactInfo[0] : null;
          return { ...req, profiles: profile };
        })
      );
      
      setRequests(requestsWithProfiles as RepairRequest[]);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Failed to load requests");
    } finally {
      setIsLoading(false);
    }
  };

  // Filter requests: show unaccepted jobs OR jobs accepted by this shop
  const filteredRequests = requests.filter((req) => {
    // Only show if not accepted by another shop
    const isAvailable = !req.accepted_by_shop_id || req.accepted_by_shop_id === currentShopId;
    if (!isAvailable) return false;

    const matchesLocation = !locationFilter || 
      req.city.toLowerCase().includes(locationFilter.toLowerCase()) ||
      req.state.toLowerCase().includes(locationFilter.toLowerCase()) ||
      req.zip_code.includes(locationFilter);
    
    const matchesService = serviceFilter === "all" || req.service_type === serviceFilter;
    
    // Status filter: map filter values to actual status values
    let matchesStatus = true;
    if (statusFilter !== "all") {
      if (statusFilter === "open") {
        matchesStatus = req.status === "not reviewed" || req.status === "reviewed";
      } else if (statusFilter === "under_review") {
        matchesStatus = req.status === "under review";
      } else if (statusFilter === "pending") {
        matchesStatus = req.status === "accepted";
      } else if (statusFilter === "completed") {
        matchesStatus = req.status === "invoiced" || req.status === "work completed" || req.status === "payment processed" || req.status === "vehicle picked up";
      }
    }
    
    return matchesLocation && matchesService && matchesStatus;
  });

  // Separate into accepted by me, under review, and available
  const myAcceptedJobsUnsorted = filteredRequests.filter(req => req.accepted_by_shop_id === currentShopId);
  const underReviewJobsUnsorted = filteredRequests.filter(req => !req.accepted_by_shop_id && req.status === "under review");
  const availableJobsUnsorted = filteredRequests.filter(req => !req.accepted_by_shop_id && req.status !== "under review");
  
  // Apply sort order to accepted jobs
  const myAcceptedJobs = [...myAcceptedJobsUnsorted].sort((a, b) => {
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();
    return acceptedSortOrder === "newest" ? dateB - dateA : dateA - dateB;
  });
  
  // Apply sort order to under review jobs
  const underReviewJobs = [...underReviewJobsUnsorted].sort((a, b) => {
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();
    return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
  });
  
  // Apply sort order to available jobs
  const availableJobs = [...availableJobsUnsorted].sort((a, b) => {
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();
    return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
  });

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatServiceType = (type: string) => {
    return type
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "urgent": return "bg-destructive text-destructive-foreground";
      case "high": return "bg-orange-500 text-white";
      case "normal": return "bg-primary text-primary-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const handleRevealContact = (requestId: string) => {
    setRevealedContacts((prev) => new Set(prev).add(requestId));
  };

  const handleAcceptJob = async (requestId: string) => {
    if (!currentShopId) {
      toast.error("Shop profile not found");
      return;
    }
    
    setUpdatingRequestId(requestId);
    try {
      const { error } = await supabase
        .from("repair_requests")
        .update({ 
          accepted_by_shop_id: currentShopId,
          status: "accepted"
        })
        .eq("id", requestId);

      if (error) throw error;
      
      toast.success("Job accepted! Redirecting to create invoice...");
      navigate(`/job-invoice/${requestId}`);
    } catch (error) {
      console.error("Error accepting job:", error);
      toast.error("Failed to accept job");
      setUpdatingRequestId(null);
    }
  };

  const handleReleaseJob = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      const { error } = await supabase
        .from("repair_requests")
        .update({ 
          accepted_by_shop_id: null,
          status: "not reviewed"
        })
        .eq("id", requestId);

      if (error) throw error;
      
      toast.success("Job released back to the marketplace.");
      fetchRequests();
    } catch (error) {
      console.error("Error releasing job:", error);
      toast.error("Failed to release job");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleStartReview = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      const { error } = await supabase
        .from("repair_requests")
        .update({ status: "under review" })
        .eq("id", requestId);

      if (error) throw error;
      
      toast.success("Request marked for review. Contact info is now visible.");
      fetchRequests();
    } catch (error) {
      console.error("Error starting review:", error);
      toast.error("Failed to start review");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleCancelReview = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      const { error } = await supabase
        .from("repair_requests")
        .update({ status: "not reviewed" })
        .eq("id", requestId);

      if (error) throw error;
      
      toast.success("Review cancelled. Request is available again.");
      fetchRequests();
    } catch (error) {
      console.error("Error cancelling review:", error);
      toast.error("Failed to cancel review");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleMarkComplete = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      const { error } = await supabase
        .from("repair_requests")
        .update({ status: "work completed" })
        .eq("id", requestId);

      if (error) throw error;
      
      // Send rating request email to customer
      try {
        const { data, error: emailError } = await supabase.functions.invoke("send-rating-request", {
          body: { requestId },
        });
        if (emailError) {
          console.error("Failed to send rating request email:", emailError);
        } else if (data?.email) {
          console.log(`Rating request email sent to ${data.email}`);
        }
      } catch (emailErr) {
        console.error("Error sending rating request:", emailErr);
      }
      
      toast.success("Job marked as complete!");
      fetchRequests();
    } catch (error) {
      console.error("Error completing job:", error);
      toast.error("Failed to mark job complete");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleResendInvoice = async (requestId: string) => {
    const invoice = invoices[requestId];
    if (!invoice) {
      toast.error("Invoice not found");
      return;
    }

    setResendingInvoice(requestId);
    try {
      const { data, error } = await supabase.functions.invoke("resend-invoice-email", {
        body: { invoiceId: invoice.id },
      });

      if (error) throw error;

      toast.success(`Invoice email resent to ${data.email}`);
    } catch (error: any) {
      console.error("Error resending invoice:", error);
      toast.error(error.message || "Failed to resend invoice email");
    } finally {
      setResendingInvoice(null);
    }
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasActiveSubscription) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center shadow-elevated">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-muted rounded-full">
                <Lock className="h-12 w-12 text-muted-foreground" />
              </div>
            </div>
            <CardTitle>Subscription Required</CardTitle>
            <CardDescription>
              Subscribe to access customer repair requests and grow your business.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/pricing")} className="w-full">
              View Subscription Plans
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Browse Service Requests" />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <p className="text-muted-foreground">
            View and contact customers looking for automotive services
          </p>
        </div>

        <Card className="mb-8 shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              <CardTitle>Filter Requests</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="location-filter">Location</Label>
                <Input
                  id="location-filter"
                  placeholder="Search by city, state, or ZIP..."
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="service-filter">Service Type</Label>
                <Select value={serviceFilter} onValueChange={setServiceFilter}>
                  <SelectTrigger id="service-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Services</SelectItem>
                    <SelectItem value="oil-change">Oil Change</SelectItem>
                    <SelectItem value="brake-service">Brake Service</SelectItem>
                    <SelectItem value="tire-service">Tire Service</SelectItem>
                    <SelectItem value="engine-repair">Engine Repair</SelectItem>
                    <SelectItem value="transmission">Transmission Service</SelectItem>
                    <SelectItem value="inspection">General Inspection</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="status-filter">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger id="status-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="open">New</SelectItem>
                    <SelectItem value="under_review">Under Review</SelectItem>
                    <SelectItem value="pending">Accepted</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* My Jobs Section - title changes based on filter */}
        {myAcceptedJobs.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <CheckCircle className="h-6 w-6 text-primary" />
                {statusFilter === "completed" ? "My Completed Jobs" : "My Accepted Jobs"} ({myAcceptedJobs.length})
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAcceptedSortOrder(acceptedSortOrder === "newest" ? "oldest" : "newest")}
                className="flex items-center gap-2"
              >
                <ArrowUpDown className="h-4 w-4" />
                {acceptedSortOrder === "newest" ? "Newest First" : "Oldest First"}
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-6">
              {myAcceptedJobs.map((request) => (
                <Card key={request.id} className="shadow-card border-primary/20 border-2">
                  <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge className="bg-primary text-primary-foreground">
                            Accepted
                          </Badge>
                          <Badge className="bg-gradient-accent text-accent-foreground">
                            {formatServiceType(request.service_type)}
                          </Badge>
                          <Badge className={getUrgencyColor(request.urgency)}>
                            {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
                          </Badge>
                        </div>
                        <CardTitle className="text-xl mb-1">
                          {request.vehicle_year} {request.vehicle_make} {request.vehicle_model || ""}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-4 text-sm flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {request.city}, {request.state} {request.zip_code}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Posted {formatDate(request.created_at)}
                          </span>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Car className="h-4 w-4 text-primary" />
                        Service Details
                      </h4>
                      <p className="text-muted-foreground">{request.description}</p>
                    </div>

                    {/* Contact info always visible for accepted jobs */}
                    <div className="pt-4 border-t">
                      <h4 className="font-semibold mb-3">Contact Information</h4>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">Preferred Contact:</span>
                          <Badge variant="outline" className="capitalize">
                            {request.preferred_contact_method === "text" && <MessageSquare className="h-3 w-3 mr-1" />}
                            {request.preferred_contact_method === "phone" && <Phone className="h-3 w-3 mr-1" />}
                            {request.preferred_contact_method === "email" && <Mail className="h-3 w-3 mr-1" />}
                            {request.preferred_contact_method || "Email"}
                          </Badge>
                        </div>

                        {request.profiles?.full_name && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{request.profiles.full_name}</span>
                          </div>
                        )}
                        
                        {(request.preferred_contact_method === "phone" || request.preferred_contact_method === "text") && request.contact_phone && (
                          <div className="flex items-center gap-2 text-sm bg-primary/10 p-2 rounded-md">
                            {request.preferred_contact_method === "text" ? (
                              <MessageSquare className="h-4 w-4 text-primary" />
                            ) : (
                              <Phone className="h-4 w-4 text-primary" />
                            )}
                            <a
                              href={request.preferred_contact_method === "text" ? `sms:${request.contact_phone}` : `tel:${request.contact_phone}`}
                              className="text-primary hover:underline font-medium"
                            >
                              {request.contact_phone}
                            </a>
                          </div>
                        )}

                        {request.profiles?.email ? (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <a href={`mailto:${request.profiles.email}`} className="text-primary hover:underline">
                              {request.profiles.email}
                            </a>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-4 w-4" />
                            <span>Email not available</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action buttons for accepted jobs */}
                    <div className="pt-4 border-t flex flex-wrap gap-3">
                      {/* Create Invoice button for jobs not yet invoiced */}
                      {request.status === "accepted" && (
                        <Button
                          variant="default"
                          onClick={() => navigate(`/job-invoice/${request.id}`)}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Create Invoice
                        </Button>
                      )}
                      
                      {/* Resend Invoice button for invoiced jobs */}
                      {request.status === "invoiced" && invoices[request.id] && (
                        <>
                          <Button
                            variant="outline"
                            onClick={() => navigate(`/job-invoice/${request.id}`)}
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            Edit Invoice
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => handleResendInvoice(request.id)}
                            disabled={resendingInvoice === request.id}
                          >
                            {resendingInvoice === request.id ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Send className="h-4 w-4 mr-2" />
                            )}
                            Resend Invoice
                          </Button>
                        </>
                      )}
                      
                      <Button
                        onClick={() => handleMarkComplete(request.id)}
                        disabled={updatingRequestId === request.id}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {updatingRequestId === request.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4 mr-2" />
                        )}
                        Mark Work Complete
                      </Button>
                      
                      {/* Rate Customer button for completed jobs */}
                      {request.status === "work completed" && !customerRatings.has(request.id) && (
                        <Dialog 
                          open={ratingDialogOpen === request.id} 
                          onOpenChange={(open) => setRatingDialogOpen(open ? request.id : null)}
                        >
                          <DialogTrigger asChild>
                            <Button variant="secondary">
                              <Star className="h-4 w-4 mr-2" />
                              Rate Customer
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-md">
                            <CustomerRatingForm
                              requestId={request.id}
                              shopId={currentShopId!}
                              customerId={request.user_id}
                              customerName={request.profiles?.full_name}
                              onSuccess={() => {
                                setRatingDialogOpen(null);
                                fetchCustomerRatings();
                              }}
                              onCancel={() => setRatingDialogOpen(null)}
                            />
                          </DialogContent>
                        </Dialog>
                      )}
                      
                      {/* Already rated indicator */}
                      {request.status === "work completed" && customerRatings.has(request.id) && (
                        <Badge variant="secondary" className="gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          Customer Rated
                        </Badge>
                      )}
                      
                      <Button
                        variant="outline"
                        onClick={() => handleReleaseJob(request.id)}
                        disabled={updatingRequestId === request.id}
                      >
                        {updatingRequestId === request.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4 mr-2" />
                        )}
                        Release Job
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Under Review Section */}
        {underReviewJobs.length > 0 && statusFilter !== "completed" && statusFilter !== "pending" && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Eye className="h-6 w-6 text-amber-500" />
                Under Review ({underReviewJobs.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-6">
              {underReviewJobs.map((request) => (
                <Card key={request.id} className="shadow-card border-amber-500/30 border-2">
                  <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge className="bg-amber-500 text-white">
                            Under Review
                          </Badge>
                          <Badge className="bg-gradient-accent text-accent-foreground">
                            {formatServiceType(request.service_type)}
                          </Badge>
                          <Badge className={getUrgencyColor(request.urgency)}>
                            {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
                          </Badge>
                        </div>
                        <CardTitle className="text-xl mb-1">
                          {request.vehicle_year} {request.vehicle_make} {request.vehicle_model || ""}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-4 text-sm flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {request.city}, {request.state} {request.zip_code}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Posted {formatDate(request.created_at)}
                          </span>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Car className="h-4 w-4 text-primary" />
                        Service Details
                      </h4>
                      <p className="text-muted-foreground">{request.description}</p>
                    </div>

                    {/* Contact info visible for under review jobs */}
                    <div className="pt-4 border-t">
                      <h4 className="font-semibold mb-3">Contact Information</h4>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">Preferred Contact:</span>
                          <Badge variant="outline" className="capitalize">
                            {request.preferred_contact_method === "text" && <MessageSquare className="h-3 w-3 mr-1" />}
                            {request.preferred_contact_method === "phone" && <Phone className="h-3 w-3 mr-1" />}
                            {request.preferred_contact_method === "email" && <Mail className="h-3 w-3 mr-1" />}
                            {request.preferred_contact_method || "Email"}
                          </Badge>
                        </div>

                        {request.profiles?.full_name && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{request.profiles.full_name}</span>
                          </div>
                        )}
                        
                        {(request.preferred_contact_method === "phone" || request.preferred_contact_method === "text") && request.contact_phone && (
                          <div className="flex items-center gap-2 text-sm bg-primary/10 p-2 rounded-md">
                            {request.preferred_contact_method === "text" ? (
                              <MessageSquare className="h-4 w-4 text-primary" />
                            ) : (
                              <Phone className="h-4 w-4 text-primary" />
                            )}
                            <a
                              href={request.preferred_contact_method === "text" ? `sms:${request.contact_phone}` : `tel:${request.contact_phone}`}
                              className="text-primary hover:underline font-medium"
                            >
                              {request.contact_phone}
                            </a>
                          </div>
                        )}

                        {request.profiles?.email ? (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <a href={`mailto:${request.profiles.email}`} className="text-primary hover:underline">
                              {request.profiles.email}
                            </a>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-4 w-4" />
                            <span>Email not available</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action buttons for under review jobs */}
                    <div className="pt-4 border-t flex flex-wrap gap-3">
                      <Button
                        onClick={() => handleAcceptJob(request.id)}
                        disabled={updatingRequestId === request.id}
                        className="bg-gradient-accent hover:opacity-90 transition-opacity"
                      >
                        {updatingRequestId === request.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4 mr-2" />
                        )}
                        Accept This Job
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleCancelReview(request.id)}
                        disabled={updatingRequestId === request.id}
                      >
                        {updatingRequestId === request.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4 mr-2" />
                        )}
                        Cancel Review
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* New Requests Section - hide when filtering by completed/accepted/under_review */}
        {statusFilter !== "completed" && statusFilter !== "pending" && statusFilter !== "under_review" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">
              New Requests ({availableJobs.length})
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
              className="flex items-center gap-2"
            >
              <ArrowUpDown className="h-4 w-4" />
              {sortOrder === "newest" ? "Newest First" : "Oldest First"}
            </Button>
          </div>
          
          {availableJobs.length === 0 ? (
            <Card className="shadow-card">
              <CardContent className="pt-6 text-center">
                <p className="text-muted-foreground">
                  No available service requests found. Try adjusting your filters or check back later.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {availableJobs.map((request) => (
                <Card key={request.id} className="shadow-card hover:shadow-elevated transition-shadow">
                  <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge className="bg-gradient-accent text-accent-foreground">
                            {formatServiceType(request.service_type)}
                          </Badge>
                          <Badge className={getUrgencyColor(request.urgency)}>
                            {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
                          </Badge>
                        </div>
                        <CardTitle className="text-xl mb-1">
                          {request.vehicle_year} {request.vehicle_make} {request.vehicle_model || ""}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-4 text-sm flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {request.city}, {request.state} {request.zip_code}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Posted {formatDate(request.created_at)}
                          </span>
                          {request.preferred_date && (
                            <span className="flex items-center gap-1">
                              Preferred: {formatDate(request.preferred_date)}
                            </span>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Car className="h-4 w-4 text-primary" />
                        Service Details
                      </h4>
                      <p className="text-muted-foreground">{request.description}</p>
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="font-semibold mb-3">Contact Information</h4>
                      {revealedContacts.has(request.id) ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">Preferred Contact:</span>
                            <Badge variant="outline" className="capitalize">
                              {request.preferred_contact_method === "text" && <MessageSquare className="h-3 w-3 mr-1" />}
                              {request.preferred_contact_method === "phone" && <Phone className="h-3 w-3 mr-1" />}
                              {request.preferred_contact_method === "email" && <Mail className="h-3 w-3 mr-1" />}
                              {request.preferred_contact_method || "Email"}
                            </Badge>
                          </div>

                          {request.profiles?.full_name && (
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-medium">{request.profiles.full_name}</span>
                            </div>
                          )}
                          
                          {(request.preferred_contact_method === "phone" || request.preferred_contact_method === "text") && request.contact_phone && (
                            <div className="flex items-center gap-2 text-sm bg-primary/10 p-2 rounded-md">
                              {request.preferred_contact_method === "text" ? (
                                <MessageSquare className="h-4 w-4 text-primary" />
                              ) : (
                                <Phone className="h-4 w-4 text-primary" />
                              )}
                              <a
                                href={request.preferred_contact_method === "text" ? `sms:${request.contact_phone}` : `tel:${request.contact_phone}`}
                                className="text-primary hover:underline font-medium"
                              >
                                {request.contact_phone}
                              </a>
                            </div>
                          )}

                          {request.profiles?.email ? (
                            <div className="flex items-center gap-2 text-sm">
                              <Mail className="h-4 w-4 text-muted-foreground" />
                              <a href={`mailto:${request.profiles.email}`} className="text-primary hover:underline">
                                {request.profiles.email}
                              </a>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Mail className="h-4 w-4" />
                              <span>Email not available</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-sm text-muted-foreground">
                            Contact information is protected. Click below to reveal customer details.
                          </p>
                          <Button 
                            onClick={() => handleRevealContact(request.id)}
                            variant="outline"
                            className="w-full"
                          >
                            Reveal Contact Info
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Review/Accept Job Buttons */}
                    <div className="pt-4 border-t flex flex-wrap gap-3">
                      <Button
                        onClick={() => handleStartReview(request.id)}
                        disabled={updatingRequestId === request.id}
                        variant="secondary"
                        className="flex-1"
                      >
                        {updatingRequestId === request.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Eye className="h-4 w-4 mr-2" />
                        )}
                        Review & Contact
                      </Button>
                      <Button
                        onClick={() => handleAcceptJob(request.id)}
                        disabled={updatingRequestId === request.id}
                        className="flex-1 bg-gradient-accent hover:opacity-90 transition-opacity"
                      >
                        {updatingRequestId === request.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4 mr-2" />
                        )}
                        Accept Job
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground text-center mt-2">
                      "Review" reveals contact info. "Accept" claims the job exclusively.
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
};

export default BrowseRequests;
