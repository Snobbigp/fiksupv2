import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download } from "lucide-react";
import Header from "@/components/Header";

const images = [
  {
    name: "Marketing Hero",
    filename: "fiksup-marketing-hero.jpg",
    description: "Customer-mechanic interaction showcasing the Fiksup connection"
  },
  {
    name: "App Showcase",
    filename: "fiksup-app-showcase.jpg",
    description: "Smartphone displaying the Fiksup app interface"
  },
  {
    name: "Network Visual",
    filename: "fiksup-network-visual.jpg",
    description: "Abstract visualization of the two-sided marketplace"
  }
];

const MediaAssets = () => {
  const handleDownload = (filename: string) => {
    const link = document.createElement('a');
    link.href = `/images/${filename}`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header title={<>Media Assets</>} />

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <p className="text-muted-foreground text-center mb-8">
          Download promotional images for marketing and investor materials.
        </p>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {images.map((image) => (
            <Card key={image.filename} className="overflow-hidden">
              <div className="aspect-video relative">
                <img
                  src={`/images/${image.filename}`}
                  alt={image.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-1">{image.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">{image.description}</p>
                <Button 
                  onClick={() => handleDownload(image.filename)}
                  className="w-full"
                  size="sm"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
};

export default MediaAssets;
