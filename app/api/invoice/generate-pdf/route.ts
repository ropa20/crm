// app/api/invoice/generate-pdf/route.ts
import { PDFDocument, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const { content } = await req.json();
    const invoiceData = JSON.parse(content);

    // Create a new PDF document
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]); // 600x800 page size
    const { width, height } = page.getSize();

    // Add logo image to the PDF (resize logo)
    const logoPath = path.resolve("public", "logo.png"); // Adjust this path as necessary
    const logoBytes = fs.readFileSync(logoPath);
    const logoImage = await pdfDoc.embedPng(logoBytes);
    const logoDims = logoImage.scale(0.1); // Scale logo size (adjusted to fit)

    // Calculate the position for the logo (aligned with company name)
    const logoX = 50;
    const logoY = height - 120;
    page.drawImage(logoImage, {
      x: logoX,
      y: logoY,
      width: logoDims.width,
      height: logoDims.height,
    });

    // Add company name and invoice text, centered
    const headerFont = await pdfDoc.embedFont('Helvetica-Bold');
    const headerFontSize = 12;  // Decreased font size
    page.drawText('EUROPASS IMMIGRATION (OPC) PRIVATE LIMITED', {
      x: logoX + logoDims.width + 10, // Align the company name to the right of the logo
      y: height - 110,
      size: headerFontSize,
      color: rgb(0, 0, 0.8),
      font: headerFont,
    });

    page.drawText('Invoice', {
      x: (width - 100) / 2, // Center the "Invoice" text
      y: height - 130,
      size: headerFontSize,
      color: rgb(0, 0, 0.8),
      font: headerFont,
    });

    // Draw a line separator below the company name
    page.drawLine({
      start: { x: 50, y: height - 140 },
      end: { x: width - 50, y: height - 140 },
      color: rgb(0, 0, 0.8),
      thickness: 1,
    });

    // Add logo watermark in the center of the page (scaled bigger)
    const watermarkScale = 0.3; // Increased size for watermark
    page.drawImage(logoImage, {
      x: (width - logoDims.width * watermarkScale) / 2,
      y: (height - logoDims.height * watermarkScale) / 2,
      width: logoDims.width * watermarkScale,
      height: logoDims.height * watermarkScale,
      opacity: 0.1, // Light opacity for watermark effect
    });

    // Add invoice details (Bill to, From, Date, etc.)
    const textFont = await pdfDoc.embedFont('Helvetica');
    const textOptions = { size: 8, color: rgb(0, 0, 0), font: textFont }; // Decreased font size

    page.drawText(`Bill to: ${invoiceData.to}`, { x: 50, y: height - 180, ...textOptions });
    page.drawText(`Date: ${invoiceData.date}`, { x: 50, y: height - 200, ...textOptions });
    page.drawText(`Invoice No.: ${invoiceData.invoiceNumber}`, { x: 50, y: height - 220, ...textOptions });
    page.drawText(`GST No.: ${invoiceData.gstNumber}`, { x: 50, y: height - 240, ...textOptions });

    // Divide the 'From' address into two lines
    const fromYPosition = height - 180;
    page.drawText(`From: ${invoiceData.from.split(',')[0]}`, { x: 300, y: fromYPosition, ...textOptions });

    // Split the 'Address' into two lines
    const addressLines = invoiceData.address.split(', ');
    const addressYPosition = fromYPosition - 20;
    page.drawText(addressLines[0], { x: 300, y: addressYPosition, ...textOptions });

    if (addressLines.length > 1) {
      page.drawText(addressLines[1], { x: 300, y: addressYPosition - 20, ...textOptions });
    }

    // Table headers (Description, Qty, Price, GST, Total)
    const tableStartY = height - 280;
    const tableHeaderFont = await pdfDoc.embedFont('Helvetica-Bold');
    const tableHeaderFontSize = 10; // Decreased font size
    page.drawText('Description', { x: 50, y: tableStartY, size: tableHeaderFontSize, color: rgb(0, 0, 0), font: tableHeaderFont });
    page.drawText('Qty', { x: 250, y: tableStartY, size: tableHeaderFontSize, color: rgb(0, 0, 0), font: tableHeaderFont });
    page.drawText('Price', { x: 350, y: tableStartY, size: tableHeaderFontSize, color: rgb(0, 0, 0), font: tableHeaderFont });
    page.drawText('GST', { x: 450, y: tableStartY, size: tableHeaderFontSize, color: rgb(0, 0, 0), font: tableHeaderFont });
    page.drawText('Total', { x: 550, y: tableStartY, size: tableHeaderFontSize, color: rgb(0, 0, 0), font: tableHeaderFont });

    // Draw lines under the headers
    page.drawLine({
      start: { x: 50, y: tableStartY - 5 },
      end: { x: width - 50, y: tableStartY - 5 },
      color: rgb(0, 0, 0),
      thickness: 1,
    });

    let yPosition = tableStartY - 20;

    // Table content (items)
    for (const item of invoiceData.items) {
      page.drawText(item.description, { x: 50, y: yPosition, size: 10, color: rgb(0, 0, 0), font: textFont }); // Decreased font size
      page.drawText(item.quantity.toString(), { x: 250, y: yPosition, size: 10, color: rgb(0, 0, 0), font: textFont }); // Decreased font size
      page.drawText(item.price + '/-', { x: 350, y: yPosition, size: 10, color: rgb(0, 0, 0), font: textFont }); // Decreased font size
      page.drawText(item.gst + '/-', { x: 450, y: yPosition, size: 10, color: rgb(0, 0, 0), font: textFont }); // Decreased font size
      page.drawText(((parseFloat(item.price) + parseFloat(item.gst)) * item.quantity) + '/-', { x: 550, y: yPosition, size: 10, color: rgb(0, 0, 0), font: textFont }); // Decreased font size

      // Draw lines between rows
      page.drawLine({
        start: { x: 50, y: yPosition - 5 },
        end: { x: width - 50, y: yPosition - 5 },
        color: rgb(0, 0, 0),
        thickness: 0.5,
      });

      yPosition -= 20;
    }

    // Add balance amount
    const totalAmount = invoiceData.items.reduce(
      (total: number, item: any) => total + (parseFloat(item.price) + parseFloat(item.gst)) * item.quantity,
      0
    );
    page.drawText(`Balance Amount: ${totalAmount}/-`, {
      x: 50,
      y: yPosition - 20,
      size: 12, // Decreased font size
      color: rgb(0, 0, 0),
      font: textFont,
    });

    // Add thank you note
    page.drawText('Thank you for your business!', {
      x: 50,
      y: yPosition - 60,
      size: 12, // Decreased font size
      color: rgb(0, 0, 0),
      font: textFont,
    });

    // Payment Information
    page.drawText('Payment Information:', {
      x: 50,
      y: yPosition - 80,
      size: 12, // Decreased font size
      color: rgb(0, 0, 0),
      font: textFont,
    });
    page.drawText(`Name: ${invoiceData.from}`, { x: 50, y: yPosition - 100, size: 10, color: rgb(0, 0, 0), font: textFont });
    page.drawText(`Bank: ${invoiceData.bank}`, { x: 50, y: yPosition - 120, size: 10, color: rgb(0, 0, 0), font: textFont });
    page.drawText(`A/c No: ${invoiceData.accNo}`, { x: 50, y: yPosition - 140, size: 10, color: rgb(0, 0, 0), font: textFont });
    page.drawText(`IFSC: ${invoiceData.ifsc}`, { x: 50, y: yPosition - 160, size: 10, color: rgb(0, 0, 0), font: textFont });
    page.drawText(`UPI: ${invoiceData.upi}`, { x: 50, y: yPosition - 180, size: 10, color: rgb(0, 0, 0), font: textFont });

    // Serialize the PDF to bytes and return it as a response
    const pdfBytes = await pdfDoc.save();
    return new Response(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="invoice.pdf"',
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("Error generating PDF", { status: 500 });
  }
}
