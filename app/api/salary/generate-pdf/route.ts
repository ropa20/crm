import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const salary = JSON.parse(body.content); // Parse the incoming JSON string

    const {
      employeeId,
      employeeName,
      jobRole,
      department,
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

    const totalEarnings =
      Number(basicSalary) +
      Number(hra) +
      Number(telephoneReimbursement) +
      Number(bonus) +
      Number(lta) +
      Number(specialAllowancePetrolAllowance) +
      Number(incentive);

    const totalDeductions =
      Number(incomeTax) + Number(providentFund) + Number(professionalTax);

    const netPayment = totalEarnings - totalDeductions;

    // Create a PDF document
    const pdfDoc = await PDFDocument.create();
    const timesRomanFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();
    const fontSize = 12;

    // Add logo image
    const logoPath = path.resolve('public', 'logo.png'); // Adjust the path as per your folder structure
    const logoBytes = fs.readFileSync(logoPath);
    const logoImage = await pdfDoc.embedPng(logoBytes);

    const logoDims = logoImage.scale(0.1); // Adjust size of the logo
    const logoX = 50;
    const logoY = height - logoDims.height - 20; // Leave some margin from the top

    page.drawImage(logoImage, {
      x: logoX,
      y: logoY,
      width: logoDims.width,
      height: logoDims.height,
    });

    // Add logo watermark
    const watermarkDims = logoImage.scale(0.5); // Larger size for watermark
    page.drawImage(logoImage, {
      x: width / 2 - watermarkDims.width / 2,
      y: height / 2 - watermarkDims.height / 2,
      width: watermarkDims.width,
      height: watermarkDims.height,
      opacity: 0.1, // Transparent watermark
    });

    // Add header (Company Name and Address)
    const headerY = logoY - 30; // Adjust based on logo height
    page.drawText('Europass Immigration (OPC) Private Limited', {
      x: logoX + logoDims.width + 10,
      y: headerY,
      size: 14,
      font: boldFont,
      color: rgb(0.06, 0.02, 0.25), // #0F0440 in RGB
    });
    page.drawText('Office No. 606, 6th Floor, Verma Centre,', {
      x: 120,
      y: headerY - 20,
      size: fontSize,
      font: timesRomanFont,
      color: rgb(0.06, 0.02, 0.25),
    });
    page.drawText('Boring Road, Patna, Bihar - 800001', {
      x: 120,
      y: headerY - 35,
      size: fontSize,
      font: timesRomanFont,
      color: rgb(0.06, 0.02, 0.25),
    });

    // Payslip of the Month
    const payslipY = headerY - 60;
    page.drawText(`Payslip of the Month: ${salaryDate}`, {
      x: width / 2 - 100,
      y: payslipY,
      size: fontSize,
      font: boldFont,
      color: rgb(0.2, 0.4, 0.8),
    });

    // Function to draw tables
    const drawTable = (table : any, x : any, y : any, columnWidths : any) => {
      const rowHeight = 20;

      // Draw header row
      page.drawRectangle({
        x,
        y: y - rowHeight,
        width: columnWidths.reduce((a : any, b : any) => a + b, 0),
        height: rowHeight,
        color: rgb(0.8, 0.8, 0.8),
      });

      table[0].forEach((cell : any, i : any) => {
        page.drawText(cell, {
          x: x + (i > 0 ? columnWidths.slice(0, i).reduce((a : any, b : any) => a + b, 0) : 0) + 5,
          y: y - 15,
          size: fontSize,
          font: boldFont,
        });
      });

      // Draw rows
      table.slice(1).forEach((row : any, rowIndex : any) => {
        const rowY = y - (rowIndex + 1) * rowHeight - rowHeight;

        row.forEach((cell : any, colIndex : any) => {
          const cellX = x + (colIndex > 0 ? columnWidths.slice(0, colIndex).reduce((a : any, b : any) => a + b, 0) : 0);

          page.drawRectangle({
            x: cellX,
            y: rowY,
            width: columnWidths[colIndex],
            height: rowHeight,
            borderColor: rgb(0.8, 0.8, 0.8),
          });

          page.drawText(cell.toString(), {
            x: cellX + 5,
            y: rowY + 5,
            size: fontSize,
            font: timesRomanFont,
          });
        });
      });
    };

    // Employee Details Table
    const employeeDetailsTable = [
      ['Employee ID', employeeId],
      ['Employee Name', employeeName],
      ['Job Role', jobRole],
      ['Department', department],
      ['Location', location],
    ];
    drawTable(employeeDetailsTable, 50, payslipY - 30, [150, 300]);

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
    drawTable(earningsTable, 50, payslipY - 180, [250, 200]);

    // Deductions Table
    const deductionsTable = [
      ['Deduction Component', 'Amount'],
      ['Income Tax', incomeTax],
      ['Provident Fund', providentFund],
      ['Professional Tax', professionalTax],
    ];
    drawTable(deductionsTable, 50, payslipY - 400, [250, 200]);

    // Net Payment
    page.drawRectangle({
      x: 50,
      y: payslipY - 570,
      width: 500,
      height: 30,
      borderColor: rgb(0, 0, 0),
    });
    page.drawText(`Net Salary: Rs ${netPayment.toFixed(2)}`, {
      x: 55,
      y: payslipY - 565,
      size: fontSize,
      font: boldFont,
    });

    // Save and send PDF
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
