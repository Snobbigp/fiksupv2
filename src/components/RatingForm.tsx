import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface RatingFormProps {
  requestId: string;
  shopId: string;
  shopName: string;
  userId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

// Regex patterns to detect potential PII in comments
const PII_PATTERNS = {
  phone: /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/,
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
  address: /\b\d+\s+[\w\s]+(?:street|st|avenue|ave|road|rd|boulevard|blvd|drive|dr|lane|ln|way|court|ct)\b/i,
};

const detectPII = (text: string): string[] => {
  const warnings: string[] = [];
  if (PII_PATTERNS.phone.test(text)) warnings.push("phone number");
  if (PII_PATTERNS.email.test(text)) warnings.push("email address");
  if (PII_PATTERNS.address.test(text)) warnings.push("street address");
  return warnings;
};

interface RatingCategory {
  key: "friendliness" | "honesty" | "work_quality" | "timeliness" | "cost_value";
  label: string;
  value: number;
}

const RatingForm = ({ requestId, shopId, shopName, userId, onSuccess, onCancel }: RatingFormProps) => {
  const [ratings, setRatings] = useState<RatingCategory[]>([
    { key: "friendliness", label: "Friendliness", value: 0 },
    { key: "honesty", label: "Honesty", value: 0 },
    { key: "work_quality", label: "Work Quality", value: 0 },
    { key: "timeliness", label: "Timeliness", value: 0 },
    { key: "cost_value", label: "Cost/Value", value: 0 },
  ]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hoveredRating, setHoveredRating] = useState<{ key: string; value: number } | null>(null);

  // Detect potential PII in the comment
  const piiWarnings = useMemo(() => detectPII(comment), [comment]);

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
      const { error } = await supabase.from("shop_ratings").insert({
        request_id: requestId,
        shop_id: shopId,
        user_id: userId,
        friendliness: ratings.find(r => r.key === "friendliness")!.value,
        honesty: ratings.find(r => r.key === "honesty")!.value,
        work_quality: ratings.find(r => r.key === "work_quality")!.value,
        timeliness: ratings.find(r => r.key === "timeliness")!.value,
        cost_value: ratings.find(r => r.key === "cost_value")!.value,
        comment: comment.trim() || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("You have already submitted a rating for this request.");
        } else {
          throw error;
        }
        return;
      }

      toast.success("Thank you for your rating!");
      onSuccess?.();
    } catch (error: any) {
      console.error("Error submitting rating:", error);
      toast.error(error.message || "Failed to submit rating. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-center pb-2">
        <h3 className="font-semibold text-lg">Rate Your Experience</h3>
        <p className="text-sm text-muted-foreground">with {shopName}</p>
      </div>

      <div className="space-y-4">
        {ratings.map((category) => (
          <div key={category.key} className="flex items-center justify-between gap-4">
            <Label className="text-sm font-medium min-w-[100px]">{category.label}</Label>
            {renderStars(category)}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="comment">Comments (optional)</Label>
        <p className="text-xs text-muted-foreground">
          Your comment will be publicly visible. Please don't include personal information.
        </p>
        <Textarea
          id="comment"
          placeholder="Share your experience..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          rows={3}
        />
        <p className="text-xs text-muted-foreground text-right">{comment.length}/500</p>
        
        {piiWarnings.length > 0 && (
          <Alert variant="destructive" className="py-2">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Your comment may contain {piiWarnings.join(", ")}. This will be publicly visible.
            </AlertDescription>
          </Alert>
        )}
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

export default RatingForm;
