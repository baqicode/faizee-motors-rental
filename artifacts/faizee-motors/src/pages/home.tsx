import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateBooking } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Upload, Camera, Bike, FileText, User, Phone, Mail, MapPin, CreditCard, Loader2 } from "lucide-react";

const schema = z.object({
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  customerPhone: z.string().min(10, "Enter a valid phone number"),
  customerEmail: z.string().email("Enter a valid email address"),
  customerAddress: z.string().min(10, "Please enter your full address"),
  icNumber: z.string().min(12, "IC number must be at least 12 characters"),
});

type FormData = z.infer<typeof schema>;

type UploadedFile = { url: string; name: string } | null;

export default function HomePage() {
  const { toast } = useToast();
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(null);
  const [drivingLicense, setDrivingLicense] = useState<UploadedFile>(null);
  const [icFile, setIcFile] = useState<UploadedFile>(null);
  const [uploadingDL, setUploadingDL] = useState(false);
  const [uploadingIC, setUploadingIC] = useState(false);

  const dlFileRef = useRef<HTMLInputElement>(null);
  const dlCamRef = useRef<HTMLInputElement>(null);
  const icFileRef = useRef<HTMLInputElement>(null);
  const icCamRef = useRef<HTMLInputElement>(null);

  const createBooking = useCreateBooking();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      customerAddress: "",
      icNumber: "",
    },
  });

  const handleFileUpload = async (
    file: File,
    setter: (v: UploadedFile) => void,
    setLoading: (v: boolean) => void
  ) => {
    if (!file || file.size === 0) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/uploads/file", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "Upload failed");
      }

      const result = (await res.json()) as { url: string; fileName: string };
      setter({ url: result.url, name: result.fileName });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (data: FormData) => {
    createBooking.mutate(
      {
        data: {
          ...data,
          drivingLicenseUrl: drivingLicense?.url ?? null,
          icUrl: icFile?.url ?? null,
        },
      },
      {
        onSuccess: (booking) => {
          setSubmittedBookingId(booking.bookingId);
        },
        onError: () => {
          toast({ title: "Submission failed", description: "Could not submit your booking. Please try again.", variant: "destructive" });
        },
      }
    );
  };

  if (submittedBookingId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Booking Submitted!</h1>
          <p className="text-muted-foreground mb-6">
            Your rental booking has been received. Our team will review your application and contact you shortly.
          </p>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <p className="text-sm text-amber-700 font-medium mb-1">Your Booking ID</p>
            <p className="text-2xl font-bold text-amber-800" data-testid="text-booking-id">{submittedBookingId}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Save this Booking ID for reference. You will receive an email once your booking is approved.
          </p>
          <Button
            className="mt-6 w-full"
            variant="outline"
            onClick={() => {
              setSubmittedBookingId(null);
              form.reset();
              setDrivingLicense(null);
              setIcFile(null);
            }}
          >
            Submit Another Booking
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-sidebar text-white">
        <div className="max-w-2xl mx-auto px-4 py-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <Bike className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Faizee Motors</h1>
            <p className="text-xs text-white/60 leading-tight">Motorcycle Rental</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Rental Booking Form</h2>
          <p className="text-muted-foreground text-sm">
            Fill in your details below to apply for a motorcycle rental. Our team will review and contact you within 24 hours.
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Personal Information */}
          <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              Personal Information
            </h3>

            <div className="space-y-2">
              <Label htmlFor="customerName">Full Name <span className="text-destructive">*</span></Label>
              <Input
                id="customerName"
                data-testid="input-customer-name"
                placeholder="As per IC"
                {...form.register("customerName")}
              />
              {form.formState.errors.customerName && (
                <p className="text-destructive text-xs">{form.formState.errors.customerName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customerPhone">Phone Number <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="customerPhone"
                    data-testid="input-customer-phone"
                    className="pl-9"
                    placeholder="01X-XXXXXXXX"
                    {...form.register("customerPhone")}
                  />
                </div>
                {form.formState.errors.customerPhone && (
                  <p className="text-destructive text-xs">{form.formState.errors.customerPhone.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="customerEmail">Email Address <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="customerEmail"
                    data-testid="input-customer-email"
                    className="pl-9"
                    type="email"
                    placeholder="you@email.com"
                    {...form.register("customerEmail")}
                  />
                </div>
                {form.formState.errors.customerEmail && (
                  <p className="text-destructive text-xs">{form.formState.errors.customerEmail.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerAddress">Full Address <span className="text-destructive">*</span></Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Textarea
                  id="customerAddress"
                  data-testid="input-customer-address"
                  className="pl-9 resize-none"
                  placeholder="No. XX, Jalan ..., Taman ..., Postcode, City, State"
                  rows={2}
                  {...form.register("customerAddress")}
                />
              </div>
              {form.formState.errors.customerAddress && (
                <p className="text-destructive text-xs">{form.formState.errors.customerAddress.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="icNumber">IC Number <span className="text-destructive">*</span></Label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="icNumber"
                  data-testid="input-ic-number"
                  className="pl-9"
                  placeholder="XXXXXX-XX-XXXX"
                  {...form.register("icNumber")}
                />
              </div>
              {form.formState.errors.icNumber && (
                <p className="text-destructive text-xs">{form.formState.errors.icNumber.message}</p>
              )}
            </div>
          </div>

          {/* Document Uploads */}
          <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Document Uploads
            </h3>
            <p className="text-xs text-muted-foreground">Upload photos of your documents. You can use your camera or select from your gallery.</p>

            {/* Driving License Upload */}
            <FileUploadField
              label="Driving License"
              value={drivingLicense}
              loading={uploadingDL}
              fileRef={dlFileRef}
              camRef={dlCamRef}
              onFileChange={(file) => handleFileUpload(file, setDrivingLicense, setUploadingDL)}
              testId="driving-license"
            />

            {/* IC Upload */}
            <FileUploadField
              label="Identity Card (IC)"
              value={icFile}
              loading={uploadingIC}
              fileRef={icFileRef}
              camRef={icCamRef}
              onFileChange={(file) => handleFileUpload(file, setIcFile, setUploadingIC)}
              testId="ic"
            />
          </div>

          {/* Submit */}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={createBooking.isPending}
            data-testid="button-submit"
          >
            {createBooking.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Booking"
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            By submitting this form, you agree to our rental terms and conditions.
          </p>
        </form>
      </div>
    </div>
  );
}

function FileUploadField({
  label,
  value,
  loading,
  fileRef,
  camRef,
  onFileChange,
  testId,
}: {
  label: string;
  value: UploadedFile;
  loading: boolean;
  fileRef: React.RefObject<HTMLInputElement | null>;
  camRef: React.RefObject<HTMLInputElement | null>;
  onFileChange: (f: File) => void;
  testId: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {value ? (
        <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          <span className="text-sm text-green-700 truncate">{value.name}</span>
          <button
            type="button"
            onClick={() => onFileChange(new File([], ""))}
            className="ml-auto text-xs text-muted-foreground hover:text-foreground"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            data-testid={`button-${testId}-camera`}
            onClick={() => camRef.current?.click()}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 border-2 border-dashed border-border rounded-lg text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            Camera
          </button>
          <button
            type="button"
            data-testid={`button-${testId}-file`}
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 border-2 border-dashed border-border rounded-lg text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Upload File
          </button>
        </div>
      )}
      <input
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileChange(f); }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileChange(f); }}
      />
    </div>
  );
}
