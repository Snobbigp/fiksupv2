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
import { Search, ArrowUpDown, TrendingUp } from "lucide-react";

interface ActiveJob {
  id: string;
  vehicle_year: number;
  vehicle_make: string;
  vehicle_model: string;
  service_type: string;
  status: string | null;
  city: string;
  state: string;
  created_at: string;
  urgency: string;
}

interface ActiveJobsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type SortField = "vehicle_make" | "service_type" | "city" | "created_at" | "status";
type SortDirection = "asc" | "desc";

const ActiveJobsModal = ({ open, onOpenChange }: ActiveJobsModalProps) => {
  const [jobs, setJobs] = useState<ActiveJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  useEffect(() => {
    if (open) {
      fetchJobs();
    }
  }, [open]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("repair_requests")
        .select("id, vehicle_year, vehicle_make, vehicle_model, service_type, status, city, state, created_at, urgency")
        .not("status", "eq", "work completed")
        .not("status", "eq", "cancelled")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setJobs(data || []);
    } catch (error) {
      console.error("Error fetching jobs:", error);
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

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "under review":
        return "bg-yellow-100 text-yellow-800";
      case "accepted":
        return "bg-blue-100 text-blue-800";
      case "in progress":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "emergency":
        return "destructive";
      case "urgent":
        return "secondary";
      default:
        return "outline";
    }
  };

  const filteredAndSortedJobs = useMemo(() => {
    let filtered = jobs.filter((job) => {
      const query = searchQuery.toLowerCase();
      const vehicle = `${job.vehicle_year} ${job.vehicle_make} ${job.vehicle_model}`.toLowerCase();
      return (
        vehicle.includes(query) ||
        job.service_type.toLowerCase().includes(query) ||
        job.city.toLowerCase().includes(query) ||
        job.state.toLowerCase().includes(query) ||
        (job.status?.toLowerCase().includes(query) ?? false)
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
  }, [jobs, searchQuery, sortField, sortDirection]);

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
      <DialogContent className="max-w-5xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Active Jobs ({jobs.length})
          </DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by vehicle, service, location, or status..."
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
          ) : filteredAndSortedJobs.length === 0 ? (
            <div className="flex items-center justify-center h-40">
              <p className="text-muted-foreground">
                {searchQuery ? "No matching jobs found" : "No active jobs"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead><SortButton field="vehicle_make" label="Vehicle" /></TableHead>
                  <TableHead><SortButton field="service_type" label="Service" /></TableHead>
                  <TableHead><SortButton field="city" label="Location" /></TableHead>
                  <TableHead><SortButton field="status" label="Status" /></TableHead>
                  <TableHead>Urgency</TableHead>
                  <TableHead><SortButton field="created_at" label="Created" /></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedJobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="font-medium">
                      {job.vehicle_year} {job.vehicle_make} {job.vehicle_model}
                    </TableCell>
                    <TableCell>{job.service_type}</TableCell>
                    <TableCell>{job.city}, {job.state}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                        {job.status || "Not reviewed"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getUrgencyColor(job.urgency) as any}>
                        {job.urgency}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(job.created_at).toLocaleDateString()}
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

export default ActiveJobsModal;
