import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, ArrowUpDown, Store } from "lucide-react";

interface ProSubscriber {
  id: string;
  shop_name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  subscription_tier: string | null;
  subscription_end: string | null;
  created_at: string;
}

interface ProSubscribersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type SortField = "shop_name" | "email" | "city" | "created_at";
type SortDirection = "asc" | "desc";

const ProSubscribersModal = ({ open, onOpenChange }: ProSubscribersModalProps) => {
  const [subscribers, setSubscribers] = useState<ProSubscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("shop_name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  useEffect(() => {
    if (open) {
      fetchSubscribers();
    }
  }, [open]);

  const fetchSubscribers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("repair_shops")
        .select("id, shop_name, email, phone, city, state, subscription_tier, subscription_end, created_at")
        .eq("subscription_status", "active");

      if (error) throw error;
      setSubscribers(data || []);
    } catch (error) {
      console.error("Error fetching subscribers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedSubscribers = useMemo(() => {
    let filtered = subscribers.filter((sub) => {
      const query = searchQuery.toLowerCase();
      return (
        sub.shop_name.toLowerCase().includes(query) ||
        (sub.email?.toLowerCase().includes(query) ?? false) ||
        (sub.city?.toLowerCase().includes(query) ?? false) ||
        (sub.state?.toLowerCase().includes(query) ?? false)
      );
    });

    filtered.sort((a, b) => {
      let aVal = a[sortField] ?? "";
      let bVal = b[sortField] ?? "";
      
      if (typeof aVal === "string") aVal = aVal.toLowerCase();
      if (typeof bVal === "string") bVal = bVal.toLowerCase();

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [subscribers, searchQuery, sortField, sortDirection]);

  const SortButton = ({ field, label }: { field: SortField; label: string }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 px-2 -ml-2"
      onClick={() => handleSort(field)}
    >
      {label}
      <ArrowUpDown className="ml-1 h-3 w-3" />
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-primary" />
            Pro Subscribers ({subscribers.length})
          </DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, city, or state..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <p className="text-muted-foreground">Loading...</p>
            </div>
          ) : filteredAndSortedSubscribers.length === 0 ? (
            <div className="flex items-center justify-center h-40">
              <p className="text-muted-foreground">
                {searchQuery ? "No matching subscribers found" : "No pro subscribers yet"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead><SortButton field="shop_name" label="Shop Name" /></TableHead>
                  <TableHead><SortButton field="email" label="Email" /></TableHead>
                  <TableHead><SortButton field="city" label="Location" /></TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead><SortButton field="created_at" label="Joined" /></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedSubscribers.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium">{sub.shop_name}</TableCell>
                    <TableCell>{sub.email || "—"}</TableCell>
                    <TableCell>
                      {sub.city && sub.state ? `${sub.city}, ${sub.state}` : sub.city || sub.state || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{sub.subscription_tier || "Standard"}</Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(sub.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProSubscribersModal;
