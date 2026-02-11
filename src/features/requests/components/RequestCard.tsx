import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Calendar, Car, Mail, Phone, MessageSquare } from 'lucide-react';
import { RepairRequestWithProfile } from '../types';

export interface RequestCardProps {
  request: RepairRequestWithProfile;
  showContactInfo?: boolean;
  children?: React.ReactNode; // For action buttons
}

export function RequestCard({ request, showContactInfo = false, children }: RequestCardProps) {
  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatServiceType = (type: string) => {
    return type
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'urgent':
        return 'bg-destructive text-destructive-foreground';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'normal':
        return 'bg-primary text-primary-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
      'not reviewed': { label: 'New', variant: 'default' },
      'reviewed': { label: 'Reviewed', variant: 'secondary' },
      'under review': { label: 'Under Review', variant: 'secondary' },
      'accepted': { label: 'Accepted', variant: 'default' },
      'invoiced': { label: 'Invoiced', variant: 'outline' },
      'work completed': { label: 'Completed', variant: 'secondary' },
      'payment processed': { label: 'Paid', variant: 'default' },
      'vehicle picked up': { label: 'Picked Up', variant: 'secondary' },
    };
    
    const config = statusMap[status] || { label: status, variant: 'outline' as const };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <Card className="shadow-card hover:shadow-elevated transition-shadow">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {getStatusBadge(request.status || 'not reviewed')}
            <Badge variant="outline">{formatServiceType(request.service_type)}</Badge>
            <Badge className={getUrgencyColor(request.urgency)}>
              {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
            </Badge>
          </div>
        </div>
        <CardTitle className="flex items-center gap-2 text-lg mt-2">
          <Car className="h-5 w-5 text-muted-foreground" />
          {request.vehicle_year} {request.vehicle_make} {request.vehicle_model}
        </CardTitle>
        <CardDescription className="flex items-center gap-1">
          <MapPin className="h-4 w-4" />
          {request.city}, {request.state} {request.zip_code}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {request.description}
        </p>

        {showContactInfo && request.profiles && (
          <div className="bg-muted/50 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              {request.preferred_contact_method === 'text' && (
                <MessageSquare className="h-4 w-4 text-primary" />
              )}
              {request.preferred_contact_method === 'phone' && (
                <Phone className="h-4 w-4 text-primary" />
              )}
              {request.preferred_contact_method === 'email' && (
                <Mail className="h-4 w-4 text-primary" />
              )}
              <span className="text-sm font-medium">Contact Information</span>
            </div>
            {request.profiles.full_name && (
              <p className="text-sm">{request.profiles.full_name}</p>
            )}
            {request.contact_phone && (
              <div className="flex gap-2 mt-1">
                <a
                  href={`sms:${request.contact_phone}`}
                  className="text-sm text-primary hover:underline"
                >
                  Text
                </a>
                <span className="text-muted-foreground">|</span>
                <a
                  href={`tel:${request.contact_phone}`}
                  className="text-sm text-primary hover:underline"
                >
                  Call {request.contact_phone}
                </a>
              </div>
            )}
            {request.profiles.phone && !request.contact_phone && (
              <a
                href={`tel:${request.profiles.phone}`}
                className="text-sm text-primary hover:underline"
              >
                {request.profiles.phone}
              </a>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            Posted {formatDate(request.created_at)}
          </div>
          {children && <div className="flex flex-wrap gap-2">{children}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

export default RequestCard;
