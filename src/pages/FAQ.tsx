import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Header from "@/components/Header";

const FAQ = () => {
  const brandName = "Fiksup";
  const tm = "™";
  
  const faqs = [
    {
      question: `How does ${brandName}${tm} work?`,
      answer: "Simply submit a repair request with your vehicle details and service needs. Local repair shops in your area will see your request and can contact you directly with quotes and availability."
    },
    {
      question: `Is ${brandName}${tm} free for vehicle owners?`,
      answer: "Yes! Submitting repair requests is completely free for vehicle owners. There are no hidden fees or charges to use our platform."
    },
    {
      question: "How do I know the repair shops are trustworthy?",
      answer: "All repair shops on our platform are verified businesses. You can also communicate directly with shops before committing to any service."
    },
    {
      question: "What types of services can I request?",
      answer: "You can request any automotive service including oil changes, brake repair, engine diagnostics, tire services, transmission work, and more."
    },
    {
      question: "How quickly will I hear from repair shops?",
      answer: "Most requests receive responses within 24 hours, though this can vary based on your location and the type of service needed."
    },
    {
      question: "Can I choose which shop to work with?",
      answer: "Absolutely! You're in complete control. Compare quotes, ask questions, and choose the shop that best fits your needs and budget."
    },
    {
      question: "What if I'm not satisfied with a repair shop?",
      answer: "We encourage open communication between customers and shops. If you have concerns, reach out to the shop directly. You can also contact our support team for assistance."
    },
    {
      question: `How do repair shops join ${brandName}${tm}?`,
      answer: "Repair shops can sign up for a subscription to access customer requests in their area. Visit our 'For Repair Shops' section to learn more about pricing and features."
    },
    {
      question: "Is my personal information secure?",
      answer: "Yes. We take privacy seriously. Your contact information is only shared with repair shops when you reveal it, and we never sell your data to third parties."
    },
    {
      question: `What areas does ${brandName}${tm} serve?`,
      answer: `${brandName}${tm} is available nationwide. When you submit a request, you can specify your preferred service radius to connect with shops near you.`
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header title="Frequently Asked Questions" />

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <p className="text-muted-foreground mb-8 text-center">
          Find answers to common questions about using Fiksup<span className="text-[0.5em] font-normal align-super">™</span>.
        </p>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, index) => (
            <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-4">
              <AccordionTrigger className="text-left font-medium">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-12 text-center p-6 bg-muted/50 rounded-lg">
          <h3 className="font-semibold mb-2">Still have questions?</h3>
          <p className="text-muted-foreground text-sm mb-4">
            We're here to help. Reach out to our support team.
          </p>
          <Button variant="outline" asChild>
            <a href="mailto:support@fiksup.com">Contact Support</a>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default FAQ;
