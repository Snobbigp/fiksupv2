import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu, Home, User, LogIn, LogOut, Info, HelpCircle, Scale, Store, Shield, Lock } from "lucide-react";
import headerLogo from "@/assets/fiksup-header-logo.png";

interface HeaderProps {
  variant?: "transparent" | "solid";
  title?: React.ReactNode;
  showBackButton?: boolean;
}

const Header = ({ variant = "solid", title, showBackButton = false }: HeaderProps) => {
  const navigate = useNavigate();
  const { user, signOut, loading } = useAuth();

  const handleDashboardClick = () => {
    if (user) {
      navigate("/dashboard");
    } else {
      navigate("/auth");
    }
  };

  const isTransparent = variant === "transparent";

  return (
    <header className={`${isTransparent ? "absolute top-0 left-0 right-0 z-20" : "border-b bg-background"} p-4 sm:p-6`}>
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className={isTransparent 
                  ? "text-primary-foreground hover:bg-primary-foreground/10" 
                  : "hover:bg-muted"
                }
              >
                <Menu className="h-6 w-6 sm:h-7 sm:w-7" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem asChild>
                <Link to="/" className="flex items-center gap-2 cursor-pointer">
                  <Home className="h-4 w-4" />
                  Home
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDashboardClick} className="flex items-center gap-2 cursor-pointer">
                <User className="h-4 w-4" />
                My Dashboard
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/about" className="flex items-center gap-2 cursor-pointer">
                  <Info className="h-4 w-4" />
                  About Fiksup<span className="text-[0.5em] font-normal align-super">™</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/partner-shops" className="flex items-center gap-2 cursor-pointer">
                  <Store className="h-4 w-4" />
                  Partner Pro's
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/faq" className="flex items-center gap-2 cursor-pointer">
                  <HelpCircle className="h-4 w-4" />
                  FAQ
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/legal" className="flex items-center gap-2 cursor-pointer">
                  <Scale className="h-4 w-4" />
                  Legal
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/account-manager-login" className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                  <Shield className="h-4 w-4" />
                  Account Manager
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/admin-login" className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                  <Lock className="h-4 w-4" />
                  Admin
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Link to="/" className="overflow-hidden rounded-lg h-14 sm:h-16 md:h-20 w-32 sm:w-36 md:w-44 flex items-center justify-center">
            <img 
              src={headerLogo} 
              alt="Fiksup Logo" 
              className="h-[160%] w-auto max-w-none"
            />
          </Link>
          {title && (
            <h1 className={`font-bold text-xl sm:text-2xl ${isTransparent ? "text-primary-foreground" : ""}`}>
              {title}
            </h1>
          )}
        </div>
        
        <div className="flex items-center gap-2 sm:gap-3">
          {loading ? null : user ? (
            <>
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                className={isTransparent 
                  ? "text-primary-foreground hover:bg-primary-foreground/10 px-3 sm:px-4" 
                  : "px-3 sm:px-4"
                }
              >
                <User className="h-4 w-4 mr-2" />
                <span className="text-sm sm:text-base hidden sm:inline">Dashboard</span>
              </Button>
              <Button
                variant="ghost"
                onClick={() => signOut()}
                className={isTransparent 
                  ? "text-primary-foreground hover:bg-primary-foreground/10 px-3 sm:px-4" 
                  : "px-3 sm:px-4"
                }
              >
                <LogOut className="h-4 w-4 mr-2" />
                <span className="text-sm sm:text-base hidden sm:inline">Sign Out</span>
              </Button>
            </>
          ) : (
            <Button
              onClick={() => navigate('/auth')}
              className={isTransparent 
                ? "bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border border-primary-foreground/30 px-4 sm:px-6"
                : "px-4 sm:px-6"
              }
            >
              <LogIn className="h-4 w-4 mr-2" />
              <span className="text-sm sm:text-base font-semibold">Sign In</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
