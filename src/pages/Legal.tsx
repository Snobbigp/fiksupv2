import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Header from "@/components/Header";

const Legal = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header title="Legal" />

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Tabs defaultValue="terms" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="terms">Terms of Service</TabsTrigger>
            <TabsTrigger value="privacy">Privacy Policy</TabsTrigger>
          </TabsList>

          <TabsContent value="terms" className="prose prose-sm max-w-none">
            <h2 className="text-2xl font-bold mb-4">Terms of Service</h2>
            <p className="text-muted-foreground text-sm mb-4">Last updated: December 2024</p>

            <h3 className="text-lg font-semibold mt-6 mb-2">1. Acceptance of Terms</h3>
            <p className="text-muted-foreground mb-4">
              By accessing or using Fiksup, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our platform.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">2. Description of Service</h3>
            <p className="text-muted-foreground mb-4">
              Fiksup is a platform that connects vehicle owners with local automotive repair shops. We facilitate communication between parties but do not provide repair services directly.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">3. User Responsibilities</h3>
            <p className="text-muted-foreground mb-4">
              Users are responsible for providing accurate information, maintaining account security, and conducting themselves professionally when interacting with other users.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">4. Repair Shop Subscriptions</h3>
            <p className="text-muted-foreground mb-4">
              Repair shops may subscribe to access customer requests. Subscription fees are non-refundable. Cancellation can be done at any time, with access continuing until the end of the billing period.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">5. Limitation of Liability</h3>
            <p className="text-muted-foreground mb-4">
              Fiksup is not responsible for the quality of work performed by repair shops, disputes between users, or any damages arising from use of the platform.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">6. Changes to Terms</h3>
            <p className="text-muted-foreground mb-4">
              We reserve the right to modify these terms at any time. Continued use of the platform constitutes acceptance of updated terms.
            </p>
          </TabsContent>

          <TabsContent value="privacy" className="prose prose-sm max-w-none">
            <h2 className="text-2xl font-bold mb-4">Privacy Policy</h2>
            <p className="text-muted-foreground text-sm mb-4">Last updated: December 2024</p>

            <h3 className="text-lg font-semibold mt-6 mb-2">1. Information We Collect</h3>
            <p className="text-muted-foreground mb-4">
              We collect information you provide directly, including name, email, phone number, and vehicle information. We also collect usage data to improve our services.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">2. How We Use Your Information</h3>
            <p className="text-muted-foreground mb-4">
              Your information is used to facilitate connections between vehicle owners and repair shops, process payments, send service notifications, and improve our platform.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">3. Information Sharing</h3>
            <p className="text-muted-foreground mb-4">
              We share your contact information with repair shops only when you explicitly choose to reveal it. We do not sell your personal data to third parties.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">4. Data Security</h3>
            <p className="text-muted-foreground mb-4">
              We implement industry-standard security measures to protect your data. However, no method of transmission over the internet is 100% secure.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">5. Your Rights</h3>
            <p className="text-muted-foreground mb-4">
              You have the right to access, correct, or delete your personal information. Contact us to exercise these rights.
            </p>

            <h3 className="text-lg font-semibold mt-6 mb-2">6. Contact Us</h3>
            <p className="text-muted-foreground mb-4">
              For privacy-related inquiries, please contact us at privacy@fiksup.com.
            </p>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Legal;
