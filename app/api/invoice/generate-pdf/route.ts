import { PDFDocument, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { format, parse, toDate } from 'date-fns'; // Import toDate
import { toZonedTime } from 'date-fns-tz';

// Function to safely parse numbers, returning 0 if parsing fails
const safeParseNumber = (value: any): number => {
    const parsed = Number(value);
    return isNaN(parsed) ? 0 : parsed;
};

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

// Function to wrap text for a specific width
function wrapText(text: string, maxWidth: number, font: any, fontSize: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const lineWidth = font.widthOfTextAtSize(testLine, fontSize);
        if (lineWidth > maxWidth) {
            lines.push(currentLine); // Push the current line if it exceeds maxWidth
            currentLine = word; // Start a new line with the current word
        } else {
            currentLine = testLine; // Add the word to the current line
        }
    }

    if (currentLine) {
        lines.push(currentLine); // Push the last line
    }

    return lines;
}

// Function to format date as DD/MM/YYYY and time in 12-hour AM/PM format
const formatDate = (dateString: string): string => {
    try {
        if (!dateString) return 'N/A';

        const date = toDate(new Date(dateString));

        // Use 'hh' for 12-hour format and 'a' for AM/PM
        const formattedDate = format(date, 'dd/MM/yyyy hh:mm a');

        return formattedDate;
    } catch (error) {
        console.error("Error formatting date:", error);
        return 'Invalid Date';
    }
};

