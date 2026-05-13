import PDFDocument from "pdfkit";
import { Booking } from "@workspace/db";

const LEGAL_TERMS = `
TERMS AND CONDITIONS OF RENTAL AGREEMENT

1. RENTAL PERIOD
The rental period commences on the Start Date and ends on the End Date as specified in this agreement. The vehicle must be returned by the agreed End Date and time. Late returns will be charged at the daily rate.

2. VEHICLE CONDITION
The renter acknowledges receipt of the vehicle in good condition and agrees to return it in the same condition, fair wear and tear excepted. Any damage, scratches, or mechanical issues discovered at the time of return will be charged to the renter.

3. DEPOSIT
A deposit as specified in this agreement is payable before collection of the vehicle. The deposit will be refunded upon safe return of the vehicle in good condition, subject to deductions for any damage or outstanding charges.

4. USAGE RESTRICTIONS
The vehicle shall only be operated by the renter named in this agreement. The vehicle shall not be used for any illegal activities, racing, off-road driving, or sub-rental purposes. The vehicle shall not be taken outside of Peninsular Malaysia without prior written consent from Faizee Motors.

5. INSURANCE & LIABILITY
The renter is responsible for any traffic fines, summonses, or toll charges incurred during the rental period. Third-party insurance is provided. The renter is liable for any damages exceeding the insurance coverage.

6. BREAKDOWN & ACCIDENTS
In case of breakdown or accident, the renter must immediately notify Faizee Motors. The vehicle must not be repaired without prior authorisation from Faizee Motors. The renter must obtain a police report in the event of an accident.

7. FUEL
The vehicle is provided with a full tank of fuel. It must be returned with a full tank. Failure to do so will result in a fuel charge.

8. GOVERNING LAW
This agreement is governed by the laws of Malaysia. Any disputes arising from this agreement shall be subject to the jurisdiction of Malaysian courts.

9. AGREEMENT
By signing this agreement, the renter confirms that they have read, understood, and agree to all terms and conditions set forth in this Rental Agreement.
`;

export async function generateRentalPdf(booking: Booking, includeSignature = false): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header
    doc
      .fontSize(22)
      .font("Helvetica-Bold")
      .text("FAIZEE MOTORS", { align: "center" });
    doc
      .fontSize(11)
      .font("Helvetica")
      .text("Motorcycle Rental Services", { align: "center" });
    doc
      .fontSize(10)
      .text("faizeemotors@gmail.com", { align: "center" });

    doc.moveDown(0.5);
    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.5);

    // Title
    doc
      .fontSize(16)
      .font("Helvetica-Bold")
      .text("MOTORCYCLE RENTAL AGREEMENT", { align: "center" });
    doc.moveDown(0.5);

    // Booking ID + Date
    doc
      .fontSize(10)
      .font("Helvetica")
      .text(`Booking ID: ${booking.bookingId}`, { align: "right" });
    doc
      .text(`Date: ${new Date(booking.createdAt).toLocaleDateString("en-MY", { day: "2-digit", month: "long", year: "numeric" })}`, { align: "right" });
    doc.moveDown(1);

    // Section: Customer Information
    sectionHeader(doc, "CUSTOMER INFORMATION");
    infoRow(doc, "Full Name", booking.customerName);
    infoRow(doc, "Phone Number", booking.customerPhone);
    infoRow(doc, "Email Address", booking.customerEmail);
    infoRow(doc, "Address", booking.customerAddress);
    infoRow(doc, "IC Number", booking.icNumber);
    doc.moveDown(1);

    // Section: Vehicle & Rental Details
    sectionHeader(doc, "VEHICLE & RENTAL DETAILS");
    infoRow(doc, "Vehicle Number", booking.vehicleNumber ?? "-");
    infoRow(doc, "Vehicle Model", booking.vehicleModel ?? "-");
    infoRow(doc, "Start Date & Time", booking.startDateTime ?? "-");
    infoRow(doc, "End Date & Time", booking.endDateTime ?? "-");
    infoRow(doc, "Rental Amount", booking.rentalAmount ? `RM ${Number(booking.rentalAmount).toFixed(2)}` : "-");
    infoRow(doc, "Deposit Paid", booking.depositPaid ? `RM ${Number(booking.depositPaid).toFixed(2)}` : "-");
    doc.moveDown(1);

    // Section: Terms & Conditions
    sectionHeader(doc, "TERMS AND CONDITIONS");
    doc
      .fontSize(8.5)
      .font("Helvetica")
      .text(LEGAL_TERMS.trim(), { lineGap: 2 });
    doc.moveDown(1);

    // Section: Signature
    sectionHeader(doc, "ACKNOWLEDGEMENT & SIGNATURE");
    doc
      .fontSize(9)
      .font("Helvetica")
      .text(
        "I, the undersigned, hereby confirm that I have read, understood, and agree to all the terms and conditions stated in this Rental Agreement.",
        { lineGap: 2 }
      );
    doc.moveDown(1);

    if (includeSignature && booking.signatureData) {
      try {
        const base64Data = booking.signatureData.replace(/^data:image\/\w+;base64,/, "");
        const sigBuffer = Buffer.from(base64Data, "base64");
        doc.text("Customer Signature:", { continued: false });
        doc.moveDown(0.3);
        doc.image(sigBuffer, { width: 200, height: 80 });
        doc.moveDown(0.5);
      } catch {
        doc.text("Customer Signature: [Signature on file]");
        doc.moveDown(0.5);
      }
    } else {
      doc.text("Customer Signature:");
      doc.moveDown(2.5);
      doc
        .moveTo(50, doc.y)
        .lineTo(280, doc.y)
        .stroke();
      doc.moveDown(0.3);
      doc.fontSize(8).text("Signature", 50);
    }

    doc.moveDown(1);

    // Footer
    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.3);
    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor("#555555")
      .text(
        "This document is auto-generated by Faizee Motors Rental Management System.",
        { align: "center" }
      );

    doc.end();
  });
}

function sectionHeader(doc: PDFKit.PDFDocument, title: string) {
  doc
    .fontSize(11)
    .font("Helvetica-Bold")
    .fillColor("#111111")
    .text(title);
  doc
    .moveTo(50, doc.y + 2)
    .lineTo(545, doc.y + 2)
    .strokeColor("#cccccc")
    .stroke();
  doc.strokeColor("#000000");
  doc.moveDown(0.5);
}

function infoRow(doc: PDFKit.PDFDocument, label: string, value: string) {
  const y = doc.y;
  doc
    .fontSize(9)
    .font("Helvetica-Bold")
    .fillColor("#333333")
    .text(`${label}:`, 50, y, { width: 140, continued: false });
  doc
    .fontSize(9)
    .font("Helvetica")
    .fillColor("#000000")
    .text(value, 200, y, { width: 345 });
  doc.moveDown(0.3);
}
