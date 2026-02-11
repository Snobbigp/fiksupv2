import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { Search, Globe, MapPin } from "lucide-react";

interface SiteVisitsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface LocationStats {
  country: string | null;
  city: string | null;
  region: string | null;
  visit_count: number;
}

interface PageStats {
  page_path: string;
  visit_count: number;
}

const SiteVisitsModal = ({ open, onOpenChange }: SiteVisitsModalProps) => {
  const [locationStats, setLocationStats] = useState<LocationStats[]>([]);
  const [pageStats, setPageStats] = useState<PageStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<'locations' | 'pages'>('locations');

  useEffect(() => {
    if (open) {
      fetchStats();
    }
  }, [open]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch all page views for aggregation
      const { data: pageViews, error } = await supabase
        .from("page_views")
        .select("country, city, region, page_path")
        .order("created_at", { ascending: false })
        .limit(10000);

      if (error) throw error;

      // Aggregate by location
      const locationMap = new Map<string, LocationStats>();
      const pageMap = new Map<string, number>();

      pageViews?.forEach((view) => {
        // Location aggregation
        const locationKey = `${view.country || 'Unknown'}|${view.city || 'Unknown'}|${view.region || ''}`;
        const existing = locationMap.get(locationKey);
        if (existing) {
          existing.visit_count++;
        } else {
          locationMap.set(locationKey, {
            country: view.country,
            city: view.city,
            region: view.region,
            visit_count: 1,
          });
        }

        // Page aggregation
        const pageCount = pageMap.get(view.page_path) || 0;
        pageMap.set(view.page_path, pageCount + 1);
      });

      // Convert to arrays and sort
      const locationArray = Array.from(locationMap.values()).sort((a, b) => b.visit_count - a.visit_count);
      const pageArray = Array.from(pageMap.entries())
        .map(([page_path, visit_count]) => ({ page_path, visit_count }))
        .sort((a, b) => b.visit_count - a.visit_count);

      setLocationStats(locationArray);
      setPageStats(pageArray);
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLocations = locationStats.filter(
    (loc) =>
      (loc.country?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (loc.city?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (loc.region?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const filteredPages = pageStats.filter((page) =>
    page.page_path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-green-500" />
            Site Visits Analytics
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('locations')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'locations'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted hover:bg-muted/80'
            }`}
          >
            <MapPin className="h-4 w-4 inline mr-2" />
            By Location
          </button>
          <button
            onClick={() => setActiveTab('pages')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'pages'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted hover:bg-muted/80'
            }`}
          >
            <Globe className="h-4 w-4 inline mr-2" />
            By Page
          </button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={activeTab === 'locations' ? "Search by country, city, or region..." : "Search by page path..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="overflow-y-auto flex-1">
          {loading ? (
            <div className="flex justify-center py-8">
              <p className="text-muted-foreground">Loading analytics...</p>
            </div>
          ) : activeTab === 'locations' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Country</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead className="text-right">Visits</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLocations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No location data available yet
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLocations.map((loc, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{loc.country || 'Unknown'}</TableCell>
                      <TableCell>{loc.region || '—'}</TableCell>
                      <TableCell>{loc.city || 'Unknown'}</TableCell>
                      <TableCell className="text-right font-semibold">{loc.visit_count.toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Page Path</TableHead>
                  <TableHead className="text-right">Visits</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-muted-foreground">
                      No page data available yet
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPages.map((page, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium font-mono text-sm">{page.page_path}</TableCell>
                      <TableCell className="text-right font-semibold">{page.visit_count.toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="pt-4 border-t text-sm text-muted-foreground">
          Total: {activeTab === 'locations' 
            ? `${filteredLocations.reduce((sum, l) => sum + l.visit_count, 0).toLocaleString()} visits from ${filteredLocations.length} locations`
            : `${filteredPages.reduce((sum, p) => sum + p.visit_count, 0).toLocaleString()} visits across ${filteredPages.length} pages`
          }
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SiteVisitsModal;
