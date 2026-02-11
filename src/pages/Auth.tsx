import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Phone, Mail, User, Wrench } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import Header from '@/components/Header';

type SignupMethod = 'email' | 'phone';
type LoginMethod = 'email' | 'phone';
type AccountType = 'customer' | 'repair_shop';

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, signIn, signUp, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get URL params for pre-selecting tab and role
  const defaultTab = searchParams.get('tab') === 'signup' ? 'signup' : 'login';
  const roleParam = searchParams.get('role');
  const defaultRole = roleParam === 'repair_shop' ? 'repair_shop' : 'customer';
  const isLoginOnly = searchParams.get('mode') === 'login';
  const returnUrl = searchParams.get('return') || '/dashboard';

  // Login form state
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('email');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [loginCodeSent, setLoginCodeSent] = useState(false);

  // Signup form state
  const [signupMethod, setSignupMethod] = useState<SignupMethod>('email');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupFullName, setSignupFullName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupRole, setSignupRole] = useState<AccountType>(defaultRole);

  useEffect(() => {
    if (user && !loading) {
      navigate(returnUrl);
    }
  }, [user, loading, navigate, returnUrl]);

  const formatPhoneDisplay = (digits: string) => {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  };

  const handlePhoneInput = (value: string, setter: (v: string) => void) => {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    setter(digits);
  };

  const sendLoginCode = async () => {
    const phoneDigits = loginPhone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-sms-verification', {
        body: { phoneNumber: phoneDigits }
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      toast.success('Verification code sent!');
      setLoginCodeSent(true);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send code';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhoneLogin = async () => {
    const phoneDigits = loginPhone.replace(/\D/g, '');
    setIsSubmitting(true);

    try {
      // Use the phone-login edge function which verifies code and creates session
      const { data, error } = await supabase.functions.invoke('phone-login', {
        body: { phoneNumber: phoneDigits, code: loginCode }
      });

      if (error) throw error;
      
      if (!data.success) {
        toast.error(data.message || 'Login failed');
        setIsSubmitting(false);
        return;
      }

      // Redirect to the verification URL to complete login
      if (data.verification_url) {
        window.location.href = data.verification_url;
        return;
      }

      toast.success('Welcome back!');
      navigate(returnUrl);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Login failed';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (loginMethod === 'phone') {
      await handlePhoneLogin();
      return;
    }

    setIsSubmitting(true);
    const { error } = await signIn(loginEmail, loginPassword);
    
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Welcome back!');
      navigate(returnUrl);
    }
    
    setIsSubmitting(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const phoneDigits = signupPhone.replace(/\D/g, '');
    
    // Validate email is always provided
    if (!signupEmail || !signupEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      setIsSubmitting(false);
      return;
    }

    // For phone signup, generate random password but use real email
    const passwordToUse = signupMethod === 'phone'
      ? crypto.randomUUID()
      : signupPassword;

    if (signupMethod === 'phone' && phoneDigits.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number');
      setIsSubmitting(false);
      return;
    }
    
    const { error } = await signUp(
      signupEmail, // Always use real email for account recovery
      passwordToUse, 
      signupFullName, 
      signupRole,
      undefined,
      signupMethod === 'phone' ? phoneDigits : undefined
    );
    
    if (error) {
      if (error.message.includes('already registered')) {
        toast.error('This email is already registered. Please sign in instead.');
      } else {
        toast.error(error.message);
      }
    } else {
      toast.success('Account created successfully!');
      navigate(returnUrl);
    }
    
    setIsSubmitting(false);
  };

  const loginFormContent = (
    <div className="space-y-4">
      {/* Login Method Toggle */}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant={loginMethod === 'email' ? 'default' : 'outline'}
          onClick={() => {
            setLoginMethod('email');
            setLoginCodeSent(false);
            setLoginCode('');
          }}
          className="flex items-center gap-2"
        >
          <Mail className="h-4 w-4" />
          Email
        </Button>
        <Button
          type="button"
          variant={loginMethod === 'phone' ? 'default' : 'outline'}
          onClick={() => setLoginMethod('phone')}
          className="flex items-center gap-2"
        >
          <Phone className="h-4 w-4" />
          Phone
        </Button>
      </div>

      {loginMethod === 'email' ? (
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-phone">Phone Number</Label>
            <div className="flex gap-2">
              <Input
                id="login-phone"
                type="tel"
                value={formatPhoneDisplay(loginPhone)}
                onChange={(e) => handlePhoneInput(e.target.value, setLoginPhone)}
                placeholder="(555) 123-4567"
                disabled={loginCodeSent}
                className="flex-1"
              />
              {!loginCodeSent && (
                <Button 
                  type="button" 
                  onClick={sendLoginCode}
                  disabled={isSubmitting || loginPhone.length !== 10}
                >
                  Send Code
                </Button>
              )}
            </div>
          </div>

          {loginCodeSent && (
            <>
              <div className="space-y-2">
                <Label htmlFor="login-code">Verification Code</Label>
                <Input
                  id="login-code"
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  maxLength={6}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setLoginCodeSent(false);
                    setLoginCode('');
                  }}
                  className="flex-1"
                >
                  Change Number
                </Button>
                <Button 
                  type="button"
                  onClick={handleLogin}
                  disabled={isSubmitting || loginCode.length < 4}
                  className="flex-1"
                >
                  {isSubmitting ? 'Verifying...' : 'Sign In'}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Header />
      <div className="flex items-center justify-center p-4 py-12">
      <Card className="w-full max-w-md shadow-elevated">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{isLoginOnly ? 'Sign In' : 'Welcome'}</CardTitle>
          <CardDescription>
            {isLoginOnly ? 'Sign in to your account' : 'Sign in or create an account to continue'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoginOnly ? (
            loginFormContent
          ) : (
          <Tabs defaultValue={defaultTab}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              {loginFormContent}
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4">
                {/* Account Type Selection - hide customer option if role=repair_shop in URL */}
                {roleParam === 'repair_shop' ? (
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Wrench className="h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">Repair Shop Account</div>
                      <div className="text-sm text-muted-foreground">Create your shop profile after signup</div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label>I am a...</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={signupRole === 'customer' ? 'default' : 'outline'}
                        onClick={() => setSignupRole('customer')}
                        className="flex items-center gap-2 h-auto py-3"
                      >
                        <User className="h-4 w-4" />
                        <div className="text-left">
                          <div className="font-medium">Customer</div>
                          <div className="text-xs opacity-70">Need repairs</div>
                        </div>
                      </Button>
                      <Button
                        type="button"
                        variant={signupRole === 'repair_shop' ? 'default' : 'outline'}
                        onClick={() => setSignupRole('repair_shop')}
                        className="flex items-center gap-2 h-auto py-3"
                      >
                        <Wrench className="h-4 w-4" />
                        <div className="text-left">
                          <div className="font-medium">Repair Shop</div>
                          <div className="text-xs opacity-70">Offer services</div>
                        </div>
                      </Button>
                    </div>
                  </div>
                )}

                {/* Signup Method Toggle */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={signupMethod === 'email' ? 'default' : 'outline'}
                    onClick={() => setSignupMethod('email')}
                    className="flex items-center gap-2"
                    size="sm"
                  >
                    <Mail className="h-4 w-4" />
                    Email
                  </Button>
                  <Button
                    type="button"
                    variant={signupMethod === 'phone' ? 'default' : 'outline'}
                    onClick={() => setSignupMethod('phone')}
                    className="flex items-center gap-2"
                    size="sm"
                  >
                    <Phone className="h-4 w-4" />
                    Phone
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-name">{signupRole === 'repair_shop' ? 'Shop Name' : 'Full Name'}</Label>
                  <Input
                    id="signup-name"
                    value={signupFullName}
                    onChange={(e) => setSignupFullName(e.target.value)}
                    required
                    placeholder={signupRole === 'repair_shop' ? 'ABC Auto Repair' : 'John Doe'}
                  />
                </div>

                {signupMethod === 'email' ? (
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      required
                      placeholder="you@example.com"
                    />
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="signup-phone">Phone Number</Label>
                      <Input
                        id="signup-phone"
                        type="tel"
                        value={formatPhoneDisplay(signupPhone)}
                        onChange={(e) => handlePhoneInput(e.target.value, setSignupPhone)}
                        required
                        placeholder="(555) 123-4567"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email-phone">Email (for account recovery)</Label>
                      <Input
                        id="signup-email-phone"
                        type="email"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        required
                        placeholder="you@example.com"
                      />
                    </div>
                  </>
                )}

                {signupMethod === 'email' && (
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="••••••••"
                    />
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
    </div>
  );
};

export default Auth;
