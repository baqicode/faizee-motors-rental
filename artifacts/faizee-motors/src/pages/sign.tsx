import { useRef, useState, useEffect } from "react";
import { useParams } from "wouter";
import {
  useGetBooking,
  getGetBookingQueryKey,
  useSubmitSignature,
  useGetBookings,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Bike, CheckCircle, Loader2, RotateCcw, PenLine } from "lucide-react";

export default function SignPage() {
  const { id } = useParams<{ id: string }>();
  const bookingId = Number(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const { data: booking, isLoading } = useGetBooking(bookingId, {
    query: { enabled: !!bookingId, queryKey: getGetBookingQueryKey(bookingId) },
  });

  const submitSignature = useSubmitSignature();

  useEffect(() => {
    if (booking?.signatureData) setSubmitted(true);
  }, [booking]);

  const getPos = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      const t = e.touches[0]!;
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setIsDrawing(true);
    setHasSigned(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  const handleSubmit = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasSigned) {
      toast({ title: "Please sign first", description: "Draw your signature in the box above.", variant: "destructive" });
      return;
    }
    const signatureData = canvas.toDataURL("image/png");
    submitSignature.mutate(
      { id: bookingId, data: { signatureData } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBookingQueryKey(bookingId) });
          setSubmitted(true);
        },
        onError: () => {
          toast({ title: "Submission failed", description: "Could not submit your signature. Please try again.", variant: "destructive" });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-foreground mb-2">Booking Not Found</h1>
          <p className="text-muted-foreground text-sm">This booking link is invalid or has expired.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Signature Submitted!</h1>
          <p className="text-muted-foreground text-sm mb-4">
            Thank you, {booking.customerName}. Your rental agreement has been signed successfully.
          </p>
          <div className="bg-muted rounded-xl p-4">
            <p className="text-xs text-muted-foreground">Booking Reference</p>
            <p className="font-bold text-foreground">{booking.bookingId}</p>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            A signed copy will be emailed to {booking.customerEmail}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-sidebar text-white">
        <div className="max-w-lg mx-auto px-4 py-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <Bike className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold">Faizee Motors</h1>
            <p className="text-xs text-white/50">Rental Agreement Signature</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
        {/* Booking summary */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="font-semibold text-foreground mb-3">Rental Summary</h2>
          <div className="space-y-2 text-sm">
            <Row label="Booking ID" value={booking.bookingId} />
            <Row label="Customer" value={booking.customerName} />
            <Row label="IC Number" value={booking.icNumber} />
            {booking.vehicleModel && <Row label="Vehicle" value={`${booking.vehicleModel} (${booking.vehicleNumber})`} />}
            {booking.startDateTime && <Row label="Start" value={booking.startDateTime} />}
            {booking.endDateTime && <Row label="End" value={booking.endDateTime} />}
            {booking.rentalAmount != null && (
              <Row label="Rental Amount" value={`RM ${Number(booking.rentalAmount).toFixed(2)}`} />
            )}
            {booking.depositPaid != null && (
              <Row label="Deposit Paid" value={`RM ${Number(booking.depositPaid).toFixed(2)}`} />
            )}
          </div>
        </div>

        {/* PDF link */}
        <div className="bg-accent border border-accent-border rounded-xl p-4">
          <p className="text-sm text-accent-foreground font-medium mb-2">Rental Agreement</p>
          <p className="text-xs text-muted-foreground mb-3">
            Please read the rental agreement before signing. By signing below, you agree to all terms and conditions.
          </p>
          <a
            href={`/api/bookings/${bookingId}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            View Rental Agreement PDF
          </a>
        </div>

        {/* Signature pad */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <PenLine className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground text-sm">Your Signature</h3>
            </div>
            <button
              onClick={clearCanvas}
              data-testid="button-clear-signature"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          </div>

          <div className="relative border-2 border-dashed border-border rounded-lg overflow-hidden touch-none">
            <canvas
              ref={canvasRef}
              width={500}
              height={180}
              className="w-full bg-white cursor-crosshair"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              data-testid="canvas-signature"
            />
            {!hasSigned && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-muted-foreground text-sm">Sign here</p>
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-2">Sign using your finger (mobile) or mouse (desktop)</p>
        </div>

        <Button
          onClick={handleSubmit}
          size="lg"
          className="w-full"
          disabled={!hasSigned || submitSignature.isPending}
          data-testid="button-submit-signature"
        >
          {submitSignature.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Submitting...
            </>
          ) : (
            "Submit Signature"
          )}
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground flex-shrink-0">{label}</span>
      <span className="text-foreground font-medium text-right">{value}</span>
    </div>
  );
}
