import { useState, useMemo } from 'react';
import { RepairRequestWithProfile, SortOrder } from '../types';

export interface UseRequestFiltersOptions {
  currentShopId: string | null;
}

export function useRequestFilters(
  requests: RepairRequestWithProfile[],
  { currentShopId }: UseRequestFiltersOptions
) {
  const [locationFilter, setLocationFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('open');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [acceptedSortOrder, setAcceptedSortOrder] = useState<SortOrder>('newest');

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Only show if not accepted by another shop
      const isAvailable = !req.accepted_by_shop_id || req.accepted_by_shop_id === currentShopId;
      if (!isAvailable) return false;

      const matchesLocation =
        !locationFilter ||
        req.city.toLowerCase().includes(locationFilter.toLowerCase()) ||
        req.state.toLowerCase().includes(locationFilter.toLowerCase()) ||
        req.zip_code.includes(locationFilter);

      const matchesService = serviceFilter === 'all' || req.service_type === serviceFilter;

      let matchesStatus = true;
      if (statusFilter !== 'all') {
        if (statusFilter === 'open') {
          matchesStatus = req.status === 'not reviewed' || req.status === 'reviewed';
        } else if (statusFilter === 'under_review') {
          matchesStatus = req.status === 'under review';
        } else if (statusFilter === 'pending') {
          matchesStatus = req.status === 'accepted';
        } else if (statusFilter === 'completed') {
          matchesStatus =
            req.status === 'invoiced' ||
            req.status === 'work completed' ||
            req.status === 'payment processed' ||
            req.status === 'vehicle picked up';
        }
      }

      return matchesLocation && matchesService && matchesStatus;
    });
  }, [requests, locationFilter, serviceFilter, statusFilter, currentShopId]);

  const sortByDate = (items: RepairRequestWithProfile[], order: SortOrder) => {
    return [...items].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return order === 'newest' ? dateB - dateA : dateA - dateB;
    });
  };

  const { myAcceptedJobs, underReviewJobs, availableJobs } = useMemo(() => {
    const accepted = filteredRequests.filter(
      (req) => req.accepted_by_shop_id === currentShopId
    );
    const underReview = filteredRequests.filter(
      (req) => !req.accepted_by_shop_id && req.status === 'under review'
    );
    const available = filteredRequests.filter(
      (req) => !req.accepted_by_shop_id && req.status !== 'under review'
    );

    return {
      myAcceptedJobs: sortByDate(accepted, acceptedSortOrder),
      underReviewJobs: sortByDate(underReview, sortOrder),
      availableJobs: sortByDate(available, sortOrder),
    };
  }, [filteredRequests, currentShopId, sortOrder, acceptedSortOrder]);

  return {
    // Filter state
    locationFilter,
    serviceFilter,
    statusFilter,
    sortOrder,
    acceptedSortOrder,
    // Setters
    setLocationFilter,
    setServiceFilter,
    setStatusFilter,
    setSortOrder,
    setAcceptedSortOrder,
    // Filtered & sorted results
    filteredRequests,
    myAcceptedJobs,
    underReviewJobs,
    availableJobs,
  };
}
