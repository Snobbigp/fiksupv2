import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { CheckCircle, XCircle, Loader2, FileText, Star, Send, Eye } from 'lucide-react';
import CustomerRatingForm from '@/components/CustomerRatingForm';

export interface RequestActionsProps {
  requestId: string;
  requestUserId: string;
  status: string;
  shopId: string;
  hasInvoice: boolean;
  invoiceId?: string;
  hasCustomerRating: boolean;
  isUpdating: boolean;
  isResending: boolean;
  ratingDialogOpen: boolean;
  onAccept: () => void;
  onRelease: () => void;
  onStartReview: () => void;
  onCancelReview: () => void;
  onMarkComplete: () => void;
  onResendInvoice: () => void;
  onCreateInvoice: () => void;
  onEditInvoice: () => void;
  onRevealContact: () => void;
  onRatingDialogChange: (open: boolean) => void;
  onRatingSuccess: () => void;
  variant: 'available' | 'underReview' | 'accepted';
}

export function RequestActions({
  requestId,
  requestUserId,
  status,
  shopId,
  hasInvoice,
  invoiceId,
  hasCustomerRating,
  isUpdating,
  isResending,
  ratingDialogOpen,
  onAccept,
  onRelease,
  onStartReview,
  onCancelReview,
  onMarkComplete,
  onResendInvoice,
  onCreateInvoice,
  onEditInvoice,
  onRevealContact,
  onRatingDialogChange,
  onRatingSuccess,
  variant,
}: RequestActionsProps) {
  if (variant === 'available') {
    return (
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={onRevealContact}
          className="gap-1"
        >
          <Eye className="h-4 w-4" />
          Reveal Contact
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onStartReview}
          disabled={isUpdating}
        >
          {isUpdating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            'Start Review'
          )}
        </Button>
        <Button
          size="sm"
          onClick={onAccept}
          disabled={isUpdating}
          className="gap-1"
        >
          {isUpdating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              Accept Job
            </>
          )}
        </Button>
      </div>
    );
  }

  if (variant === 'underReview') {
    return (
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={onCancelReview}
          disabled={isUpdating}
          className="gap-1"
        >
          {isUpdating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <XCircle className="h-4 w-4" />
              Cancel Review
            </>
          )}
        </Button>
        <Button
          size="sm"
          onClick={onAccept}
          disabled={isUpdating}
          className="gap-1"
        >
          {isUpdating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              Accept Job
            </>
          )}
        </Button>
      </div>
    );
  }

  // variant === 'accepted'
  return (
    <div className="flex flex-wrap gap-2">
      {status === 'accepted' && (
        <Button size="sm" onClick={onCreateInvoice} className="gap-1">
          <FileText className="h-4 w-4" />
          Create Invoice
        </Button>
      )}
      
      {status === 'invoiced' && hasInvoice && (
        <>
          <Button size="sm" variant="outline" onClick={onEditInvoice}>
            Edit Invoice
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onResendInvoice}
            disabled={isResending}
            className="gap-1"
          >
            {isResending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Send className="h-4 w-4" />
                Resend Invoice
              </>
            )}
          </Button>
        </>
      )}
      
      {(status === 'accepted' || status === 'invoiced') && (
        <Button
          size="sm"
          variant="secondary"
          onClick={onMarkComplete}
          disabled={isUpdating}
          className="gap-1"
        >
          {isUpdating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              Mark Complete
            </>
          )}
        </Button>
      )}
      
      {status === 'work completed' && !hasCustomerRating && (
        <Dialog open={ratingDialogOpen} onOpenChange={onRatingDialogChange}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-1">
              <Star className="h-4 w-4" />
              Rate Customer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <CustomerRatingForm
              requestId={requestId}
              customerId={requestUserId}
              shopId={shopId}
              onSuccess={() => {
                onRatingDialogChange(false);
                onRatingSuccess();
              }}
              onCancel={() => onRatingDialogChange(false)}
            />
          </DialogContent>
        </Dialog>
      )}
      
      {hasCustomerRating && (
        <Badge variant="secondary" className="gap-1">
          <Star className="h-3 w-3" />
          Rated
        </Badge>
      )}
      
      <Button
        size="sm"
        variant="ghost"
        onClick={onRelease}
        disabled={isUpdating}
        className="text-muted-foreground"
      >
        Release Job
      </Button>
    </div>
  );
}

export default RequestActions;
