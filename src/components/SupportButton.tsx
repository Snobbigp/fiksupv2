import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

const SupportButton = () => {
  return (
    <div className="fixed bottom-24 right-4 z-50">
      <Button
        variant="outline"
        size="sm"
        asChild
        className="bg-background/80 backdrop-blur-sm shadow-lg hover:shadow-xl transition-shadow"
      >
        <a href="mailto:support@fiksup.com">
          <Mail className="h-4 w-4 mr-2" />
          Support
        </a>
      </Button>
    </div>
  );
};

export default SupportButton;