export async function POST(req: Request) {
    try {
        const { content } = await req.json();
        const invoiceData = JSON.parse(content);
        // Timezone to use (Indian Standard Time)
        // const timeZone = 'Asia/Kolkata'; // No longer used

        // Create a new PDF document
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([600, 800]); // 600x800 page size
        const { width, height } = page.getSize();

        // Add logo image to the PDF
        const logoPath = path.resolve("public", "logo.png"); // Adjust this path as necessary
        const logoBytes = fs.readFileSync(logoPath);
        const logoImage = await pdfDoc.embedPng(logoBytes);
        const logoDims = logoImage.scale(0.1); // Scale logo size for header
        const logoDims2 = logoImage.scale(0.8); // Scale logo size for watermark effect

        // Position logo and company name
        const logoX = 50;
        const logoY = height - 140;
        page.drawImage(logoImage, {
            x: logoX,
            y: logoY,
            width: logoDims.width,
            height: logoDims.height,
        });

        const headerFont = await pdfDoc.embedFont('Times-Bold');
        const headerFontSize = 20;
        const headerColor = rgb(0.1, 0.1, 0.5);
        const companyNameX = logoX + logoDims.width + 5;

        page.drawText('Europass Immigration (OPC) PRIVATE LIMITED', {
            x: companyNameX,
            y: logoY + (logoDims.height / 2) - 4,
            size: headerFontSize,
            color: headerColor,
            font: headerFont,
        });

        page.drawText('Invoice', {
            x: width - 120,
            y: height - 160,
            size: headerFontSize,
            color: headerColor,
            font: headerFont,
        });

        // Line separator
        page.drawLine({
            start: { x: 50, y: height - 170 },
            end: { x: width - 50, y: height - 170 },
            color: rgb(0.5, 0.5, 0.5),
            thickness: 2,
        });

        const textFont = await pdfDoc.embedFont('Times-Roman');
        const textOptions = { size: 12, color: rgb(0, 0, 0), font: textFont };
        const marginX = 50;
        const infoYStart = height - 200;

        // Format the createdAt date
        const formattedCreatedAt = invoiceData.createdAt ? formatDate(invoiceData.createdAt) : 'N/A';

        page.drawText(`Bill to : ${invoiceData.to}`, { x: marginX, y: infoYStart, ...textOptions });
        page.drawText(`Mobile No: ${invoiceData.mobile}`, { x: marginX, y: infoYStart - 20, ...textOptions });
        page.drawText(`Date: ${formattedCreatedAt}`, { x: marginX, y: infoYStart - 40, ...textOptions });
        page.drawText(`Invoice No.: ${invoiceData.invoiceNumber}`, { x: marginX, y: infoYStart - 60, ...textOptions });
        page.drawText(`GST No.: ${invoiceData.gstNumber}`, { x: marginX, y: infoYStart - 80, ...textOptions });
        const fromX = width - 300;
        page.drawText(`From, ${invoiceData.from}`, { x: fromX, y: infoYStart, ...textOptions });

        const addressLines = splitAddress(invoiceData.address, 30);
        let addressY = infoYStart - 20;
        for (const line of addressLines) {
            page.drawText(line, { x: fromX, y: addressY, ...textOptions });
            addressY -= 15;
        }

        // Add watermark logo in the center of the page
        const watermarkX = (width - logoDims2.width) / 2; // Center horizontally
        const watermarkY = (height - logoDims2.height) / 2; // Center vertically
        page.drawImage(logoImage, {
            x: watermarkX,
            y: watermarkY,
            width: logoDims2.width,
            height: logoDims2.height,
            opacity: 0.1, // Set low opacity for watermark effect
        });

        // Table headers
        const tableStartY = addressY - 30;
        const tableHeaderFont = await pdfDoc.embedFont('Times-Bold');
        const tableHeaderHeight = 20;
        const tableHeaderColor = rgb(0.1, 0.1, 0.5);

        page.drawRectangle({
            x: 50,
            y: tableStartY,
            width: width - 100,
            height: tableHeaderHeight,
            color: tableHeaderColor,
            opacity: 1,
        });

        const headerTextColor = rgb(1, 1, 1);

        // Define column headers and positions with the correct order
        const columnHeaders = ['Description', 'Package Amount', 'GST %', 'Total Amount', 'Paid Amount', 'Balance Amount'];
        const columnWidths = [110, 90, 50, 80, 90, 90];  // Adjusted column widths based on image
        const columnPositions: number[] = [];

        // Calculate column positions dynamically
        let currentX = 50;
        columnWidths.forEach((width) => {
            columnPositions.push(currentX);
            currentX += width;
        });

        // Draw table headers
        columnHeaders.forEach((header, i) => {
            page.drawText(header, {
                x: columnPositions[i] + 7, // Slight padding inside the column
                y: tableStartY + 5,
                size: 10,
                font: tableHeaderFont,
                color: headerTextColor,
            });
        });

        // Draw vertical lines for the table header
        columnPositions.forEach((columnX, i) => {
            page.drawLine({
                start: { x: columnX, y: tableStartY + tableHeaderHeight },
                end: { x: columnX, y: tableStartY },
                color: rgb(1, 1, 1),
                thickness: 1,
            });
        });

        // Table rows
        let yPosition = tableStartY;
        const rowHeight = 20; // Default row height

        let totalBalanceAmount = 0;
        let totalPaidAmount = 0;

        for (const [index, item] of invoiceData.items.entries()) {
            // Safely parse numeric values
            const packageAmount = safeParseNumber(item.packageamount);
            const gstPercentage = safeParseNumber(item.gst);
            const paidAmount = safeParseNumber(item.paidamount);

            // Calculate gst amount
            const gstAmount = (packageAmount * gstPercentage) / 100;

            // Calculate total amount and balance amount
            const totalAmount = packageAmount + gstAmount;
            const balanceAmount = totalAmount - paidAmount;

            totalBalanceAmount += balanceAmount;
            totalPaidAmount += paidAmount;

            // Wrap text for the "Description" column
            const descriptionWidth = columnWidths[0] - 10; // Column width with padding
            const wrappedDescription = wrapText(item.description, descriptionWidth, textFont, 10);

            // Determine the height needed for the row
            // Ensure a minimum height for rows with no description
            const descriptionLineHeight = 15;
            const requiredHeight = Math.max(wrappedDescription.length * descriptionLineHeight, rowHeight);

            // Draw row borders
            page.drawLine({
                start: { x: 50, y: yPosition },
                end: { x: width - 50, y: yPosition },
                color: rgb(0.8, 0.8, 0.8),
                thickness: 1,
            });

            // Adjust vertical lines for the row height
            columnPositions.forEach((columnX) => {
                page.drawLine({
                    start: { x: columnX, y: yPosition },
                    end: { x: columnX, y: yPosition - requiredHeight },
                    color: rgb(0.8, 0.8, 0.8),
                    thickness: 1,
                });
            });

            // Add cell content
            const safeWrappedDescription = wrappedDescription.length > 0 ? wrappedDescription : ['N/A'];

            // Format GST, Paid and Balance
            const formattedGst = gstPercentage === 0 ? 'N/A' : `${gstPercentage} %`;

            const columnValues = [
                safeWrappedDescription, // Wrapped description
                packageAmount.toFixed(2), // Package Amount
                formattedGst,        // Gst,
                totalAmount.toFixed(2),  // Total Amount,
                paidAmount.toFixed(2),        // Paid Amount,
                balanceAmount.toFixed(2)       //Balance Amount
            ];

            columnValues.forEach((value, i) => {
                if (i === 0) {
                    // Handling wrapped text for the "Description" column
                    let textY = yPosition - 12; // Padding for text positioning
                    const descriptionLines = Array.isArray(value) ? value : ['N/A']; // Ensure value is an array
                    descriptionLines.forEach((line) => {
                        page.drawText(line, {
                            x: columnPositions[i] + 5,
                            y: textY,
                            size: 10,
                            font: textFont,
                            color: rgb(0, 0, 0),
                        });
                        textY -= descriptionLineHeight; // Move to the next line (line height 15)
                    });
                } else {
                    // Standard handling for other columns
                    const text = value?.toString() || 'N/A'; // Convert value to string or fallback to 'N/A'
                    page.drawText(text, {
                        x: columnPositions[i] + 5,
                        y: yPosition - 15,
                        size: 10,
                        font: textFont,
                        color: rgb(0, 0, 0),
                    });
                }
            });

            // Move to the next row
            yPosition -= requiredHeight; // Adjust for the actual row height
        }

        // Draw a final border line at the bottom of the table
        page.drawLine({
            start: { x: 50, y: yPosition },
            end: { x: width - 50, y: yPosition },
            color: rgb(0.8, 0.8, 0.8),
            thickness: 1,
        });

        // Place totals on the right side
        const totalsX = width - 160;
        const totalsY = yPosition - 20;

        // Use 'Rs.' for currency
        const currencySymbol = 'Rs.';

        // Paid Amount
        page.drawText("Total Paid Amount :", {
            x: totalsX - 50,
            y: totalsY,
            size: 10,
            font: textFont,
            color: rgb(0.1, 0.5, 0.8),
        });
        page.drawText(`${currencySymbol} ${totalPaidAmount.toFixed(2)}/-`, { // Added 'Rs.' and '/-'
            x: totalsX + 40,
            y: totalsY,
            size: 10,
            font: textFont,
            color: rgb(0, 0, 0),  // Corrected color
        });

        // Balance Amount
        page.drawText("Total Balance Amount :", {
            x: totalsX - 63,
            y: totalsY - 20,
            size: 10,
            font: textFont,
            color: rgb(0.1, 0.5, 0.8),
        });
        page.drawText(`${currencySymbol} ${totalBalanceAmount.toFixed(2)}/-`, { // Added 'Rs.' and '/-'
            x: totalsX + 40,
            y: totalsY - 20,
            size: 10,
            font: textFont,
            color: rgb(0, 0, 0), // Corrected color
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
            size: 14,
            font: textFont,
            color: rgb(0.1, 0.5, 0.8)
        });

        // Footer
        const footerHeight = 50;
        const footerYStart = 50; // Space above the footer line

        const footerYAdjustment = 10; // Decrease this value to move the footer upwards
        // Draw a light gray background for the footer
        page.drawRectangle({
            x: 0,
            y: footerHeight + footerYAdjustment,
            width: width,
            height: footerHeight + 10,
            color: rgb(1, 1, 1) // Light gray background
        });

        // Draw a horizontal line above the footer
        page.drawLine({
            start: { x: 50, y: footerHeight + 10 + footerYAdjustment },
            end: { x: width - 50, y: footerHeight + 10 + footerYAdjustment },
            color: rgb(0.7, 0.7, 0.7), // Gray color for the line
            thickness: 1.5,
        });

        const phoneIconPath = path.resolve("public", "telephone.png"); // Adjust as necessary
        const emailIconPath = path.resolve("public", "gmail.png"); // Adjust as necessary
        const websiteIconPath = path.resolve("public", "website.png"); // Website icon path

        const phoneIconBytes = fs.readFileSync(phoneIconPath);
        const emailIconBytes = fs.readFileSync(emailIconPath);
        const websiteIconBytes = fs.readFileSync(websiteIconPath);

        const phoneIconImage = await pdfDoc.embedPng(phoneIconBytes);
        const emailIconImage = await pdfDoc.embedPng(phoneIconBytes);
        const websiteIconImage = await pdfDoc.embedPng(websiteIconBytes);
        const iconSize = 12;
        const textYAdjustment = 20; // Decrease this value to move the text upwards

        // Calculate positions for icons and text
        const phoneIconX = width / 2 - 70; // Centered horizontally
        const phoneIconY = 20 + textYAdjustment;

        const emailIconX = width - 210; // Right-aligned
        const emailIconY = 20 + textYAdjustment;

        const websiteIconX = 50; // Left-aligned
        const websiteIconY = 20 + textYAdjustment;

        page.drawImage(websiteIconImage, {
            x: websiteIconX,
            y: websiteIconY,
            width: iconSize,
            height: iconSize,
        });

        const footerFont = await pdfDoc.embedFont('Times-Roman');
        const footerFontSize = 8;

        page.drawText('www.europass.in', {
            x: websiteIconX + iconSize + 5, // Add padding after the icon
            y: websiteIconY + 2,
            font: footerFont, // Adjust Y for alignment with the icon
            size: 8,
            color: rgb(0, 0, 0)
        });

        // Draw the phone icon and text
        page.drawImage(phoneIconImage, {
            x: phoneIconX,
            y: phoneIconY,
            width: iconSize,
            height: iconSize,
        });

        page.drawText('+91 76678 96481', {
            x: phoneIconX + iconSize + 5,
            y: phoneIconY + 2,
            size: footerFontSize,
            font: footerFont,
            color: rgb(0, 0, 0),
        });

        // Draw the email icon and text
        page.drawImage(emailIconImage, {
            x: emailIconX,
            y: emailIconY,
            width: iconSize,
            height: iconSize,
        });

        page.drawText('info@europass.in', {
            x: emailIconX + iconSize + 5,
            y: emailIconY + 2,
            size: footerFontSize,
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