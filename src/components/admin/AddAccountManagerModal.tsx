import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, UserPlus, FileText, Mail, Send, CheckCircle } from "lucide-react";
import { z } from "zod";

interface AddAccountManagerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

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
  privacyAgreed: z.boolean().refine(val => val === true, "You must agree to the privacy policy"),
});

const inviteSchema = z.object({
  email: z.string().trim().email("Invalid email address").max(255),
  firstName: z.string().trim().max(50).optional(),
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
By signing below, you acknowledge that you have read, understood, and agree to be bound by all terms of this agreement. Violation may result in immediate termination and legal action.

Signature: ________________________________
Date: ________________________________
Full Legal Name: ________________________________`;

export function AddAccountManagerModal({ open, onOpenChange, onSuccess }: AddAccountManagerModalProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("direct");
  const [loading, setLoading] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [inviteSent, setInviteSent] = useState(false);
  
  // Direct form state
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
    privacyAgreed: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Invite form state
  const [inviteData, setInviteData] = useState({
    email: "",
    firstName: "",
  });
  const [inviteErrors, setInviteErrors] = useState<Record<string, string>>({});

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleInviteInputChange = (field: string, value: string) => {
    setInviteData(prev => ({ ...prev, [field]: value }));
    if (inviteErrors[field]) {
      setInviteErrors(prev => ({ ...prev, [field]: "" }));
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

  const validateInviteForm = () => {
    try {
      inviteSchema.parse(inviteData);
      setInviteErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach(err => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        setInviteErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
      // Get current user (admin)
      const { data: { user: adminUser } } = await supabase.auth.getUser();
      if (!adminUser) throw new Error("Not authenticated");

      // Create the user account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { full_name: `${formData.firstName} ${formData.lastName}` }
        }
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Failed to create user account");

      // Generate the signed agreement document
      const agreementContent = `${PRIVACY_AGREEMENT_TEXT}

---
ELECTRONIC SIGNATURE RECORD
Signed by: ${formData.firstName} ${formData.lastName}
Email: ${formData.email}
Date: ${new Date().toISOString()}
IP Address: [Recorded by system]
Agreement accepted via Fiksup Admin Portal
---`;

      // Upload agreement to storage
      const fileName = `agreement_${authData.user.id}_${Date.now()}.txt`;
      const { error: uploadError } = await supabase.storage
        .from('privacy-agreements')
        .upload(fileName, new Blob([agreementContent], { type: 'text/plain' }));

      if (uploadError) {
        console.error('Upload error:', uploadError);
      }

      // Add account_manager role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: authData.user.id, role: 'account_manager' });

      if (roleError) throw roleError;

      // Store onboarding record
      const { error: onboardingError } = await supabase
        .from('account_manager_onboarding')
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
          created_by: adminUser.id
        });

      if (onboardingError) throw onboardingError;

      toast({
        title: "Account Manager Created",
        description: `${formData.firstName} ${formData.lastName} has been added as an account manager.`,
      });

      // Reset form
      resetForms();
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error('Error creating account manager:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to create account manager",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateInviteForm()) return;
    
    setLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('send-am-invitation', {
        body: {
          email: inviteData.email,
          firstName: inviteData.firstName || undefined,
        }
      });

      if (error) throw error;

      setInviteSent(true);
      toast({
        title: "Invitation Sent!",
        description: `An invitation email has been sent to ${inviteData.email}.`,
      });
    } catch (error: any) {
      console.error('Error sending invitation:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to send invitation",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForms = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      password: "",
      privacyAgreed: false,
    });
    setInviteData({ email: "", firstName: "" });
    setErrors({});
    setInviteErrors({});
    setInviteSent(false);
    setShowAgreement(false);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      resetForms();
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Add New Account Manager
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="direct" className="gap-2">
              <UserPlus className="h-4 w-4" />
              Create Directly
            </TabsTrigger>
            <TabsTrigger value="invite" className="gap-2">
              <Mail className="h-4 w-4" />
              Email Invitation
            </TabsTrigger>
          </TabsList>

          {/* Direct Creation Tab */}
          <TabsContent value="direct" className="mt-4">
            <ScrollArea className="max-h-[calc(90vh-200px)] pr-4">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h3 className="font-medium text-foreground">Personal Information</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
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
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className={errors.email ? "border-destructive" : ""}
                    />
                    {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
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
                  <h3 className="font-medium text-foreground">Account Credentials</h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password">Temporary Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
                      className={errors.password ? "border-destructive" : ""}
                      placeholder="Minimum 8 characters"
                    />
                    {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                    <p className="text-xs text-muted-foreground">
                      The account manager will use this to log in initially.
                    </p>
                  </div>
                </div>

                {/* Privacy Agreement */}
                <div className="space-y-4">
                  <h3 className="font-medium text-foreground">Privacy Agreement</h3>
                  
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() => setShowAgreement(!showAgreement)}
                  >
                    <FileText className="h-4 w-4" />
                    {showAgreement ? "Hide" : "View"} Privacy & Confidentiality Agreement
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
                        I confirm that the account manager has read and agrees to the Privacy & Confidentiality Agreement *
                      </Label>
                      {errors.privacyAgreed && <p className="text-sm text-destructive">{errors.privacyAgreed}</p>}
                    </div>
                  </div>
                </div>

                {/* Submit */}
                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading} className="flex-1">
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Create Account Manager
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </ScrollArea>
          </TabsContent>

          {/* Email Invitation Tab */}
          <TabsContent value="invite" className="mt-4">
            {inviteSent ? (
              <div className="py-12 text-center space-y-4">
                <div className="mx-auto w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
                <h3 className="text-lg font-medium">Invitation Sent!</h3>
                <p className="text-muted-foreground">
                  An email has been sent to <strong>{inviteData.email}</strong> with instructions to complete their registration.
                </p>
                <div className="flex gap-3 justify-center pt-4">
                  <Button variant="outline" onClick={() => setInviteSent(false)}>
                    Send Another
                  </Button>
                  <Button onClick={() => handleOpenChange(false)}>
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendInvite} className="space-y-6 py-4">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Send an invitation email to a prospective account manager. They will receive a link to complete their registration and sign the privacy agreement themselves.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="inviteEmail">Email Address *</Label>
                    <Input
                      id="inviteEmail"
                      type="email"
                      placeholder="newmanager@example.com"
                      value={inviteData.email}
                      onChange={(e) => handleInviteInputChange("email", e.target.value)}
                      className={inviteErrors.email ? "border-destructive" : ""}
                    />
                    {inviteErrors.email && <p className="text-sm text-destructive">{inviteErrors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="inviteFirstName">First Name (Optional)</Label>
                    <Input
                      id="inviteFirstName"
                      placeholder="John"
                      value={inviteData.firstName}
                      onChange={(e) => handleInviteInputChange("firstName", e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      If provided, the email will be personalized with their name.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading} className="flex-1">
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Invitation
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
