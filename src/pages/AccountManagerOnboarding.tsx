import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserPlus, FileText, CheckCircle, XCircle, Clock } from "lucide-react";
import { z } from "zod";

const formSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  email: z.string().trim().email("Invalid email address").max(255),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(50).optional(),
  zipCode: z.string().trim().max(20).optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  confirmPassword: z.string(),
  privacyAgreed: z.boolean().refine(val => val === true, "You must agree to the privacy policy"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const PRIVACY_AGREEMENT_TEXT = `FIKSUP ACCOUNT MANAGER PRIVACY AND CONFIDENTIALITY AGREEMENT

Effective Date: Upon Signature

1. CONFIDENTIALITY OBLIGATION
As an Account Manager for Fiksup, you agree to maintain strict confidentiality regarding all proprietary information, customer data, business strategies, and internal communications accessed during your employment.

2. DATA PROTECTION
You agree to:
- Handle all customer and business data in accordance with applicable privacy laws
- Never share login credentials or access tokens with unauthorized parties
- Report any suspected data breaches immediately to the site administrator
- Use customer information solely for legitimate business purposes

3. ACCEPTABLE USE
You will:
- Access only the data necessary to perform your job duties
- Not attempt to circumvent security measures or access controls
- Maintain professional conduct in all customer interactions
- Follow all Fiksup policies and procedures

4. INTELLECTUAL PROPERTY
All work product, processes, and improvements developed during your role remain the exclusive property of Fiksup.

5. TERMINATION
Upon termination of your role:
- All access credentials will be revoked immediately
- You must return or destroy any Fiksup materials in your possession
- Confidentiality obligations survive termination indefinitely

6. ACKNOWLEDGMENT
By signing below, you acknowledge that you have read, understood, and agree to be bound by all terms of this agreement. Violation may result in immediate termination and legal action.`;

interface Invitation {
  id: string;
  email: string;
  first_name: string | null;
  status: string;
  expires_at: string;
}

const AccountManagerOnboarding = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const token = searchParams.get("token");
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [invitationError, setInvitationError] = useState<string | null>(null);
  const [showAgreement, setShowAgreement] = useState(false);
  const [completed, setCompleted] = useState(false);
  
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    password: "",
    confirmPassword: "",
    privacyAgreed: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (token) {
      validateInvitation();
    } else {
      setInvitationError("No invitation token provided");
      setLoading(false);
    }
  }, [token]);

  const validateInvitation = async () => {
    try {
      // Use edge function to securely validate the token
      const { data, error } = await supabase.functions.invoke('validate-am-invitation', {
        body: { token }
      });

      if (error) throw error;

      if (!data.valid) {
        setInvitationError(data.error || "Invalid invitation");
        return;
      }

      setInvitation({
        id: data.invitation.id,
        email: data.invitation.email,
        first_name: data.invitation.first_name,
        status: 'pending',
        expires_at: data.invitation.expires_at
      });
      setFormData(prev => ({
        ...prev,
        email: data.invitation.email,
        firstName: data.invitation.first_name || "",
      }));
    } catch (error: any) {
      console.error("Error validating invitation:", error);
      setInvitationError("Failed to validate invitation");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    try {
      formSchema.parse(formData);
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach(err => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !invitation) return;
    
    setSubmitting(true);
    
    try {
      // Create the user account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/account-manager`,
          data: { full_name: `${formData.firstName} ${formData.lastName}` }
        }
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Failed to create account");

      // Add account_manager role
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: authData.user.id, role: "account_manager" });

      if (roleError) throw roleError;

      // Generate the signed agreement document
      const agreementContent = `${PRIVACY_AGREEMENT_TEXT}

---
ELECTRONIC SIGNATURE RECORD
Signed by: ${formData.firstName} ${formData.lastName}
Email: ${formData.email}
Date: ${new Date().toISOString()}
Agreement accepted via Fiksup Account Manager Onboarding Portal
Invitation Token: ${token}
---`;

      // Upload agreement to storage
      const fileName = `agreement_${authData.user.id}_${Date.now()}.txt`;
      await supabase.storage
        .from("privacy-agreements")
        .upload(fileName, new Blob([agreementContent], { type: "text/plain" }));

      // Store onboarding record
      await supabase
        .from("account_manager_onboarding")
        .insert({
          user_id: authData.user.id,
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          phone: formData.phone || null,
          address: formData.address || null,
          city: formData.city || null,
          state: formData.state || null,
          zip_code: formData.zipCode || null,
          privacy_agreement_signed: true,
          privacy_agreement_signed_at: new Date().toISOString(),
          privacy_agreement_document_url: fileName,
        });

      // Mark invitation as completed (using service role would be ideal, but we'll update via admin later)
      // For now, the invitation status can be updated by checking if the user exists

      setCompleted(true);
      toast({
        title: "Registration Complete!",
        description: "Please check your email to verify your account.",
      });
    } catch (error: any) {
      console.error("Error completing registration:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to complete registration",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-background">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Validating invitation...
        </div>
      </div>
    );
  }

  if (invitationError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
            <CardTitle>Invalid Invitation</CardTitle>
            <CardDescription>{invitationError}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => navigate("/")} variant="outline">
              Return to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <CardTitle>Registration Complete!</CardTitle>
            <CardDescription>
              Your account has been created successfully. Please check your email to verify your account before logging in.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <Button onClick={() => navigate("/account-manager-login")}>
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-muted to-background py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">
            <span className="text-[#1e3a5f]">FIKS</span>
            <span className="text-[#f59e0b]">UP</span>
          </h1>
          <p className="text-muted-foreground mt-2">Account Manager Registration</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              <CardTitle>Complete Your Registration</CardTitle>
            </div>
            <CardDescription>
              Fill out your information below to join the Fiksup team as an Account Manager.
            </CardDescription>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
              <Clock className="h-4 w-4" />
              Invitation expires: {new Date(invitation!.expires_at).toLocaleDateString()}
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Personal Information</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      className={errors.firstName ? "border-destructive" : ""}
                    />
                    {errors.firstName && <p className="text-sm text-destructive">{errors.firstName}</p>}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      className={errors.lastName ? "border-destructive" : ""}
                    />
                    {errors.lastName && <p className="text-sm text-destructive">{errors.lastName}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">Email is pre-filled from your invitation</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                  />
                </div>
              </div>

              {/* Address Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Address</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Street Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange("address", e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => handleInputChange("state", e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="zipCode">ZIP Code</Label>
                    <Input
                      id="zipCode"
                      value={formData.zipCode}
                      onChange={(e) => handleInputChange("zipCode", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Account Credentials */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Create Your Password</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    className={errors.password ? "border-destructive" : ""}
                    placeholder="Minimum 8 characters"
                  />
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                    className={errors.confirmPassword ? "border-destructive" : ""}
                  />
                  {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword}</p>}
                </div>
              </div>

              {/* Privacy Agreement */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Privacy & Confidentiality Agreement</h3>
                
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => setShowAgreement(!showAgreement)}
                >
                  <FileText className="h-4 w-4" />
                  {showAgreement ? "Hide" : "View"} Privacy Agreement (Required)
                </Button>

                {showAgreement && (
                  <div className="bg-muted p-4 rounded-lg">
                    <ScrollArea className="h-64">
                      <pre className="text-xs whitespace-pre-wrap font-mono">
                        {PRIVACY_AGREEMENT_TEXT}
                      </pre>
                    </ScrollArea>
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <Checkbox
                    id="privacyAgreed"
                    checked={formData.privacyAgreed}
                    onCheckedChange={(checked) => handleInputChange("privacyAgreed", checked === true)}
                    className={errors.privacyAgreed ? "border-destructive" : ""}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="privacyAgreed" className="text-sm cursor-pointer">
                      I have read and agree to the Privacy & Confidentiality Agreement *
                    </Label>
                    {errors.privacyAgreed && <p className="text-sm text-destructive">{errors.privacyAgreed}</p>}
                  </div>
                </div>
              </div>

              {/* Submit */}
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Complete Registration
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AccountManagerOnboarding;
