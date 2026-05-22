import { Menu, Shield, Beer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "react-router-dom";
import { useUserRole } from "@/hooks/useUserRole";
import { DatestampPill } from "./DatestampPill";

export function Header() {
  const { isAdmin } = useUserRole();

  return (
    <header className="sticky top-0 z-50 w-full bg-sidebar border-b border-white/[0.07]">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-3">
          <DatestampPill>Halifax Now · Patios</DatestampPill>
          <span className="font-display italic font-black text-xl text-foreground leading-none">
            PatioPro<span className="text-primary">.</span>
          </span>
        </Link>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-foreground hover:bg-white/10">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 bg-sidebar border-l border-white/[0.07]">
            <nav className="flex flex-col gap-4 mt-8">
              <Link
                to="/"
                className="font-display italic font-black text-2xl hover:text-primary transition-colors"
              >
                Find Patios
              </Link>
              <Link
                to="/happy-hours"
                className="flex items-center gap-2 font-display italic font-black text-2xl hover:text-primary transition-colors"
              >
                <Beer className="h-5 w-5" />
                Happy Hours
              </Link>
              <Link
                to="/report"
                className="font-display italic font-black text-2xl hover:text-primary transition-colors"
              >
                Submit a Report
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center gap-2 font-display italic font-black text-2xl hover:text-primary transition-colors"
                >
                  <Shield className="h-5 w-5" />
                  Admin
                </Link>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
