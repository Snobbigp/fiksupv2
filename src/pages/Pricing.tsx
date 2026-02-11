import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';

const PLANS = {
  monthly: {
    priceId: 'price_1Sf4PyCr4LdLjId0APmb0kCg',
    name: 'Monthly',
    price: 29,
    interval: 'month',
    features: [
      'Access all repair requests',
      'Contact customers directly',
      'Unlimited bids',
      'Priority listing',
    ],
  },
  annual: {
    priceId: 'price_1Sf4QPCr4LdLjId0eCXqT4PH',
    name: 'Annual',
    price: 313.20,
    originalPrice: 348,
    interval: 'year',
    savings: '10% off',
    features: [
      'All monthly features',
      'Save $34.80 per year',
      'Lock in current pricing',
      'Priority support',
    ],
  },
};

const Pricing = () => {
  const navigate = useNavigate();
  const { user, roles, subscription } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const isRepairShop = roles.includes('repair_shop');

  const handleSubscribe = async (planKey: 'monthly' | 'annual') => {
    if (!user) {
      toast.error('Please sign in first');
      navigate('/auth');
      return;
    }

    if (!isRepairShop) {
      toast.error('Only repair shop owners can subscribe');
      return;
    }

    setLoadingPlan(planKey);

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { priceId: PLANS[planKey].priceId },
      });

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Failed to start checkout. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Header />
      <div className="py-10 sm:py-16 px-4">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 sm:px-4 py-1.5 sm:py-2 rounded-full mb-3 sm:mb-4">
            <Wrench className="h-4 w-4" />
            <span className="text-xs sm:text-sm font-medium">For Repair Shops</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4">
            Grow Your Business
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto px-2">
            Join Fiksup<span className="text-[0.5em] font-normal align-super">™</span> and connect with customers actively looking for auto repair services in your area
          </p>
        </div>

        {subscription?.subscribed && (
          <Card className="mb-8 border-primary bg-primary/5">
            <CardContent className="py-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="font-medium">You're subscribed!</p>
                  <p className="text-sm text-muted-foreground">
                    {subscription.subscription_tier === 'annual' ? 'Annual' : 'Monthly'} plan • 
                    Renews {subscription.subscription_end ? new Date(subscription.subscription_end).toLocaleDateString() : 'soon'}
                  </p>
                </div>
                <Button variant="outline" onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 sm:gap-6 md:grid-cols-2 max-w-3xl mx-auto">
          {/* Monthly Plan */}
          <Card className="relative shadow-card hover:shadow-elevated transition-shadow">
            <CardHeader className="p-4 sm:p-6">
              <CardTitle className="text-lg sm:text-xl">{PLANS.monthly.name}</CardTitle>
              <CardDescription className="text-sm">Perfect for getting started</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
              <div className="mb-4 sm:mb-6">
                <span className="text-3xl sm:text-4xl font-bold">${PLANS.monthly.price}</span>
                <span className="text-muted-foreground text-sm sm:text-base">/{PLANS.monthly.interval}</span>
              </div>
              <ul className="space-y-2.5 sm:space-y-3">
                {PLANS.monthly.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm sm:text-base">
                    <Check className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="p-4 sm:p-6 pt-0 sm:pt-0">
              <Button 
                className="w-full py-5 sm:py-4" 
                variant="outline"
                onClick={() => handleSubscribe('monthly')}
                disabled={loadingPlan === 'monthly' || subscription?.subscribed}
              >
                {loadingPlan === 'monthly' ? 'Loading...' : 'Start Monthly'}
              </Button>
            </CardFooter>
          </Card>

          {/* Annual Plan */}
          <Card className="relative shadow-elevated border-primary">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <Badge className="bg-gradient-accent text-accent-foreground text-xs sm:text-sm">
                {PLANS.annual.savings}
              </Badge>
            </div>
            <CardHeader className="p-4 sm:p-6 pt-5 sm:pt-6">
              <CardTitle className="text-lg sm:text-xl">{PLANS.annual.name}</CardTitle>
              <CardDescription className="text-sm">Best value for committed shops</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
              <div className="mb-4 sm:mb-6">
                <span className="text-3xl sm:text-4xl font-bold">${PLANS.annual.price.toFixed(2)}</span>
                <span className="text-muted-foreground text-sm sm:text-base">/{PLANS.annual.interval}</span>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  <span className="line-through">${PLANS.annual.originalPrice}/year</span>
                </p>
              </div>
              <ul className="space-y-2.5 sm:space-y-3">
                {PLANS.annual.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm sm:text-base">
                    <Check className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="p-4 sm:p-6 pt-0 sm:pt-0">
              <Button 
                className="w-full py-5 sm:py-4 bg-gradient-hero hover:opacity-90 transition-opacity"
                onClick={() => handleSubscribe('annual')}
                disabled={loadingPlan === 'annual' || subscription?.subscribed}
              >
                {loadingPlan === 'annual' ? 'Loading...' : 'Start Annual & Save'}
              </Button>
            </CardFooter>
          </Card>
        </div>

        {!user && (
          <div className="text-center mt-8">
            <p className="text-muted-foreground mb-4">
              Already have an account?{' '}
              <Button variant="link" className="p-0" onClick={() => navigate('/auth')}>
                Sign in
              </Button>
            </p>
          </div>
        )}
      </div>
    </div>
    </div>
  );
};

export default Pricing;
