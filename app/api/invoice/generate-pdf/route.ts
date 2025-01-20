// app/api/invoice/generate-pdf/route.ts
import { PDFDocument, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

// Split the address into lines of a maximum of 100 characters
function splitAddress(address: string, maxLength: number): string[] {
  const lines: string[] = [];
  while (address.length > maxLength) {
    let splitIndex = address.lastIndexOf(' ', maxLength);
    if (splitIndex === -1) splitIndex = maxLength; // If no space is found, just split at maxLength
    lines.push(address.slice(0, splitIndex));
    address = address.slice(splitIndex).trim();
  }
  if (address.length > 0) lines.push(address); // Add remaining part if any
  return lines;
}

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
    const logoDims = logoImage.scale(0.1); // Scale logo size
    const logoDims2 = logoImage.scale(0.8); // Scale logo size

    // Position logo and company name
    const logoX = 50;
    const logoY = height - 120;
    page.drawImage(logoImage, {
      x: logoX,
      y: logoY,
      width: logoDims.width,
      height: logoDims.height,
    });

    const headerFont = await pdfDoc.embedFont('Helvetica-Bold');
    const headerFontSize = 12;
    page.drawText('Europass Immigration (OPC) PRIVATE LIMITED', {
      x: logoX + logoDims.width + 10,
      y: height - 110,
      size: headerFontSize,
      color: rgb(0, 0, 0.8),
      font: headerFont,
    });

    page.drawText('Invoice', {
      x: (width - 100),
      y: height - 130,
      size: headerFontSize,
      color: rgb(0, 0, 0.8),
      font: headerFont,
    });

    // Line separator
    page.drawLine({
      start: { x: 50, y: height - 140 },
      end: { x: width - 50, y: height - 140 },
      color: rgb(0, 0, 0.8),
      thickness: 1,
    });

    // Invoice details
    const textFont = await pdfDoc.embedFont('Helvetica');
    const textOptions = { size: 10, color: rgb(0, 0, 0), font: textFont };

    // Scale the logo and adjust opacity
    const logoOpacity = 0.1; // Adjust opacity for watermark effect

    // Get the center of the page
    const watermarkX = width / 2 - logoDims2.width / 2;
    const watermarkY = height / 2 - logoDims2.height / 2;

    // Draw the logo as a watermark
    page.drawImage(logoImage, {
      x: watermarkX,
      y: watermarkY,
      width: logoDims2.width,
      height: logoDims2.height,
      opacity: logoOpacity, // Set low opacity for watermark effect
    });

    page.drawText(`Bill to : ${invoiceData.to}`, { x: 50, y: height - 180, ...textOptions });
    page.drawText(`Date: ${invoiceData.date}`, { x: 50, y: height - 200, ...textOptions });
    page.drawText(`Invoice No.: ${invoiceData.invoiceNumber}`, { x: 50, y: height - 220, ...textOptions });
    page.drawText(`GST No.: ${invoiceData.gstNumber}`, { x: 50, y: height - 240, ...textOptions });

    // Align "From" to the right
    const fromX = width - 300; // Adjust this value to align to the right
    page.drawText(`From, ${invoiceData.from}`, { x: fromX, y: height - 180, ...textOptions });

    // Address formatting aligned to the right
    const addressLines = splitAddress(invoiceData.address, 30);
    let addressY = height - 200;
    for (const line of addressLines) {
      page.drawText(line, { x: fromX, y: addressY, ...textOptions });
      addressY -= 15;
    }

    // Table headers
    const tableStartY = addressY - 20;
    const tableHeaderFont = await pdfDoc.embedFont('Helvetica-Bold');
    page.drawText('Description', { x: 50, y: tableStartY, size: 10, font: tableHeaderFont });
    page.drawText('Qty', { x: 250, y: tableStartY, size: 10, font: tableHeaderFont });
    page.drawText('Paid', { x: 300, y: tableStartY, size: 10, font: tableHeaderFont });
    page.drawText('GST', { x: 350, y: tableStartY, size: 10, font: tableHeaderFont });
    page.drawText('Total', { x: 400, y: tableStartY, size: 10, font: tableHeaderFont });
    page.drawText('Balance', { x: 450, y: tableStartY, size: 10, font: tableHeaderFont });

    // Draw lines under the headers
    page.drawLine({
      start: { x: 50, y: tableStartY - 5 },
      end: { x: width - 50, y: tableStartY - 5 },
      color: rgb(0, 0, 0),
      thickness: 0.5,
    });

    let yPosition = tableStartY - 20;

    // Table content
    for (const item of invoiceData.items) {
      page.drawText(item.description, { x: 50, y: yPosition, size: 10, font: textFont });
      page.drawText(item.quantity, { x: 250, y: yPosition, size: 10, font: textFont });
      page.drawText(item.paidamount + '/-', { x: 300, y: yPosition, size: 10, font: textFont });
      page.drawText((item.gst || 0) + '%', { x: 350, y: yPosition, size: 10, font: textFont });
      page.drawText(item.totalamount + '/-', { x: 400, y: yPosition, size: 10, font: textFont });
      page.drawText(item.balanceamount + '/-', { x: 450, y: yPosition, size: 10, font: textFont });

      page.drawLine({
        start: { x: 50, y: yPosition - 5 },
        end: { x: width - 50, y: yPosition - 5 },
        color: rgb(0, 0, 0),
        thickness: 0.5,
      });

      yPosition -= 20;
    }

    // Calculate total balance
    const totalBalance = invoiceData.items.reduce((sum: any, item: any) => sum + parseFloat(item.balanceamount), 0);
    page.drawText(`Total Balance: ${totalBalance.toFixed(2)}/-`, {
      x: 50,
      y: yPosition - 20,
      size: 12,
      font: textFont,
    });

    // Payment Information
    yPosition -= 60;
    page.drawText('Payment Information:', { x: 50, y: yPosition, size: 12, font: textFont });
    page.drawText(`Name: ${invoiceData.from}`, { x: 50, y: yPosition - 20, size: 10, font: textFont });
    page.drawText(`Bank: ${invoiceData.bank}`, { x: 50, y: yPosition - 40, size: 10, font: textFont });
    page.drawText(`A/c No: ${invoiceData.accNo}`, { x: 50, y: yPosition - 60, size: 10, font: textFont });
    page.drawText(`IFSC: ${invoiceData.ifsc}`, { x: 50, y: yPosition - 80, size: 10, font: textFont });
    page.drawText(`UPI: ${invoiceData.upi}`, { x: 50, y: yPosition - 100, size: 10, font: textFont });

    // Thank you note
    page.drawText('Thank you for your business!', {
      x: 50,
      y: yPosition - 140,
      size: 12,
      font: textFont,
    });

    // Footer
    const footerFont = await pdfDoc.embedFont('Helvetica');
    page.drawText('Europass Immigration (OPC) PRIVATE LIMITED', {
      x: 50,
      y: 30,
      size: 8,
      font: footerFont,
      color: rgb(0, 0, 0),
    });
    page.drawText('+91 76678 96481', {
      x: width / 2 - 70,
      y: 30,
      size: 8,
      font: footerFont,
      color: rgb(0, 0, 0),
    });
    page.drawText('info@europass.in', {
      x: width - 200,
      y: 30,
      size: 8,
      font: footerFont,
      color: rgb(0, 0, 0),
    });

    // Serialize the PDF and return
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
