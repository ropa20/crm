import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { toWords } from 'number-to-words';  // To convert number to words

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const salary = JSON.parse(body.content);

        const parseNumber = (value: any) => isNaN(Number(value)) ? 0 : Number(value);

        const {
            employeeId,
            employeeName,
            department,
            designation,
            location,
            salaryDate,
            dob,
            doj,
            gender,
            bankAccountNumber,
            pan
        } = salary;

        const basicSalary = parseNumber(salary.basicSalary);
        const hra = parseNumber(salary.hra);
        const telephoneReimbursement = parseNumber(salary.telephoneReimbursement);
        const bonus = parseNumber(salary.bonus);
        const lta = parseNumber(salary.lta);
        const specialAllowancePetrolAllowance = parseNumber(salary.specialAllowancePetrolAllowance);
        const incentive = parseNumber(salary.incentive);
        const incomeTax = parseNumber(salary.incomeTax);
        const providentFund = parseNumber(salary.providentFund);
        const professionalTax = parseNumber(salary.professionalTax);
        const lop = parseNumber(salary.lop);

        const totalEarnings =
            basicSalary +
            hra +
            telephoneReimbursement +
            bonus +
            lta +
            specialAllowancePetrolAllowance +
            incentive;

        const totalDeductions = incomeTax + providentFund + professionalTax + lop;

        const netPayment = totalEarnings - totalDeductions;

        // Corrected Net Salary to Words Conversion
        //@ts-ignore
        const convertToWords = (num) => {
            const crore = Math.floor(num / 10000000);  // 1 Crore = 10,000,000
            const lakhs = Math.floor(num / 100000);
            const thousands = Math.floor((num % 100000) / 1000);
            const hundreds = Math.floor((num % 1000) / 100);
            const remainder = num % 100;

            let words = '';
            if (crore > 0) words += toWords(crore) + ' Crore ';
            if (lakhs > 0) words += toWords(lakhs) + ' Lakhs ';
            if (thousands > 0) words += toWords(thousands) + ' Thousand ';
            if (hundreds > 0) words += toWords(hundreds) + ' Hundred ';
            if (remainder > 0) words += toWords(remainder);

            return words.trim().replace(/\b\w/g, (char) => char.toUpperCase());
        }

        const netSalaryInWords = convertToWords(netPayment);

        // Create a PDF document
        const pdfDoc = await PDFDocument.create();
        const timesRomanFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);


        const page = pdfDoc.addPage([600, 900]);
        const { width, height } = page.getSize();
        const fontSize = 12;

        // Add logo image
        const logoPath = path.resolve('public', 'logo.png');
        const logoBytes = fs.readFileSync(logoPath);
        const logoImage = await pdfDoc.embedPng(logoBytes);

        const logoDims = logoImage.scale(0.1);
        const logoX = 50;
        const logoY = height - logoDims.height - 20;

        page.drawImage(logoImage, {
            x: logoX,
            y: logoY,
            width: logoDims.width,
            height: logoDims.height,
        });

        // Header (Company Name and Address)
        const headerX = logoX + logoDims.width + 10;
        const headerY = logoY + logoDims.height - 10;

        page.drawText('Europass Immigration Private Limited', {
            x: headerX,
            y: headerY,
            size: 14,
            font: boldFont,
            color: rgb(0.06, 0.02, 0.25),
        });
        page.drawText('Office No. 606, 6th Floor, Verma Centre,', {
            x: headerX,
            y: headerY - 15, // Reduced spacing
            size: fontSize,
            font: timesRomanFont,
            color: rgb(0.06, 0.02, 0.25),
        });
        page.drawText('Boring Road, Patna, Bihar - 800001', {
            x: headerX,
            y: headerY - 30, // Reduced spacing
            size: fontSize,
            font: timesRomanFont,
            color: rgb(0.06, 0.02, 0.25),
        });

        // Payslip Header
        const payslipY = headerY - 55; // Further reduced spacing
        const salaryMonth = new Date(salaryDate).toLocaleString('default', {
            month: 'long',
            year: 'numeric',
        });
        page.drawText(`Payslip of the Month: ${salaryMonth}`, {
            x: width / 2 - 100,
            y: payslipY,
            size: 12, // Slightly smaller size
            font: boldFont,
            color: rgb(0.2, 0.4, 0.8),
        });

        // Top Right Corner Timestamp (Small Font)
        const pdfDownloadedAt = new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });

        page.drawText(`Downloaded At: ${pdfDownloadedAt}`, {
            x: width - 150,
            y: height - 10,
            size: 8,
            font: timesRomanFont,
            color: rgb(0.5, 0.5, 0.5),
        });

        // Draw Table Function
        const drawTable = (table: any, x: number, y: number, columnWidths: number[], headerColor: any) => {
            const rowHeight = 25; // Increased row height for vertical centering
            const headerFontSize = 12; // Smaller font size for the headings

            // Draw header row
            page.drawRectangle({
                x,
                y: y - rowHeight,
                width: columnWidths.reduce((a, b) => a + b, 0),
                height: rowHeight,
                color: headerColor,
            });

            table[0].forEach((cell: string, i: number) => {
                const textWidth = boldFont.widthOfTextAtSize(cell, headerFontSize);
                const cellWidth = columnWidths[i];
                const textX = x + (i > 0 ? columnWidths.slice(0, i).reduce((a, b) => a + b, 0) : 0) + (cellWidth - textWidth) / 2;
                const textY = y - (rowHeight / 2) - (headerFontSize / 2); // Vertical centering calculation

                page.drawText(cell?.toString() || '', {
                    x: textX,
                    y: textY,
                    size: headerFontSize,
                    font: boldFont,
                    color: rgb(1, 1, 1),
                });
            });

            // Draw rows
            table.slice(1).forEach((row: any, rowIndex: number) => {
                const rowY = y - (rowIndex + 1) * rowHeight - rowHeight;

                row.forEach((cell: string, colIndex: number) => {
                    const cellX = x + (colIndex > 0 ? columnWidths.slice(0, colIndex).reduce((a, b) => a + b, 0) : 0) + 5;
                    //@ts-ignore
                    const cellValue = cell === 0 ? '' : cell;

                    page.drawRectangle({
                        x: cellX - 5,
                        y: rowY,
                        width: columnWidths[colIndex],
                        height: rowHeight,
                        color: rgb(1, 1, 1),
                        borderColor: rgb(0.8, 0.8, 0.8),
                        borderWidth: 1,
                    });

                    page.drawText(cellValue?.toString() || '', {
                        x: cellX,
                        y: rowY + (rowHeight / 2) - (fontSize/2) , // Vertically center the text in each row
                        size: fontSize,
                        font: timesRomanFont,
                        color: rgb(0.06, 0.02, 0.25),
                    });
                });
            });
        };

        // Common X position for all tables
        const tableX = 50;
        const commonWidth = 500;  // Width for all tables and net salary box
        const columnWidth = commonWidth / 2;

        // Employee Details Table
        // Format dates to DD/MM/YYYY
      /*   const formatDate = (dateString: any) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
            const year = date.getFullYear();
            return `${month}/${day}/${year}`;
        }; */

        const formattedDob = (dob);
        const formattedDoj = (doj);

        const employeeDetailsTable = [
            ['Employee ID', employeeId],
            ['Employee Name', employeeName],
            ['Designation', designation],
            ['Department', department],
            ['Location', location],
            ['Date of Birth', formattedDob], // Use formatted date
            ['Date of Joining', formattedDoj], // Use formatted date
            ['Gender', gender],
            ['Bank Account No.', bankAccountNumber],
            ['PAN No.', pan],
        ];

        const employeeTableY = payslipY - 40;
        drawTable(employeeDetailsTable, tableX, employeeTableY, [columnWidth, columnWidth], rgb(0.2, 0.4, 0.8));

        // Separate gap sizes for each table
        const employeeEarningsGap = 280; // Gap between Employee Details and Earnings
        const earningsDeductionsGap = 230; // Gap between Earnings and Deductions

        // Earnings Table
        const earningsTable = [
            ['Earning Component', 'Amount'],
            ['Basic Salary', basicSalary],
            ['HRA', hra],
            ['Telephone Reimbursement', telephoneReimbursement],
            ['Bonus', bonus],
            ['LTA', lta],
            ['Special Allowance', specialAllowancePetrolAllowance],
            ['Incentive', incentive],
        ];

        const earningsTableY = employeeTableY - employeeEarningsGap;
        drawTable(earningsTable, tableX, earningsTableY, [columnWidth, columnWidth], rgb(0.2, 0.8, 0.2));

        // Deductions Table
        const deductionsTable = [
            ['Deduction Component', 'Amount'],
            ['Income Tax', incomeTax],
            ['Provident Fund', providentFund],
            ['Professional Tax', professionalTax],
            ['Loss Of Pay', lop || "Not Applicable"],
        ];

        const deductionsTableY = earningsTableY - earningsDeductionsGap;
        drawTable(deductionsTable, tableX, deductionsTableY, [columnWidth, columnWidth], rgb(0.8, 0.2, 0.2));

        // Net Payment
        const netSalaryBoxY = deductionsTableY - 200;
        page.drawRectangle({
            x: tableX,
            y: netSalaryBoxY,
            width: commonWidth,
            height: 40,
            color: rgb(0.2, 0.6, 0.2),
            borderColor: rgb(0, 0, 0),
            borderWidth: 1,
        });

        page.drawText(`Net Salary: Rs ${netPayment.toFixed(2)}`, { // Removed brackets around netSalaryInWords
            x: tableX + 5,
            y: netSalaryBoxY + 25, // Adjusted Y position
            size: 12, // Adjusted Font size
            font: boldFont,
            color: rgb(1, 1, 1),
        });
        // Display the net salary in words below the numerical value
        page.drawText(`(${netSalaryInWords})`, {
            x: tableX + 5,
            y: netSalaryBoxY + 8, // Adjusted Y position
            size: 10, // Adjusted Font size,
            font: boldFont,
            color: rgb(1, 1, 1),
        });
        let footerY = netSalaryBoxY - 150; // Initial calculation - Adjusted down

        // Check if footerY is too low, adjust if needed
        if (footerY < 50) {
            footerY = 50; // Minimum Y position for the footer
        }

      
  

        const footerText = "This is a system-generated salary slip and does not require a signature.";

        // Center the footer text within the content area (tableX to tableX + commonWidth)
        const textWidth = timesRomanFont.widthOfTextAtSize(footerText, 9);
        const footerX = tableX + (commonWidth - textWidth) / 2;

        page.drawText(footerText, {
            x: footerX,
            y: footerY - 6,
            size: 9,
            font: timesRomanFont,
            color: rgb(0.06, 0.02, 0.25),
        });

        // Save and return PDF
        const pdfBytes = await pdfDoc.save();
        return new Response(pdfBytes, {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': 'attachment; filename="salary-slip.pdf"',
            },
        });
    } catch (error: any) {
        console.error('Error generating PDF:', error);
        return new Response(JSON.stringify({ error: error.message }), { status: 400 });
    }
}