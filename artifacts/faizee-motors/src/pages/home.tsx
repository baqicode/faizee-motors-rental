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
import {
  CheckCircle, Upload, Camera, Bike, FileText, User,
  Phone, Mail, MapPin, CreditCard, Loader2, X, ImageIcon,
} from "lucide-react";

const NRIC_REGEX = /^[STFGM]\d{7}[A-Z]$/;
const SG_PHONE_REGEX = /^\+65\d{8}$/;

const schema = z.object({
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  customerPhone: z
    .string()
    .regex(SG_PHONE_REGEX, "Must be a Singapore number starting with +65 followed by 8 digits (e.g. +6591234567)"),
  customerEmail: z.string().email("Enter a valid email address"),
  customerAddress: z.string().min(10, "Please enter your full address"),
  icNumber: z
    .string()
    .length(9, "NRIC must be exactly 9 characters")
    .regex(NRIC_REGEX, "Invalid NRIC format — must be 1 letter + 7 digits + 1 letter (e.g. S1234567D)"),
});

type FormData = z.infer<typeof schema>;

type UploadedFile = { url: string; name: string; preview: string };

const MAX_FILES = 2;
const MAX_SIZE_MB = 5;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];

export default function HomePage() {
  const { toast } = useToast();
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(null);
  const [dlFiles, setDlFiles] = useState<UploadedFile[]>([]);
  const [icFiles, setIcFiles] = useState<UploadedFile[]>([]);
  const [uploadingDL, setUploadingDL] = useState(false);
  const [uploadingIC, setUploadingIC] = useState(false);

  const dlFileRef = useRef<HTMLInputElement>(null);
  const dlCamRef = useRef<HTMLInputElement>(null);
  const icFileRef = useRef<HTMLInputElement>(null);
  const icCamRef = useRef<HTMLInputElement>(null);

  const createBooking = useCreateBooking();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      customerName: "",
      customerPhone: "+65",
      customerEmail: "",
      customerAddress: "",
      icNumber: "",
    },
  });

  const validateAndUpload = async (
    file: File,
    currentFiles: UploadedFile[],
    setter: (v: UploadedFile[]) => void,
    setLoading: (v: boolean) => void
  ) => {
    if (!file || file.size === 0) return;

    if (currentFiles.length >= MAX_FILES) {
      toast({
        title: "Maximum files reached",
        description: `You can only upload up to ${MAX_FILES} images per document.`,
        variant: "destructive",
      });
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Only JPG and PNG images are accepted.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      toast({
        title: "File too large",
        description: `Maximum file size is ${MAX_SIZE_MB}MB. Your file is ${(file.size / 1024 / 1024).toFixed(1)}MB.`,
        variant: "destructive",
      });
      return;
    }

    const preview = URL.createObjectURL(file);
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
      setter([...currentFiles, { url: result.url, name: result.fileName, preview }]);
    } catch (err) {
      URL.revokeObjectURL(preview);
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeFile = (index: number, files: UploadedFile[], setter: (v: UploadedFile[]) => void) => {
    const updated = [...files];
    const removed = updated.splice(index, 1)[0];
    if (removed.preview) URL.revokeObjectURL(removed.preview);
    setter(updated);
  };

  const onSubmit = (data: FormData) => {
    createBooking.mutate(
      {
        data: {
          ...data,
          drivingLicenseUrl: dlFiles.length > 0 ? dlFiles.map((f) => f.url).join(",") : null,
          icUrl: icFiles.length > 0 ? icFiles.map((f) => f.url).join(",") : null,
        },
      },
      {
        onSuccess: (booking) => {
          setSubmittedBookingId(booking.bookingId);
        },
        onError: () => {
          toast({
            title: "Submission failed",
            description: "Could not submit your booking. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const isSubmitDisabled =
    !form.formState.isValid || createBooking.isPending || uploadingDL || uploadingIC;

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
            <p className="text-2xl font-bold text-amber-800" data-testid="text-booking-id">
              {submittedBookingId}
            </p>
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
              dlFiles.forEach((f) => URL.revokeObjectURL(f.preview));
              icFiles.forEach((f) => URL.revokeObjectURL(f.preview));
              setDlFiles([]);
              setIcFiles([]);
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

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
          {/* Personal Information */}
          <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              Personal Information
            </h3>

            <div className="space-y-2">
              <Label htmlFor="customerName">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="customerName"
                data-testid="input-customer-name"
                placeholder="As per NRIC"
                {...form.register("customerName")}
              />
              {form.formState.errors.customerName && (
                <p className="text-destructive text-xs">{form.formState.errors.customerName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customerPhone">
                  Phone Number <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="customerPhone"
                    data-testid="input-customer-phone"
                    className="pl-9"
                    placeholder="+6591234567"
                    {...form.register("customerPhone")}
                  />
                </div>
                {form.formState.errors.customerPhone && (
                  <p className="text-destructive text-xs">{form.formState.errors.customerPhone.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="customerEmail">
                  Email Address <span className="text-destructive">*</span>
                </Label>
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
              <Label htmlFor="customerAddress">
                Full Address <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Textarea
                  id="customerAddress"
                  data-testid="input-customer-address"
                  className="pl-9 resize-none"
                  placeholder="Block/Unit, Street, Postal Code, Singapore"
                  rows={2}
                  {...form.register("customerAddress")}
                />
              </div>
              {form.formState.errors.customerAddress && (
                <p className="text-destructive text-xs">{form.formState.errors.customerAddress.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="icNumber">
                NRIC Number <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="icNumber"
                  data-testid="input-ic-number"
                  className="pl-9 uppercase tracking-widest"
                  placeholder="S1234567D"
                  maxLength={9}
                  {...form.register("icNumber", {
                    setValueAs: (v: string) => v.toUpperCase().trim(),
                  })}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                9 characters: 1 letter + 7 digits + 1 letter (e.g. S1234567D)
              </p>
              {form.formState.errors.icNumber && (
                <p className="text-destructive text-xs">{form.formState.errors.icNumber.message}</p>
              )}
            </div>
          </div>

          {/* Document Uploads */}
          <div className="bg-card border border-card-border rounded-xl p-5 space-y-5">
            <div>
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Document Uploads
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                JPG or PNG only · Max 5MB per file · Up to 2 photos per document
              </p>
            </div>

            <MultiFileUploadField
              label="Driving License"
              files={dlFiles}
              loading={uploadingDL}
              fileRef={dlFileRef}
              camRef={dlCamRef}
              onFileChange={(file) => validateAndUpload(file, dlFiles, setDlFiles, setUploadingDL)}
              onRemove={(i) => removeFile(i, dlFiles, setDlFiles)}
              testId="driving-license"
            />

            <MultiFileUploadField
              label="Identity Card (NRIC)"
              files={icFiles}
              loading={uploadingIC}
              fileRef={icFileRef}
              camRef={icCamRef}
              onFileChange={(file) => validateAndUpload(file, icFiles, setIcFiles, setUploadingIC)}
              onRemove={(i) => removeFile(i, icFiles, setIcFiles)}
              testId="ic"
            />
          </div>

          {/* Submit */}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitDisabled}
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

function MultiFileUploadField({
  label,
  files,
  loading,
  fileRef,
  camRef,
  onFileChange,
  onRemove,
  testId,
}: {
  label: string;
  files: UploadedFile[];
  loading: boolean;
  fileRef: React.RefObject<HTMLInputElement | null>;
  camRef: React.RefObject<HTMLInputElement | null>;
  onFileChange: (f: File) => void;
  onRemove: (i: number) => void;
  testId: string;
}) {
  const canAddMore = files.length < MAX_FILES;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-muted-foreground font-medium">
          {files.length}/{MAX_FILES} uploaded
        </span>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {files.map((f, i) => (
            <div key={i} className="relative group">
              <div className="w-24 h-24 rounded-xl border-2 border-border overflow-hidden bg-muted flex items-center justify-center">
                <img src={f.preview} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
              </div>
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-white rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Remove"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <p className="text-xs text-muted-foreground mt-1 text-center">Photo {i + 1}</p>
            </div>
          ))}

          {canAddMore && loading && (
            <div className="w-24 h-24 rounded-xl border-2 border-dashed border-border bg-muted flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          )}
        </div>
      )}

      {canAddMore && !loading && (
        <div className="flex gap-2">
          <button
            type="button"
            data-testid={`button-${testId}-camera`}
            onClick={() => {
              if (camRef.current) {
                camRef.current.value = "";
                camRef.current.click();
              }
            }}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-3 border-2 border-dashed border-border rounded-xl text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <Camera className="w-4 h-4" />
            Camera
          </button>
          <button
            type="button"
            data-testid={`button-${testId}-file`}
            onClick={() => {
              if (fileRef.current) {
                fileRef.current.value = "";
                fileRef.current.click();
              }
            }}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-3 border-2 border-dashed border-border rounded-xl text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload File
          </button>
        </div>
      )}

      {files.length === 0 && loading && (
        <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          Uploading...
        </div>
      )}

      {!canAddMore && (
        <div className="flex items-center gap-1.5 text-xs text-green-700 font-medium">
          <CheckCircle className="w-3.5 h-3.5" />
          Maximum {MAX_FILES} photos uploaded
        </div>
      )}

      <input
        ref={camRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileChange(f);
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileChange(f);
        }}
      />

      {files.length === 0 && !loading && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ImageIcon className="w-3.5 h-3.5" />
          JPG or PNG · Max 5MB · Up to 2 photos
        </div>
      )}
    </div>
  );
}
