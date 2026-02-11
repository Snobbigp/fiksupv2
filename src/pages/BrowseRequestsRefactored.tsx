import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, ArrowUpDown } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';

// Feature imports
import {
  useRepairRequests,
  useAcceptRequest,
  useReleaseRequest,
  useStartReview,
  useCancelReview,
  useMarkComplete,
  useResendInvoice,
  useRequestFilters,
  RequestFilters,
  RequestCard,
  RequestActions,
} from '@/features/requests';
import { useCurrentShop, useShopInvoices, useShopCustomerRatings } from '@/features/shops';

const BrowseRequestsRefactored = () => {
  const navigate = useNavigate();
  const { user, roles, subscription, loading } = useAuth();
  
  // UI state
  const [revealedContacts, setRevealedContacts] = useState<Set<string>>(new Set());
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const [ratingDialogOpen, setRatingDialogOpen] = useState<string | null>(null);
  const [resendingInvoice, setResendingInvoice] = useState<string | null>(null);

  const isRepairShop = roles.includes('repair_shop');
  const hasActiveSubscription = subscription?.subscribed;

  // Data queries using React Query
  const { data: currentShop } = useCurrentShop(user?.id);
  const currentShopId = currentShop?.id || null;
  
  const { data: requests = [], isLoading: isLoadingRequests } = useRepairRequests(currentShopId);
  const { data: invoices = {} } = useShopInvoices(currentShopId);
  const { data: customerRatings = new Set(), refetch: refetchRatings } = useShopCustomerRatings(currentShopId);

  // Mutations
  const acceptMutation = useAcceptRequest();
  const releaseMutation = useReleaseRequest();
  const startReviewMutation = useStartReview();
  const cancelReviewMutation = useCancelReview();
  const markCompleteMutation = useMarkComplete();
  const resendInvoiceMutation = useResendInvoice();

  // Filter hook
  const {
    locationFilter,
    serviceFilter,
    statusFilter,
    sortOrder,
    acceptedSortOrder,
    setLocationFilter,
    setServiceFilter,
    setStatusFilter,
    setSortOrder,
    setAcceptedSortOrder,
    myAcceptedJobs,
    underReviewJobs,
    availableJobs,
  } = useRequestFilters(requests, { currentShopId });

  // Auth redirects
  useEffect(() => {
    if (!loading && !user) {
      toast.error('Please sign in to browse requests');
      navigate('/auth');
      return;
    }
    if (!loading && user && !isRepairShop) {
      toast.error('Only repair shops can browse requests');
      navigate('/');
      return;
    }
    if (!loading && isRepairShop && !hasActiveSubscription) {
      toast.error('Please subscribe to browse requests');
      navigate('/pricing');
      return;
    }
  }, [user, loading, isRepairShop, hasActiveSubscription, navigate]);

  // Handlers
  const handleAcceptJob = async (requestId: string) => {
    if (!currentShopId) {
      toast.error('Shop profile not found');
      return;
    }
    setUpdatingRequestId(requestId);
    try {
      await acceptMutation.mutateAsync({ requestId, shopId: currentShopId });
      toast.success('Job accepted! Redirecting to create invoice...');
      navigate(`/job-invoice/${requestId}`);
    } catch (error) {
      console.error('Error accepting job:', error);
      toast.error('Failed to accept job');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleReleaseJob = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      await releaseMutation.mutateAsync(requestId);
      toast.success('Job released back to the marketplace.');
    } catch (error) {
      console.error('Error releasing job:', error);
      toast.error('Failed to release job');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleStartReview = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      await startReviewMutation.mutateAsync(requestId);
      toast.success('Request marked for review. Contact info is now visible.');
    } catch (error) {
      console.error('Error starting review:', error);
      toast.error('Failed to start review');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleCancelReview = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      await cancelReviewMutation.mutateAsync(requestId);
      toast.success('Review cancelled. Request is available again.');
    } catch (error) {
      console.error('Error cancelling review:', error);
      toast.error('Failed to cancel review');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleMarkComplete = async (requestId: string) => {
    setUpdatingRequestId(requestId);
    try {
      await markCompleteMutation.mutateAsync(requestId);
      toast.success('Job marked as complete!');
    } catch (error) {
      console.error('Error completing job:', error);
      toast.error('Failed to mark job complete');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleResendInvoice = async (requestId: string) => {
    const invoice = invoices[requestId];
    if (!invoice) {
      toast.error('Invoice not found');
      return;
    }
    setResendingInvoice(requestId);
    try {
      const data = await resendInvoiceMutation.mutateAsync(invoice.id);
      toast.success(`Invoice email resent to ${data.email}`);
    } catch (error: any) {
      console.error('Error resending invoice:', error);
      toast.error(error.message || 'Failed to resend invoice email');
    } finally {
      setResendingInvoice(null);
    }
  };

  const handleRevealContact = (requestId: string) => {
    setRevealedContacts((prev) => new Set(prev).add(requestId));
  };

  // Loading state
  if (loading || isLoadingRequests) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Subscription required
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
            <Button onClick={() => navigate('/pricing')} className="w-full">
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

        <RequestFilters
          locationFilter={locationFilter}
          serviceFilter={serviceFilter}
          statusFilter={statusFilter}
          onLocationChange={setLocationFilter}
          onServiceChange={setServiceFilter}
          onStatusChange={setStatusFilter}
        />

        {/* My Accepted Jobs */}
        {myAcceptedJobs.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">My Jobs ({myAcceptedJobs.length})</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAcceptedSortOrder(acceptedSortOrder === 'newest' ? 'oldest' : 'newest')}
                className="gap-1"
              >
                <ArrowUpDown className="h-4 w-4" />
                {acceptedSortOrder === 'newest' ? 'Newest' : 'Oldest'}
              </Button>
            </div>
            <div className="grid gap-4">
              {myAcceptedJobs.map((request) => (
                <RequestCard key={request.id} request={request} showContactInfo>
                  <RequestActions
                    requestId={request.id}
                    requestUserId={request.user_id || ''}
                    status={request.status || ''}
                    shopId={currentShopId || ''}
                    hasInvoice={!!invoices[request.id]}
                    invoiceId={invoices[request.id]?.id}
                    hasCustomerRating={customerRatings.has(request.id)}
                    isUpdating={updatingRequestId === request.id}
                    isResending={resendingInvoice === request.id}
                    ratingDialogOpen={ratingDialogOpen === request.id}
                    onAccept={() => handleAcceptJob(request.id)}
                    onRelease={() => handleReleaseJob(request.id)}
                    onStartReview={() => handleStartReview(request.id)}
                    onCancelReview={() => handleCancelReview(request.id)}
                    onMarkComplete={() => handleMarkComplete(request.id)}
                    onResendInvoice={() => handleResendInvoice(request.id)}
                    onCreateInvoice={() => navigate(`/job-invoice/${request.id}`)}
                    onEditInvoice={() => navigate(`/job-invoice/${request.id}`)}
                    onRevealContact={() => handleRevealContact(request.id)}
                    onRatingDialogChange={(open) => setRatingDialogOpen(open ? request.id : null)}
                    onRatingSuccess={() => refetchRatings()}
                    variant="accepted"
                  />
                </RequestCard>
              ))}
            </div>
          </section>
        )}

        {/* Under Review */}
        {underReviewJobs.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Under Review ({underReviewJobs.length})</h2>
            <div className="grid gap-4">
              {underReviewJobs.map((request) => (
                <RequestCard key={request.id} request={request} showContactInfo>
                  <RequestActions
                    requestId={request.id}
                    requestUserId={request.user_id || ''}
                    status={request.status || ''}
                    shopId={currentShopId || ''}
                    hasInvoice={false}
                    hasCustomerRating={false}
                    isUpdating={updatingRequestId === request.id}
                    isResending={false}
                    ratingDialogOpen={false}
                    onAccept={() => handleAcceptJob(request.id)}
                    onRelease={() => {}}
                    onStartReview={() => {}}
                    onCancelReview={() => handleCancelReview(request.id)}
                    onMarkComplete={() => {}}
                    onResendInvoice={() => {}}
                    onCreateInvoice={() => {}}
                    onEditInvoice={() => {}}
                    onRevealContact={() => {}}
                    onRatingDialogChange={() => {}}
                    onRatingSuccess={() => {}}
                    variant="underReview"
                  />
                </RequestCard>
              ))}
            </div>
          </section>
        )}

        {/* Available Jobs */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Available Requests ({availableJobs.length})</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
              className="gap-1"
            >
              <ArrowUpDown className="h-4 w-4" />
              {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
            </Button>
          </div>
          {availableJobs.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <p className="text-muted-foreground">No requests match your filters</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {availableJobs.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  showContactInfo={revealedContacts.has(request.id)}
                >
                  <RequestActions
                    requestId={request.id}
                    requestUserId={request.user_id || ''}
                    status={request.status || ''}
                    shopId={currentShopId || ''}
                    hasInvoice={false}
                    hasCustomerRating={false}
                    isUpdating={updatingRequestId === request.id}
                    isResending={false}
                    ratingDialogOpen={false}
                    onAccept={() => handleAcceptJob(request.id)}
                    onRelease={() => {}}
                    onStartReview={() => handleStartReview(request.id)}
                    onCancelReview={() => {}}
                    onMarkComplete={() => {}}
                    onResendInvoice={() => {}}
                    onCreateInvoice={() => {}}
                    onEditInvoice={() => {}}
                    onRevealContact={() => handleRevealContact(request.id)}
                    onRatingDialogChange={() => {}}
                    onRatingSuccess={() => {}}
                    variant="available"
                  />
                </RequestCard>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default BrowseRequestsRefactored;
