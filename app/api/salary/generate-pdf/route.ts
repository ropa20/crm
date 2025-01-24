import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const salary = JSON.parse(body.content);

    const {
      employeeId,
      employeeName,
      department,
      designation,
      location,
      salaryDate,
      basicSalary,
      hra,
      telephoneReimbursement,
      bonus,
      lta,
      specialAllowancePetrolAllowance,
      incentive,
      incomeTax,
      providentFund,
      professionalTax,
    } = salary;
    const lop = salary.lop || "N/A";
    const totalEarnings =
      Number(basicSalary) +
      Number(hra) +
      Number(telephoneReimbursement) +
      Number(bonus) +
      Number(lta) +
      Number(specialAllowancePetrolAllowance) +
      Number(incentive);

    const totalDeductions =
      Number(incomeTax) + Number(providentFund) + Number(professionalTax) + Number(lop);

    const netPayment = totalEarnings - totalDeductions;

    // Create a PDF document
    const pdfDoc = await PDFDocument.create();
    const timesRomanFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();
    const fontSize = 12;

// Add logo image
const logoPath = path.resolve('public', 'logo.png');
const logoBytes = fs.readFileSync(logoPath);
const logoImage = await pdfDoc.embedPng(logoBytes);

const logoDims = logoImage.scale(0.1);
const logoX = 50; // Starting x-coordinate for the logo
const logoY = height - logoDims.height - 20;

page.drawImage(logoImage, {
  x: logoX,
  y: logoY,
  width: logoDims.width,
  height: logoDims.height,
});

// Header (Company Name and Address) next to the logo
const headerX = logoX + logoDims.width + 10; // Adjusted x-coordinate to place text beside the logo
const headerY = logoY + logoDims.height - 10; // Align header text vertically with the logo

page.drawText('Europass Immigration (OPC) Private Limited', {
  x: headerX,
  y: headerY,
  size: 16,
  font: boldFont,
  color: rgb(0.06, 0.02, 0.25),
});
page.drawText('Office No. 606, 6th Floor, Verma Centre,', {
  x: headerX,
  y: headerY - 20,
  size: fontSize,
  font: timesRomanFont,
  color: rgb(0.06, 0.02, 0.25),
});
page.drawText('Boring Road, Patna, Bihar - 800001', {
  x: headerX,
  y: headerY - 35,
  size: fontSize,
  font: timesRomanFont,
  color: rgb(0.06, 0.02, 0.25),
});


    // Payslip Header
    const payslipY = headerY - 60;
    const salaryMonth = new Date(salaryDate).toLocaleString('default', {
      month: 'long',
    });

    page.drawText(`Payslip of the Month: ${salaryMonth}`, {
      x: width / 2 - 100,
      y: payslipY,
      size: 14,
      font: boldFont,
      color: rgb(0.2, 0.4, 0.8),
    });

    // Draw Table Function
    const drawTable = (table: any, x: number, y: number, columnWidths: number[], headerColor: any) => {
      const rowHeight = 25;

      // Draw header row
      page.drawRectangle({
        x,
        y: y - rowHeight,
        width: columnWidths.reduce((a, b) => a + b, 0),
        height: rowHeight,
        color: headerColor,
      });

      table[0].forEach((cell: string, i: number) => {
        page.drawText(cell, {
          x: x + (i > 0 ? columnWidths.slice(0, i).reduce((a, b) => a + b, 0) : 0) + 5,
          y: y - 18,
          size: fontSize,
          font: boldFont,
          color: rgb(1, 1, 1),
        });
      });

      // Draw rows (white background for all rows)
      table.slice(1).forEach((row: any, rowIndex: number) => {
        const rowY = y - (rowIndex + 1) * rowHeight - rowHeight;

        row.forEach((cell: string, colIndex: number) => {
          const cellX = x + (colIndex > 0 ? columnWidths.slice(0, colIndex).reduce((a, b) => a + b, 0) : 0);

          // Draw cell background
          page.drawRectangle({
            x: cellX,
            y: rowY,
            width: columnWidths[colIndex],
            height: rowHeight,
            color: rgb(1, 1, 1), 
            borderColor: rgb(0.8, 0.8, 0.8),
            borderWidth: 1,
          });

          // Draw cell text
          page.drawText(cell.toString(), {
            x: cellX + 5,
            y: rowY + 5,
            size: fontSize,
            font: timesRomanFont,
            color: rgb(0.06, 0.02, 0.25),
          });
        });
      });
    };

    // Employee Details Table
    const employeeDetailsTable = [
      ['Employee ID', employeeId],
      ['Employee Name', employeeName],
      ['Designation', designation],
      ['Department', department],
      ['Location', location],
      ['Loss Of Pay',lop],
    ];
    drawTable(employeeDetailsTable, 50, payslipY - 30, [200, 300], rgb(0.2, 0.4, 0.8));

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
    drawTable(earningsTable, 50, payslipY - 200, [250, 200], rgb(0.2, 0.8, 0.2));

    // Deductions Table
    const deductionsTable = [
      ['Deduction Component', 'Amount'],
      ['Income Tax', incomeTax],
      ['Provident Fund', providentFund],
      ['Professional Tax', professionalTax],
    ];
    drawTable(deductionsTable, 50, payslipY - 400, [250, 200], rgb(0.8, 0.2, 0.2));

    // Net Payment
    const netSalaryBoxY = payslipY - 570;
    page.drawRectangle({
      x: 50,
      y: netSalaryBoxY,
      width: 500,
      height: 40,
      color: rgb(0.2, 0.6, 0.2),
      borderColor: rgb(0, 0, 0),
      borderWidth: 1,
    });

    page.drawText(`Net Salary: Rs ${netPayment.toFixed(2)}`, {
      x: 55,
      y: netSalaryBoxY + 10,
      size: 14,
      font: boldFont,
      color: rgb(1, 1, 1),
    });

    // Footer
    const footerY = 90;
// Phone icon and number
const phoneIconPath = path.resolve('public', 'telephone.png');
const phoneIconBytes = fs.readFileSync(phoneIconPath);
const phoneIconImage = await pdfDoc.embedPng(phoneIconBytes);
const phoneIconDims = phoneIconImage.scale(0.03);

page.drawImage(phoneIconImage, {
  x: 50,
  y: footerY - 20,
  width: phoneIconDims.width,
  height: phoneIconDims.height,
});

page.drawText('+91 76678 96481', {
  x: 50 + phoneIconDims.width + 5,
  y: footerY - 15,
  size: 10,
  font: timesRomanFont,
  color: rgb(0.06, 0.02, 0.25),
});

// Email icon and address
const emailIconPath = path.resolve('public', 'gmail.png');
const emailIconBytes = fs.readFileSync(emailIconPath);
const emailIconImage = await pdfDoc.embedPng(emailIconBytes);
const emailIconDims = emailIconImage.scale(0.03);

page.drawImage(emailIconImage, {
  x: 50,
  y: footerY - 45,
  width: emailIconDims.width,
  height: emailIconDims.height,
});

page.drawText('info@europass.in', {
  x: 50 + emailIconDims.width + 5,
  y: footerY - 40,
  size: 10,
  font: timesRomanFont,
  color: rgb(0.06, 0.02, 0.25),
});

// Centered footer message
const footerMessage = 'This is a system-generated payslip and does not require a signature.';
const textWidth = timesRomanFont.widthOfTextAtSize(footerMessage, 10);

page.drawText(footerMessage, {
  x: (width - textWidth) / 2, // Center the text horizontally
  y: footerY - 70, 
  size: 10,
  font: timesRomanFont,
  color: rgb(0, 0, 0),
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
