import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Users, Target, Heart } from "lucide-react";
import Header from "@/components/Header";

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header title={<>About Fiksup<span className="text-[0.5em] font-normal align-super">™</span></>} />

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-4">Our Mission</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Fiksup<span className="text-[0.5em] font-normal align-super">™</span> was created to bridge the gap between vehicle owners and trusted local repair shops. 
            We believe finding reliable auto repair shouldn't be stressful or time-consuming.
          </p>
        </section>

        <section className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="text-center p-6 rounded-lg bg-muted/50">
            <div className="mx-auto w-12 h-12 bg-primary rounded-full flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-primary-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Community First</h3>
            <p className="text-muted-foreground text-sm">
              We connect local repair shops with customers in their community, supporting local businesses.
            </p>
          </div>

          <div className="text-center p-6 rounded-lg bg-muted/50">
            <div className="mx-auto w-12 h-12 bg-accent rounded-full flex items-center justify-center mb-4">
              <Target className="h-6 w-6 text-accent-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Transparency</h3>
            <p className="text-muted-foreground text-sm">
              Get competitive bids and compare services side-by-side to make informed decisions.
            </p>
          </div>

          <div className="text-center p-6 rounded-lg bg-muted/50">
            <div className="mx-auto w-12 h-12 bg-primary rounded-full flex items-center justify-center mb-4">
              <Heart className="h-6 w-6 text-primary-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Trust</h3>
            <p className="text-muted-foreground text-sm">
              We verify repair shops and facilitate direct communication for peace of mind.
            </p>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4">How It Started</h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Fiksup<span className="text-[0.5em] font-normal align-super">™</span> was born from a simple frustration: finding a shop to do repairs that matches the customer's needs with repair bay availability. We've all been there—searching online, reading mixed reviews, and hoping for the best.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Our platform empowers vehicle owners to describe their needs and receive personalized attention from 
            local shops eager to earn their business. It's a win-win: customers get competitive pricing and 
            quality service, while repair shops grow their customer base.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4">How Fiksup<span className="text-[0.5em] font-normal align-super">™</span> Helps Repair Shops</h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Repair shops have jobs that finish faster than expected. Sometimes a customer cancels. There are many times where a bay that had been committed to a job is now empty.
          </p>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Shop owners know that bay time is valuable. An empty bay costs the business money.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Fiksup<span className="text-[0.5em] font-normal align-super">™</span> helps shops connect with customers that need work done as soon as that day or scheduled. Fiksup<span className="text-[0.5em] font-normal align-super">™</span> helps keep bays filled and reduces the down time.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4">How Fiksup<span className="text-[0.5em] font-normal align-super">™</span> Helps Customers</h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Did you just find out during your annual inspection your car failed and now you need a shop to perform the work ASAP? Who do you call?
          </p>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Fiksup<span className="text-[0.5em] font-normal align-super">™</span> connects you with repair professionals in your area that have the time and availability you need without you having to make repeated calls. Fiksup<span className="text-[0.5em] font-normal align-super">™</span> reduces your frustration and saves you time.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            In less than a minute you can share your information, what you need, and when you need the work performed to a network of shops in your area. When you need your transportation fixed, you need Fiksup<span className="text-[0.5em] font-normal align-super">™</span>.
          </p>
        </section>

        <div className="text-center mb-12">
          <Button asChild size="lg">
            <Link to="/submit">Get Started</Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default About;
