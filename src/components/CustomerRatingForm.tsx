import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CustomerRatingFormProps {
  requestId: string;
  shopId: string;
  customerId: string;
  customerName?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface RatingCategory {
  key: "communication" | "punctuality" | "payment_reliability" | "overall";
  label: string;
  value: number;
}

const CustomerRatingForm = ({ 
  requestId, 
  shopId, 
  customerId, 
  customerName,
  onSuccess, 
  onCancel 
}: CustomerRatingFormProps) => {
  const [ratings, setRatings] = useState<RatingCategory[]>([
    { key: "communication", label: "Communication", value: 0 },
    { key: "punctuality", label: "Punctuality", value: 0 },
    { key: "payment_reliability", label: "Payment Reliability", value: 0 },
    { key: "overall", label: "Overall Experience", value: 0 },
  ]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hoveredRating, setHoveredRating] = useState<{ key: string; value: number } | null>(null);

  const handleRatingClick = (key: string, value: number) => {
    setRatings(prev =>
      prev.map(r => (r.key === key ? { ...r, value } : r))
    );
  };

  const renderStars = (category: RatingCategory) => {
    const displayValue = hoveredRating?.key === category.key ? hoveredRating.value : category.value;
    
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => handleRatingClick(category.key, star)}
            onMouseEnter={() => setHoveredRating({ key: category.key, value: star })}
            onMouseLeave={() => setHoveredRating(null)}
            className="p-0.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded"
          >
            <Star
              className={`h-6 w-6 transition-colors ${
                star <= displayValue
                  ? "fill-amber-400 text-amber-400"
                  : "text-muted-foreground/30 hover:text-amber-400/50"
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate all ratings are provided
    const missingRatings = ratings.filter(r => r.value === 0);
    if (missingRatings.length > 0) {
      toast.error(`Please rate all categories: ${missingRatings.map(r => r.label).join(", ")}`);
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase.from("customer_ratings" as any).insert({
        request_id: requestId,
        shop_id: shopId,
        customer_id: customerId,
        communication: ratings.find(r => r.key === "communication")!.value,
        punctuality: ratings.find(r => r.key === "punctuality")!.value,
        payment_reliability: ratings.find(r => r.key === "payment_reliability")!.value,
        overall: ratings.find(r => r.key === "overall")!.value,
        comment: comment.trim() || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("You have already submitted a rating for this customer.");
        } else {
          throw error;
        }
        return;
      }

      toast.success("Customer rating submitted!");
      onSuccess?.();
    } catch (error: any) {
      console.error("Error submitting customer rating:", error);
      toast.error(error.message || "Failed to submit rating. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-center pb-2">
        <h3 className="font-semibold text-lg">Rate This Customer</h3>
        {customerName && <p className="text-sm text-muted-foreground">{customerName}</p>}
      </div>

      <div className="space-y-4">
        {ratings.map((category) => (
          <div key={category.key} className="flex items-center justify-between gap-4">
            <Label className="text-sm font-medium min-w-[140px]">{category.label}</Label>
            {renderStars(category)}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="comment">Private Notes (optional)</Label>
        <p className="text-xs text-muted-foreground">
          These notes are private and only visible to your shop.
        </p>
        <Textarea
          id="comment"
          placeholder="Add private notes about this customer..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          rows={3}
        />
        <p className="text-xs text-muted-foreground text-right">{comment.length}/500</p>
      </div>

      <div className="flex gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting} className="flex-1">
          {submitting ? "Submitting..." : "Submit Rating"}
        </Button>
      </div>
    </form>
  );
};

export default CustomerRatingForm;
