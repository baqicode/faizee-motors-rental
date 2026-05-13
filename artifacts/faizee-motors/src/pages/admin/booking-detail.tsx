import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import {
  useGetMe, getGetMeQueryKey,
  useGetBooking, getGetBookingQueryKey,
  useUpdateBookingStatus,
  useUpdateBookingAssignment,
  useSendBookingEmail,
  getGetBookingsQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/AdminLayout";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle, XCircle, Loader2, FileText, Mail, ChevronLeft,
  User, Phone, MapPin, CreditCard, Bike, Calendar, DollarSign,
  PenLine, ExternalLink
} from "lucide-react";

export default function AdminBookingDetail() {
  const { id } = useParams<{ id: string }>();
  const bookingId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: me, isLoading: meLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const { data: booking, isLoading } = useGetBooking(bookingId, {
    query: { enabled: !!bookingId, queryKey: getGetBookingQueryKey(bookingId) },
  });

  const updateStatus = useUpdateBookingStatus();
  const updateAssignment = useUpdateBookingAssignment();
  const sendEmail = useSendBookingEmail();

  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [rentalAmount, setRentalAmount] = useState("");
  const [depositPaid, setDepositPaid] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [endDateTime, setEndDateTime] = useState("");

  useEffect(() => {
    if (!meLoading && !me) setLocation("/admin/login");
  }, [me, meLoading, setLocation]);

  useEffect(() => {
    if (booking) {
      setVehicleNumber(booking.vehicleNumber ?? "");
      setVehicleModel(booking.vehicleModel ?? "");
      setRentalAmount(booking.rentalAmount != null ? String(booking.rentalAmount) : "");
      setDepositPaid(booking.depositPaid != null ? String(booking.depositPaid) : "");
      setStartDateTime(booking.startDateTime ?? "");
      setEndDateTime(booking.endDateTime ?? "");
    }
  }, [booking]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetBookingQueryKey(bookingId) });
    queryClient.invalidateQueries({ queryKey: getGetBookingsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  const handleApprove = () => {
    updateStatus.mutate(
      { id: bookingId, data: { status: "approved" } },
      {
        onSuccess: () => { toast({ title: "Booking approved" }); invalidate(); },
        onError: () => toast({ title: "Failed to approve", variant: "destructive" }),
      }
    );
  };

  const handleReject = () => {
    updateStatus.mutate(
      { id: bookingId, data: { status: "rejected" } },
      {
        onSuccess: () => { toast({ title: "Booking rejected" }); invalidate(); },
        onError: () => toast({ title: "Failed to reject", variant: "destructive" }),
      }
    );
  };

  const handleSaveAssignment = () => {
    updateAssignment.mutate(
      {
        id: bookingId,
        data: {
          vehicleNumber: vehicleNumber || null,
          vehicleModel: vehicleModel || null,
          rentalAmount: rentalAmount ? Number(rentalAmount) : null,
          depositPaid: depositPaid ? Number(depositPaid) : null,
          startDateTime: startDateTime || null,
          endDateTime: endDateTime || null,
        },
      },
      {
        onSuccess: () => { toast({ title: "Assignment saved" }); invalidate(); },
        onError: () => toast({ title: "Failed to save", variant: "destructive" }),
      }
    );
  };

  const handleSendEmail = (type: "agreement" | "signed") => {
    sendEmail.mutate(
      { id: bookingId, data: { type } },
      {
        onSuccess: (res) => { toast({ title: res.message ?? "Email sent" }); invalidate(); },
        onError: () => toast({ title: "Failed to send email", variant: "destructive" }),
      }
    );
  };

  if (meLoading || isLoading) {
    return (
      <AdminLayout>
        <div className="p-6 flex items-center justify-center min-h-[200px]">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  if (!me) return null;

  if (!booking) {
    return (
      <AdminLayout>
        <div className="p-6 text-center">
          <p className="text-muted-foreground">Booking not found</p>
          <Button variant="outline" className="mt-4" onClick={() => setLocation("/admin/bookings")}>
            Back to Bookings
          </Button>
        </div>
      </AdminLayout>
    );
  }

  const isPending = booking.status === "pending";
  const isApproved = booking.status === "approved" || booking.status === "active";

  return (
    <AdminLayout>
      <div className="p-6 space-y-5 max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLocation("/admin/bookings")}
            data-testid="button-back"
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{booking.customerName}</h1>
              <StatusBadge status={booking.status} />
            </div>
            <p className="text-sm text-muted-foreground font-mono">{booking.bookingId}</p>
          </div>
        </div>

        {/* Approve / Reject */}
        {isPending && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="font-medium text-amber-800 text-sm">Awaiting Review</p>
              <p className="text-xs text-amber-700">Review the customer information and approve or reject this booking.</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Button
                size="sm"
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50"
                onClick={handleReject}
                disabled={updateStatus.isPending}
                data-testid="button-reject"
              >
                <XCircle className="w-3.5 h-3.5 mr-1" />
                Reject
              </Button>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700"
                onClick={handleApprove}
                disabled={updateStatus.isPending}
                data-testid="button-approve"
              >
                {updateStatus.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                ) : (
                  <CheckCircle className="w-3.5 h-3.5 mr-1" />
                )}
                Approve
              </Button>
            </div>
          </div>
        )}

        {/* Customer Info */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Customer Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <InfoItem icon={User} label="Full Name" value={booking.customerName} />
            <InfoItem icon={Phone} label="Phone" value={booking.customerPhone} />
            <InfoItem icon={Mail} label="Email" value={booking.customerEmail} />
            <InfoItem icon={CreditCard} label="IC Number" value={booking.icNumber} />
            <div className="sm:col-span-2">
              <InfoItem icon={MapPin} label="Address" value={booking.customerAddress} />
            </div>
          </div>
        </div>

        {/* Documents */}
        {(booking.drivingLicenseUrl || booking.icUrl) && (
          <div className="bg-card border border-card-border rounded-xl p-5">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Documents
            </h2>
            <div className="flex gap-3 flex-wrap">
              {booking.drivingLicenseUrl && (
                <a
                  href={booking.drivingLicenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="link-driving-license"
                  className="flex items-center gap-2 px-3 py-2 bg-muted rounded-lg text-sm hover:bg-accent transition-colors"
                >
                  <FileText className="w-4 h-4 text-primary" />
                  Driving License
                  <ExternalLink className="w-3 h-3 text-muted-foreground" />
                </a>
              )}
              {booking.icUrl && (
                <a
                  href={booking.icUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="link-ic"
                  className="flex items-center gap-2 px-3 py-2 bg-muted rounded-lg text-sm hover:bg-accent transition-colors"
                >
                  <FileText className="w-4 h-4 text-primary" />
                  Identity Card (IC)
                  <ExternalLink className="w-3 h-3 text-muted-foreground" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Vehicle Assignment */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Bike className="w-4 h-4 text-primary" />
            Vehicle & Rental Assignment
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="vehicleNumber">Vehicle Number</Label>
              <Input
                id="vehicleNumber"
                data-testid="input-vehicle-number"
                placeholder="e.g. ABC 1234"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vehicleModel">Vehicle Model</Label>
              <Input
                id="vehicleModel"
                data-testid="input-vehicle-model"
                placeholder="e.g. Honda Wave 125"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rentalAmount">Rental Amount (S$)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="rentalAmount"
                  data-testid="input-rental-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-9"
                  placeholder="0.00"
                  value={rentalAmount}
                  onChange={(e) => setRentalAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="depositPaid">Deposit Paid (S$)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="depositPaid"
                  data-testid="input-deposit-paid"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-9"
                  placeholder="0.00"
                  value={depositPaid}
                  onChange={(e) => setDepositPaid(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="startDateTime">Start Date & Time</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="startDateTime"
                  data-testid="input-start-datetime"
                  type="datetime-local"
                  className="pl-9"
                  value={startDateTime}
                  onChange={(e) => setStartDateTime(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDateTime">End Date & Time</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="endDateTime"
                  data-testid="input-end-datetime"
                  type="datetime-local"
                  className="pl-9"
                  value={endDateTime}
                  onChange={(e) => setEndDateTime(e.target.value)}
                />
              </div>
            </div>
          </div>
          <Button
            className="mt-4"
            onClick={handleSaveAssignment}
            disabled={updateAssignment.isPending}
            data-testid="button-save-assignment"
          >
            {updateAssignment.isPending ? (
              <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> Saving...</>
            ) : (
              "Save Assignment"
            )}
          </Button>
        </div>

        {/* PDF & Email Actions */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            PDF & Email Actions
          </h2>
          <div className="flex flex-wrap gap-3">
            <a
              href={`/api/bookings/${bookingId}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-download-pdf"
              className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-accent rounded-lg text-sm font-medium transition-colors"
            >
              <FileText className="w-4 h-4 text-primary" />
              View PDF Agreement
            </a>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSendEmail("agreement")}
              disabled={sendEmail.isPending || !isApproved}
              data-testid="button-send-agreement-email"
            >
              {sendEmail.isPending ? (
                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
              ) : (
                <Mail className="w-3.5 h-3.5 mr-1" />
              )}
              Send Agreement Email
              {booking.emailSent && <span className="ml-1 text-green-600 text-xs">(sent)</span>}
            </Button>

            {booking.signatureData && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSendEmail("signed")}
                disabled={sendEmail.isPending}
                data-testid="button-send-signed-email"
              >
                {sendEmail.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                ) : (
                  <Mail className="w-3.5 h-3.5 mr-1" />
                )}
                Send Signed Copy
                {booking.signedEmailSent && <span className="ml-1 text-green-600 text-xs">(sent)</span>}
              </Button>
            )}
          </div>

          {!isApproved && (
            <p className="text-xs text-muted-foreground mt-3">
              Approve the booking first before sending the agreement email.
            </p>
          )}

          {/* Signature status */}
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <PenLine className="w-4 h-4 text-muted-foreground" />
                <span className="text-foreground font-medium">Customer Signature</span>
              </div>
              {booking.signatureData ? (
                <span className="flex items-center gap-1 text-xs text-green-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Signed
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Not yet signed</span>
              )}
            </div>
            {!booking.signatureData && isApproved && (
              <p className="text-xs text-muted-foreground mt-2">
                Share this link with the customer to sign:{" "}
                <a
                  href={`/sign/${bookingId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-mono"
                  data-testid="link-signature-page"
                >
                  /sign/{bookingId}
                </a>
              </p>
            )}
            {booking.signatureData && (
              <div className="mt-3">
                <img
                  src={booking.signatureData}
                  alt="Customer signature"
                  className="max-h-20 border border-border rounded bg-white p-1"
                  data-testid="img-signature"
                />
              </div>
            )}
          </div>
        </div>

        {/* Timestamps */}
        <div className="text-xs text-muted-foreground pb-4">
          Created: {new Date(booking.createdAt).toLocaleString("en-MY")} &nbsp;•&nbsp;
          Updated: {new Date(booking.updatedAt).toLocaleString("en-MY")}
        </div>
      </div>
    </AdminLayout>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-foreground">{value}</p>
      </div>
    </div>
  );
}
