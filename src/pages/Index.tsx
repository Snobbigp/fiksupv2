import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Wrench, Search, MessageCircle, MapPin, Clock, Shield } from "lucide-react";
import Header from "@/components/Header";
import FloatingVideoButton from "@/components/FloatingVideoButton";
import heroImage from "@/assets/hero-automotive.jpg";

const Index = () => {
  const navigate = useNavigate();
  const { user, roles, signOut, loading } = useAuth();

  const isRepairShop = roles.includes('repair_shop');

  return (
    <div className="min-h-screen bg-background">
      <Header variant="transparent" />

      {/* Hero Section */}
      <section className="relative min-h-[500px] sm:min-h-[550px] md:h-[600px] flex items-center justify-center overflow-hidden pt-16 pb-8 sm:py-0">
        <div className="absolute inset-0 z-0">
          <img
            src={heroImage}
            alt="Professional automotive repair shop"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-primary/70" />
        </div>
        
        <div className="container mx-auto px-4 z-10 text-center text-primary-foreground">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6 leading-tight">
            Get Connected with a Repair Pro Now
          </h1>
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl mb-6 sm:mb-8 max-w-3xl mx-auto opacity-95 px-2">
            Submit your maintenance needs and get competitive bids from trusted repair shops in your area with Fiksup<span className="text-[0.5em] font-normal align-super">™</span>
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 justify-center px-4 sm:px-0">
            <Button
              size="lg"
              onClick={() => navigate("/submit")}
              className="bg-gradient-accent hover:opacity-90 transition-opacity text-base sm:text-lg px-6 py-5 sm:px-8 sm:py-6 w-full sm:w-auto"
            >
              <Wrench className="mr-2 h-5 w-5" />
              Submit a Request
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => isRepairShop ? navigate("/pricing") : navigate("/auth?tab=signup&role=repair_shop")}
              className="bg-background/10 backdrop-blur-sm border-primary-foreground text-primary-foreground hover:bg-background/20 text-base sm:text-lg px-6 py-5 sm:px-8 sm:py-6 w-full sm:w-auto"
            >
              <Search className="mr-2 h-5 w-5" />
              For Repair Shops
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 sm:py-16 md:py-20 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">How Fiksup<span className="text-[0.5em] font-normal align-super">™</span> Works</h2>
            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto px-2">
              Fiksup<span className="text-[0.5em] font-normal align-super">™</span> makes it easy to find the right repair shop for your vehicle's needs
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
            <Card className="shadow-card hover:shadow-elevated transition-shadow">
              <CardHeader className="p-4 sm:p-6">
                <div className="mb-3 sm:mb-4 p-2.5 sm:p-3 bg-gradient-hero rounded-lg w-fit">
                  <Wrench className="h-6 w-6 sm:h-8 sm:w-8 text-primary-foreground" />
                </div>
                <CardTitle className="text-lg sm:text-xl">Submit Your Request</CardTitle>
                <CardDescription className="text-sm sm:text-base">
                  Tell us what service you need, provide your vehicle details, and set your location
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="shadow-card hover:shadow-elevated transition-shadow">
              <CardHeader className="p-4 sm:p-6">
                <div className="mb-3 sm:mb-4 p-2.5 sm:p-3 bg-gradient-accent rounded-lg w-fit">
                  <Search className="h-6 w-6 sm:h-8 sm:w-8 text-accent-foreground" />
                </div>
                <CardTitle className="text-lg sm:text-xl">Shops Review</CardTitle>
                <CardDescription className="text-sm sm:text-base">
                  Local repair shops in your chosen area radius will see your request and can contact you
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="shadow-card hover:shadow-elevated transition-shadow">
              <CardHeader className="p-4 sm:p-6">
                <div className="mb-3 sm:mb-4 p-2.5 sm:p-3 bg-gradient-hero rounded-lg w-fit">
                  <MessageCircle className="h-6 w-6 sm:h-8 sm:w-8 text-primary-foreground" />
                </div>
                <CardTitle className="text-lg sm:text-xl">Compare & Choose</CardTitle>
                <CardDescription className="text-sm sm:text-base">
                  Review bids, compare prices and reviews, then choose the best shop for your needs
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">Why Choose Fiksup<span className="text-[0.5em] font-normal align-super">™</span></h2>
            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto px-2">
              The smart way to connect with automotive repair professionals
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <Card className="shadow-card">
              <CardContent className="pt-5 sm:pt-6 px-4 sm:px-6">
                <MapPin className="h-8 w-8 sm:h-10 sm:w-10 text-primary mb-3 sm:mb-4" />
                <h3 className="font-semibold text-base sm:text-lg mb-2">Location-Based Matching</h3>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Find repair shops within your preferred distance, ensuring convenience and quick service
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="pt-5 sm:pt-6 px-4 sm:px-6">
                <Clock className="h-8 w-8 sm:h-10 sm:w-10 text-accent mb-3 sm:mb-4" />
                <h3 className="font-semibold text-base sm:text-lg mb-2">Quick Responses</h3>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Get multiple bids quickly from shops eager to earn your business
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-card sm:col-span-2 lg:col-span-1">
              <CardContent className="pt-5 sm:pt-6 px-4 sm:px-6">
                <Shield className="h-8 w-8 sm:h-10 sm:w-10 text-primary mb-3 sm:mb-4" />
                <h3 className="font-semibold text-base sm:text-lg mb-2">Transparent Pricing</h3>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Compare quotes and services side-by-side to make an informed decision
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-gradient-hero text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-base sm:text-lg md:text-xl mb-6 sm:mb-8 max-w-2xl mx-auto opacity-95 px-2">
            Whether you need service or want to grow your shop's business, Fiksup<span className="text-[0.5em] font-normal align-super">™</span> is here to help
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 justify-center px-4 sm:px-0">
            <Button
              size="lg"
              onClick={() => navigate("/submit")}
              className="bg-gradient-accent hover:opacity-90 transition-opacity text-base sm:text-lg px-6 py-5 sm:px-8 sm:py-6 w-full sm:w-auto"
            >
              I Need Service
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => isRepairShop ? navigate("/pricing") : navigate("/auth?tab=signup&role=repair_shop")}
              className="bg-primary-foreground/10 backdrop-blur-sm border-primary-foreground text-primary-foreground hover:bg-primary-foreground/20 text-base sm:text-lg px-6 py-5 sm:px-8 sm:py-6 w-full sm:w-auto"
            >
              I'm a Repair Shop
            </Button>
          </div>
        </div>
      </section>

      <FloatingVideoButton />
    </div>
  );
};

export default Index;
