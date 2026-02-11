import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';

const SubscriptionSuccess = () => {
  const navigate = useNavigate();
  const { checkSubscription, user } = useAuth();

  useEffect(() => {
    // Refresh subscription status after successful checkout
    const timeout = setTimeout(() => {
      checkSubscription();
    }, 2000);

    return () => clearTimeout(timeout);
  }, [checkSubscription]);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <Card className="max-w-md w-full text-center shadow-elevated">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-primary/10 rounded-full">
              <CheckCircle className="h-12 w-12 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Subscription Activated!</CardTitle>
          <CardDescription>
            Welcome to Fiksup! You now have full access to browse customer repair requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Start connecting with customers looking for auto repair services in your area.
          </p>
          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate('/browse')} className="w-full">
              Browse Repair Requests
            </Button>
            <Button variant="outline" onClick={() => navigate('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionSuccess;
