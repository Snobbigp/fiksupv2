import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

const FloatingVideoButton = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleWatchVideo = () => {
    setIsPlaying(true);
  };

  const handleCloseVideo = () => {
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <>
      {/* Floating Watch Video Button */}
      <Button
        onClick={handleWatchVideo}
        className="fixed bottom-24 left-4 z-40 rounded-full shadow-lg gap-2 bg-accent hover:bg-accent/90 text-accent-foreground px-4 py-2 animate-fade-in"
        size="sm"
      >
        <Play className="h-4 w-4" />
        <span className="hidden sm:inline">Watch Video</span>
      </Button>

      {/* Video Player Modal */}
      <Dialog open={isPlaying} onOpenChange={(open) => !open && handleCloseVideo()}>
        <DialogContent className="sm:max-w-3xl p-0 overflow-hidden">
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full"
              onClick={handleCloseVideo}
            >
              <X className="h-5 w-5" />
            </Button>
            <video
              ref={videoRef}
              className="w-full aspect-video"
              controls
              autoPlay
              src="/videos/fiksup-explainer.mp4"
            >
              Your browser does not support the video tag.
            </video>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FloatingVideoButton;
