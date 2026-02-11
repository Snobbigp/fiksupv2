import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter } from 'lucide-react';

export interface RequestFiltersProps {
  locationFilter: string;
  serviceFilter: string;
  statusFilter: string;
  onLocationChange: (value: string) => void;
  onServiceChange: (value: string) => void;
  onStatusChange: (value: string) => void;
}

const SERVICE_OPTIONS = [
  { value: 'all', label: 'All Services' },
  { value: 'oil-change', label: 'Oil Change' },
  { value: 'brake-service', label: 'Brake Service' },
  { value: 'tire-service', label: 'Tire Service' },
  { value: 'engine-repair', label: 'Engine Repair' },
  { value: 'transmission', label: 'Transmission Service' },
  { value: 'inspection', label: 'General Inspection' },
  { value: 'other', label: 'Other' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'open', label: 'New' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'pending', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
];

export function RequestFilters({
  locationFilter,
  serviceFilter,
  statusFilter,
  onLocationChange,
  onServiceChange,
  onStatusChange,
}: RequestFiltersProps) {
  return (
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
              onChange={(e) => onLocationChange(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="service-filter">Service Type</Label>
            <Select value={serviceFilter} onValueChange={onServiceChange}>
              <SelectTrigger id="service-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SERVICE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="status-filter">Status</Label>
            <Select value={statusFilter} onValueChange={onStatusChange}>
              <SelectTrigger id="status-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default RequestFilters;
