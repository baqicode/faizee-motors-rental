import nodemailer from "nodemailer";
import { logger } from "./logger";

function createTransport() {
  const host = process.env["SMTP_HOST"];
  const port = Number(process.env["SMTP_PORT"] ?? 587);
  const user = process.env["SMTP_USER"];
  const pass = process.env["SMTP_PASS"];

  if (!host || !user || !pass) {
    logger.warn("SMTP not configured — emails will be logged but not sent");
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendRentalAgreementEmail(
  to: string,
  customerName: string,
  bookingId: string,
  pdfBuffer: Buffer
): Promise<void> {
  const transport = createTransport();

  const mailOptions = {
    from: `"Faizee Motors" <${process.env["SMTP_USER"] ?? "faizeemotors@gmail.com"}>`,
    to,
    subject: `Rental Agreement — Booking ${bookingId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">Faizee Motors — Your Rental Agreement</h2>
        <p>Dear ${customerName},</p>
        <p>Your motorcycle rental booking (<strong>${bookingId}</strong>) has been approved.</p>
        <p>Please find your Rental Agreement attached. Review the terms and sign digitally using the link provided by our team.</p>
        <p>If you have any questions, please contact us at faizeemotors@gmail.com</p>
        <br/>
        <p>Best regards,<br/><strong>Faizee Motors Team</strong></p>
      </div>
    `,
    attachments: [
      {
        filename: `Rental-Agreement-${bookingId}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  };

  if (!transport) {
    logger.info({ to, subject: mailOptions.subject }, "Email would be sent (SMTP not configured)");
    return;
  }

  try {
    await transport.sendMail(mailOptions);
    logger.info({ to, bookingId }, "Rental agreement email sent");
  } catch (err) {
    logger.error({ err, to, bookingId }, "Failed to send rental agreement email");
    throw err;
  }
}

export async function sendSignedCopyEmail(
  to: string,
  customerName: string,
  bookingId: string,
  signedPdfBuffer: Buffer
): Promise<void> {
  const transport = createTransport();

  const mailOptions = {
    from: `"Faizee Motors" <${process.env["SMTP_USER"] ?? "faizeemotors@gmail.com"}>`,
    to,
    subject: `Signed Rental Agreement — Booking ${bookingId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">Faizee Motors — Signed Rental Agreement</h2>
        <p>Dear ${customerName},</p>
        <p>Thank you for signing your Rental Agreement for booking <strong>${bookingId}</strong>.</p>
        <p>A copy of your signed agreement is attached for your records.</p>
        <p>If you have any questions, please contact us at faizeemotors@gmail.com</p>
        <br/>
        <p>Best regards,<br/><strong>Faizee Motors Team</strong></p>
      </div>
    `,
    attachments: [
      {
        filename: `Signed-Agreement-${bookingId}.pdf`,
        content: signedPdfBuffer,
        contentType: "application/pdf",
      },
    ],
  };

  if (!transport) {
    logger.info({ to, subject: mailOptions.subject }, "Signed email would be sent (SMTP not configured)");
    return;
  }

  try {
    await transport.sendMail(mailOptions);
    logger.info({ to, bookingId }, "Signed copy email sent");
  } catch (err) {
    logger.error({ err, to, bookingId }, "Failed to send signed copy email");
    throw err;
  }
}
