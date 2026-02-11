import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Users, 
  TrendingUp, 
  Clock, 
  DollarSign, 
  CheckCircle, 
  ArrowRight,
  Car,
  Wrench,
  Zap,
  Target,
  BarChart3,
  Shield
} from "lucide-react";
import Header from "@/components/Header";

const InvestorPitch = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header title={<>Investor Overview</>} />

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Hero Section */}
        <section className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Fiksup<span className="text-[0.5em] font-normal align-super">™</span>
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto mb-6">
            The two-sided marketplace connecting vehicle owners with local repair professionals—instantly.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <div className="bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium">
              $300B+ Auto Repair Market
            </div>
            <div className="bg-accent/10 text-accent-foreground px-4 py-2 rounded-full text-sm font-medium">
              280K+ Repair Shops in US
            </div>
            <div className="bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium">
              276M Registered Vehicles
            </div>
          </div>
        </section>

        {/* Problem Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">The Problem</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border-2 border-destructive/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center">
                    <Car className="h-6 w-6 text-destructive" />
                  </div>
                  <h3 className="text-xl font-semibold">For Vehicle Owners</h3>
                </div>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Clock className="h-5 w-5 mt-0.5 shrink-0 text-destructive" />
                    <span>Hours spent calling shops to find availability</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="h-5 w-5 mt-0.5 shrink-0 text-destructive" />
                    <span>Uncertainty about pricing and quality</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="h-5 w-5 mt-0.5 shrink-0 text-destructive" />
                    <span>Stress when repairs are urgent</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 border-destructive/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center">
                    <Wrench className="h-6 w-6 text-destructive" />
                  </div>
                  <h3 className="text-xl font-semibold">For Repair Shops</h3>
                </div>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <DollarSign className="h-5 w-5 mt-0.5 shrink-0 text-destructive" />
                    <span>Empty bays from cancellations cost money</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <DollarSign className="h-5 w-5 mt-0.5 shrink-0 text-destructive" />
                    <span>Jobs finishing early leave gaps</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <DollarSign className="h-5 w-5 mt-0.5 shrink-0 text-destructive" />
                    <span>Customer acquisition is expensive</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Solution Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">The Solution</h2>
          <div className="bg-gradient-hero rounded-2xl p-8 text-primary-foreground">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Instant Matching</h3>
                <p className="opacity-90">
                  Customers submit one request, receive responses from multiple verified shops
                </p>
              </div>
              <div>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Fill Empty Bays</h3>
                <p className="opacity-90">
                  Shops get notified of nearby customers needing service—same day or scheduled
                </p>
              </div>
              <div>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Trust & Transparency</h3>
                <p className="opacity-90">
                  Verified shops, customer ratings, and direct communication
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-4">
            {[
              { step: "1", title: "Submit Request", desc: "Customer describes repair needs in under 60 seconds" },
              { step: "2", title: "Notify Pros", desc: "Local verified repair pros receive the request instantly" },
              { step: "3", title: "Get Responses", desc: "Shops respond with availability and service details" },
              { step: "4", title: "Choose & Book", desc: "Customer selects based on ratings and fit" },
            ].map((item, index) => (
              <div key={index} className="relative">
                <Card>
                  <CardContent className="p-6 text-center">
                    <div className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-3 font-bold">
                      {item.step}
                    </div>
                    <h3 className="font-semibold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </CardContent>
                </Card>
                {index < 3 && (
                  <ArrowRight className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground z-10" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Value Props */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">Value Proposition</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border-2 border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold">Customer Benefits</h3>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                    <span>Save hours—submit once, get multiple responses</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                    <span>Compare shops on ratings and availability</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                    <span>Find trusted local pros—verified and reviewed</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                    <span>Urgent or scheduled—flexibility to fit your needs</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 border-accent/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
                    <Wrench className="h-6 w-6 text-accent-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold">Repair Pro Benefits</h3>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-accent-foreground" />
                    <span>Fill empty bays fast—reduce costly downtime</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-accent-foreground" />
                    <span>Low-cost customer acquisition channel</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-accent-foreground" />
                    <span>Build reputation through verified reviews</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-accent-foreground" />
                    <span>Grow your local customer base organically</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Market Opportunity */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">Market Opportunity</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="text-center">
              <CardContent className="p-6">
                <BarChart3 className="h-10 w-10 mx-auto mb-3 text-primary" />
                <div className="text-3xl font-bold text-primary mb-1">$300B+</div>
                <p className="text-muted-foreground">US Auto Repair Market</p>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-6">
                <Wrench className="h-10 w-10 mx-auto mb-3 text-primary" />
                <div className="text-3xl font-bold text-primary mb-1">280K+</div>
                <p className="text-muted-foreground">Repair Shops in US</p>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-6">
                <Car className="h-10 w-10 mx-auto mb-3 text-primary" />
                <div className="text-3xl font-bold text-primary mb-1">276M</div>
                <p className="text-muted-foreground">Registered Vehicles</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Business Model */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">Business Model</h2>
          <Card>
            <CardContent className="p-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Revenue Streams
                  </h3>
                  <ul className="space-y-3 text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <DollarSign className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                      <span><strong>Subscription fees</strong> from verified Partner Pro's</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <DollarSign className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                      <span><strong>Premium placement</strong> for featured listings</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <DollarSign className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                      <span><strong>Transaction fees</strong> on payments processed</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    Competitive Advantages
                  </h3>
                  <ul className="space-y-3 text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                      <span><strong>Two-sided network effects</strong>—more shops attract customers, and vice versa</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                      <span><strong>Local focus</strong>—deep market penetration in target areas</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
                      <span><strong>Trust infrastructure</strong>—verified reviews and ratings</span>
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* CTA */}
        <section className="text-center bg-gradient-hero rounded-2xl p-8 text-primary-foreground">
          <h2 className="text-3xl font-bold mb-4">Ready to Learn More?</h2>
          <p className="text-lg opacity-90 mb-6 max-w-2xl mx-auto">
            Fiksup is transforming how vehicle owners and repair professionals connect. 
            Join us in building the future of automotive service.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button asChild size="lg" variant="secondary">
              <Link to="/submit">See It In Action</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-transparent border-white text-white hover:bg-white/10">
              <a href="mailto:investors@fiksup.com">Contact Us</a>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default InvestorPitch;
