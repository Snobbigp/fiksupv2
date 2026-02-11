import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Save, Loader2 } from 'lucide-react';
import Header from '@/components/Header';

const SERVICE_OPTIONS = [
  'Oil Change',
  'Brake Service',
  'Tire Service',
  'Engine Repair',
  'Transmission',
  'Electrical',
  'AC/Heating',
  'Suspension',
  'Exhaust',
  'Diagnostics',
  'Body Work',
  'Detailing',
  'Other',
];

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface ShopData {
  shop_name: string;
  owner_name: string;
  contact_name: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  phone: string;
  email: string;
  services_offered: string[];
  hours_of_operation: Record<string, { open: string; close: string; closed: boolean }>;
}

const ShopProfile = () => {
  const navigate = useNavigate();
  const { user, roles } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [shopData, setShopData] = useState<ShopData>({
    shop_name: '',
    owner_name: '',
    contact_name: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    phone: '',
    email: '',
    services_offered: [],
    hours_of_operation: DAYS_OF_WEEK.reduce((acc, day) => ({
      ...acc,
      [day]: { open: '09:00', close: '17:00', closed: day === 'Sunday' }
    }), {}),
  });

  const isRepairShop = roles.includes('repair_shop');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!isRepairShop) {
      navigate('/dashboard');
      return;
    }
    fetchShopData();
  }, [user, isRepairShop, navigate]);

  const fetchShopData = async () => {
    try {
      const { data, error } = await supabase
        .from('repair_shops')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setShopData({
          shop_name: data.shop_name || '',
          owner_name: data.owner_name || '',
          contact_name: data.contact_name || '',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          zip_code: data.zip_code || '',
          phone: data.phone || '',
          email: data.email || '',
          services_offered: data.services_offered || [],
          hours_of_operation: data.hours_of_operation || DAYS_OF_WEEK.reduce((acc, day) => ({
            ...acc,
            [day]: { open: '09:00', close: '17:00', closed: day === 'Sunday' }
          }), {}),
        });
      }
    } catch (error) {
      console.error('Error fetching shop data:', error);
      toast.error('Failed to load shop profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!shopData.shop_name.trim()) {
      toast.error('Business name is required');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('repair_shops')
        .update({
          shop_name: shopData.shop_name,
          owner_name: shopData.owner_name || null,
          contact_name: shopData.contact_name || null,
          address: shopData.address || null,
          city: shopData.city || null,
          state: shopData.state || null,
          zip_code: shopData.zip_code || null,
          phone: shopData.phone || null,
          email: shopData.email || null,
          services_offered: shopData.services_offered,
          hours_of_operation: shopData.hours_of_operation,
        })
        .eq('user_id', user?.id);

      if (error) throw error;
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Error saving shop profile:', error);
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const toggleService = (service: string) => {
    setShopData(prev => ({
      ...prev,
      services_offered: prev.services_offered.includes(service)
        ? prev.services_offered.filter(s => s !== service)
        : [...prev.services_offered, service]
    }));
  };

  const updateHours = (day: string, field: 'open' | 'close' | 'closed', value: string | boolean) => {
    setShopData(prev => ({
      ...prev,
      hours_of_operation: {
        ...prev.hours_of_operation,
        [day]: {
          ...prev.hours_of_operation[day],
          [field]: value
        }
      }
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Header title="Shop Profile" />
      <div className="py-8">
        <div className="container max-w-3xl">

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="text-2xl">Shop Profile</CardTitle>
            <CardDescription>
              Update your business information. This helps customers find you and allows you to receive repair requests via email.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Business Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Business Information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="shop_name">Business Name *</Label>
                  <Input
                    id="shop_name"
                    value={shopData.shop_name}
                    onChange={(e) => setShopData(prev => ({ ...prev, shop_name: e.target.value }))}
                    placeholder="Your Shop Name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={shopData.phone}
                    onChange={(e) => setShopData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 555-5555"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="owner_name">Owner Name (Private - only you can see this)</Label>
                  <Input
                    id="owner_name"
                    value={shopData.owner_name}
                    onChange={(e) => setShopData(prev => ({ ...prev, owner_name: e.target.value }))}
                    placeholder="John Smith"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_name">Contact Name (Visible to customers)</Label>
                  <Input
                    id="contact_name"
                    value={shopData.contact_name}
                    onChange={(e) => setShopData(prev => ({ ...prev, contact_name: e.target.value }))}
                    placeholder="Jane Doe"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="email">Email (for receiving customer requests)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={shopData.email}
                    onChange={(e) => setShopData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="shop@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Location</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="address">Street Address</Label>
                  <Input
                    id="address"
                    value={shopData.address}
                    onChange={(e) => setShopData(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="123 Main Street"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={shopData.city}
                    onChange={(e) => setShopData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="City"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={shopData.state}
                      onChange={(e) => setShopData(prev => ({ ...prev, state: e.target.value }))}
                      placeholder="VA"
                      maxLength={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zip_code">ZIP Code</Label>
                    <Input
                      id="zip_code"
                      value={shopData.zip_code}
                      onChange={(e) => setShopData(prev => ({ ...prev, zip_code: e.target.value }))}
                      placeholder="12345"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Services Offered */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Services Offered</h3>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {SERVICE_OPTIONS.map(service => (
                  <div key={service} className="flex items-center space-x-2">
                    <Checkbox
                      id={`service-${service}`}
                      checked={shopData.services_offered.includes(service)}
                      onCheckedChange={() => toggleService(service)}
                    />
                    <Label htmlFor={`service-${service}`} className="text-sm cursor-pointer">
                      {service}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Hours of Operation */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Hours of Operation</h3>
              <div className="space-y-3">
                {DAYS_OF_WEEK.map(day => (
                  <div key={day} className="flex items-center gap-4 py-2 border-b border-border/50 last:border-0">
                    <div className="w-24 font-medium text-sm">{day}</div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`closed-${day}`}
                        checked={shopData.hours_of_operation[day]?.closed}
                        onCheckedChange={(checked) => updateHours(day, 'closed', !!checked)}
                      />
                      <Label htmlFor={`closed-${day}`} className="text-sm cursor-pointer">
                        Closed
                      </Label>
                    </div>
                    {!shopData.hours_of_operation[day]?.closed && (
                      <div className="flex items-center gap-2 ml-auto">
                        <Input
                          type="time"
                          value={shopData.hours_of_operation[day]?.open || '09:00'}
                          onChange={(e) => updateHours(day, 'open', e.target.value)}
                          className="w-32"
                        />
                        <span className="text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={shopData.hours_of_operation[day]?.close || '17:00'}
                          onChange={(e) => updateHours(day, 'close', e.target.value)}
                          className="w-32"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-4">
              <Button onClick={handleSave} disabled={saving} size="lg">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Profile
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
    </div>
  );
};

export default ShopProfile;
