import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wrench, CreditCard, Search, FileText, Store, MapPin, Phone, Mail, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';

interface CompletedJob {
  id: string;
  request_id: string;
  vehicle_info: string;
  service_type: string;
  status: string;
  created_at: string;
  total_amount: number;
  shop: {
    id: string;
    shop_name: string;
    contact_name: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    zip_code: string | null;
    phone: string | null;
    email: string | null;
    services_offered: string[] | null;
  };
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, roles, subscription, signOut, checkSubscription, loading } = useAuth();
  const [portalLoading, setPortalLoading] = useState(false);
  const [completedJobs, setCompletedJobs] = useState<CompletedJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);

  const isRepairShop = roles.includes('repair_shop');
  const isCustomer = roles.includes('customer');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Fetch completed jobs for customer
  useEffect(() => {
    const fetchCompletedJobs = async () => {
      if (!user || !isCustomer) return;
      
      setJobsLoading(true);
      try {
        // Get completed requests with invoices for this customer
        const { data: requests, error: requestsError } = await supabase
          .from('repair_requests')
          .select(`
            id,
            vehicle_year,
            vehicle_make,
            vehicle_model,
            service_type,
            status,
            accepted_by_shop_id
          `)
          .eq('user_id', user.id)
          .in('status', ['invoiced', 'work completed', 'payment processed'])
          .not('accepted_by_shop_id', 'is', null);

        if (requestsError) throw requestsError;

        if (!requests || requests.length === 0) {
          setCompletedJobs([]);
          return;
        }

        // Get invoices for these requests
        const requestIds = requests.map(r => r.id);
        const { data: invoices, error: invoicesError } = await supabase
          .from('job_invoices')
          .select('id, request_id, total_amount, status, created_at')
          .in('request_id', requestIds);

        if (invoicesError) throw invoicesError;

        // Get unique shop IDs
        const shopIds = [...new Set(requests.map(r => r.accepted_by_shop_id).filter(Boolean))];

        // Fetch shop details
        const { data: shops, error: shopsError } = await supabase
          .from('repair_shops')
          .select('id, shop_name, contact_name, address, city, state, zip_code, phone, email, services_offered')
          .in('id', shopIds);

        if (shopsError) throw shopsError;

        // Create a map for quick shop lookup
        const shopMap = new Map(shops?.map(s => [s.id, s]) || []);

        // Combine the data
        const jobs: CompletedJob[] = requests
          .filter(r => shopMap.has(r.accepted_by_shop_id))
          .map(r => {
            const invoice = invoices?.find(i => i.request_id === r.id);
            const shop = shopMap.get(r.accepted_by_shop_id)!;
            return {
              id: invoice?.id || r.id,
              request_id: r.id,
              vehicle_info: `${r.vehicle_year} ${r.vehicle_make} ${r.vehicle_model}`,
              service_type: r.service_type,
              status: r.status || 'completed',
              created_at: invoice?.created_at || '',
              total_amount: invoice?.total_amount || 0,
              shop,
            };
          });

        setCompletedJobs(jobs);
      } catch (error) {
        console.error('Error fetching completed jobs:', error);
      } finally {
        setJobsLoading(false);
      }
    };

    fetchCompletedJobs();
  }, [user, isCustomer]);

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('customer-portal');
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Portal error:', error);
      toast.error('Failed to open subscription management');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const formatServiceType = (type: string) => {
    return type
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Group jobs by shop
  const jobsByShop = completedJobs.reduce((acc, job) => {
    const shopId = job.shop.id;
    if (!acc[shopId]) {
      acc[shopId] = {
        shop: job.shop,
        jobs: [],
      };
    }
    acc[shopId].jobs.push(job);
    return acc;
  }, {} as Record<string, { shop: CompletedJob['shop']; jobs: CompletedJob[] }>);

  return (
    <div className="min-h-screen bg-muted/30">
      <Header />
      <div className="py-6 sm:py-8 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground text-sm sm:text-base truncate">Welcome back, {user?.email}</p>
          </div>

          <div className="grid gap-4 sm:gap-6">
            {/* Top row - Account Type and Subscription side by side */}
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              {/* Account Info */}
              <Card>
                <CardHeader className="p-4 sm:p-6">
                  <CardTitle className="flex flex-wrap items-center gap-2 text-lg sm:text-xl">
                    Account Type
                    <Badge variant={isRepairShop ? 'default' : 'secondary'}>
                      {isRepairShop ? 'Repair Shop' : 'Customer'}
                    </Badge>
                  </CardTitle>
                </CardHeader>
              </Card>

              {/* Subscription - Repair Shop Only */}
              {isRepairShop && (
                <Card>
                  <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                      <CreditCard className="h-5 w-5" />
                      Subscription
                    </CardTitle>
                    <CardDescription>
                      {subscription?.subscribed 
                        ? `${subscription.subscription_tier === 'annual' ? 'Annual' : 'Monthly'} plan active`
                        : 'No active subscription'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 pt-2 sm:pt-2">
                    {subscription?.subscribed ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="bg-primary/10 text-primary">
                            Active
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            Renews {subscription.subscription_end 
                              ? new Date(subscription.subscription_end).toLocaleDateString() 
                              : 'soon'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button variant="outline" size="sm" onClick={handleManageSubscription} disabled={portalLoading}>
                            {portalLoading ? 'Loading...' : 'Manage'}
                          </Button>
                          <Button onClick={() => checkSubscription()} variant="ghost" size="sm">
                            Refresh
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                          Subscribe to access customer repair requests.
                        </p>
                        <Button size="sm" onClick={() => navigate('/pricing')}>
                          View Plans
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Repair Shop Specific - Browse Requests (middle) & Shop Profile (bottom) */}
            {isRepairShop && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Search className="h-5 w-5" />
                      Browse Requests
                    </CardTitle>
                    <CardDescription>
                      Find customers looking for auto repair services
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      onClick={() => navigate('/browse')}
                      disabled={!subscription?.subscribed}
                      className="bg-orange-500 hover:bg-orange-600 text-white"
                    >
                      <Wrench className="h-4 w-4 mr-2" />
                      Browse Repair Requests
                    </Button>
                    {!subscription?.subscribed && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Subscribe to access repair requests
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Store className="h-5 w-5" />
                      Shop Profile
                    </CardTitle>
                    <CardDescription>
                      Update your business information, services, and hours
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button onClick={() => navigate('/shop-profile')} variant="outline">
                      Edit Shop Profile
                    </Button>
                  </CardContent>
                </Card>
              </>
            )}

            {isCustomer && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      My Requests
                    </CardTitle>
                    <CardDescription>
                      Submit and track your repair requests
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col sm:flex-row gap-2 sm:gap-3 p-4 sm:p-6 pt-0 sm:pt-0">
                    <Button onClick={() => navigate('/submit')} className="w-full sm:w-auto">
                      <Wrench className="h-4 w-4 mr-2" />
                      Submit New Request
                    </Button>
                    <Button variant="outline" onClick={() => navigate('/my-requests')} className="w-full sm:w-auto">
                      View My Requests
                    </Button>
                  </CardContent>
                </Card>

                {/* My Work Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Wrench className="h-5 w-5" />
                      My Work
                    </CardTitle>
                    <CardDescription>
                      Completed repairs and invoices from shops you've worked with
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                    {jobsLoading ? (
                      <div className="flex items-center justify-center py-6">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                      </div>
                    ) : Object.keys(jobsByShop).length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4">
                        You haven't completed any repairs yet. Once you've worked with a shop, your invoices will appear here.
                      </p>
                    ) : (
                      <div className="space-y-6">
                        {Object.values(jobsByShop).map(({ shop, jobs }) => (
                          <div key={shop.id} className="border rounded-lg overflow-hidden">
                            {/* Shop Header */}
                            <div className="bg-muted/50 p-4 border-b">
                              <div className="flex items-start justify-between gap-4">
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <Store className="h-4 w-4 text-muted-foreground" />
                                    <h3 className="font-semibold">{shop.shop_name}</h3>
                                  </div>
                                  {shop.contact_name && (
                                    <p className="text-sm text-muted-foreground">
                                      Ask for: <span className="font-medium text-foreground">{shop.contact_name}</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                              
                              <div className="mt-3 space-y-1.5 text-sm">
                                {(shop.address || shop.city) && (
                                  <div className="flex items-start gap-2">
                                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                                    <span>
                                      {[shop.address, shop.city, shop.state, shop.zip_code]
                                        .filter(Boolean)
                                        .join(", ")}
                                    </span>
                                  </div>
                                )}
                                {shop.phone && (
                                  <div className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <a href={`tel:${shop.phone}`} className="hover:underline">{shop.phone}</a>
                                  </div>
                                )}
                                {shop.email && (
                                  <div className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <a href={`mailto:${shop.email}`} className="hover:underline truncate">{shop.email}</a>
                                  </div>
                                )}
                              </div>

                              {shop.services_offered && shop.services_offered.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-3">
                                  {shop.services_offered.slice(0, 4).map((service) => (
                                    <Badge key={service} variant="secondary" className="text-xs">
                                      {service}
                                    </Badge>
                                  ))}
                                  {shop.services_offered.length > 4 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{shop.services_offered.length - 4} more
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Jobs/Invoices List */}
                            <div className="divide-y">
                              {jobs.map((job) => (
                                <div key={job.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-medium">{job.vehicle_info}</span>
                                      <Badge variant="outline" className="text-xs">
                                        {formatServiceType(job.service_type)}
                                      </Badge>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                      {job.total_amount > 0 && (
                                        <span className="font-medium text-foreground">
                                          {formatCurrency(job.total_amount)}
                                        </span>
                                      )}
                                      {job.created_at && (
                                        <span>
                                          {new Date(job.created_at).toLocaleDateString()}
                                        </span>
                                      )}
                                      <Badge 
                                        variant={job.status === 'payment processed' ? 'default' : 'secondary'}
                                        className="text-xs"
                                      >
                                        {job.status === 'payment processed' ? 'Paid' : 
                                         job.status === 'work completed' ? 'Complete' : 
                                         job.status === 'invoiced' ? 'Invoiced' : job.status}
                                      </Badge>
                                    </div>
                                  </div>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => navigate(`/invoice/${job.request_id}`)}
                                    className="shrink-0"
                                  >
                                    <FileDown className="h-4 w-4 mr-2" />
                                    View Invoice
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
