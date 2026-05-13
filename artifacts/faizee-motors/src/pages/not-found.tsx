import { Link } from "wouter";
import { Bike } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
          <Bike className="w-8 h-8 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Page Not Found</h1>
        <p className="text-muted-foreground text-sm mb-6">The page you are looking for does not exist.</p>
        <Link href="/" className="text-primary hover:underline text-sm">
          Go back home
        </Link>
      </div>
    </div>
  );
}
