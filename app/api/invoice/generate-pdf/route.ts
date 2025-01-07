import { chromium } from 'playwright';
import { NextRequest, NextResponse } from 'next/server';

export const POST = async (req: NextRequest) => {
  try {
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return new NextResponse(
        JSON.stringify({ error: 'Invoice ID is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Launch the Playwright Chromium browser
    const browser = await chromium.launch({
      headless: false,  // Set to false for debugging
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();

    // Handle page console logs and errors for debugging
    page.on('console', (msg) => console.log('PAGE LOG:', msg.text()));
    //@ts-ignore
    page.on('error', (err : any) => console.error('PAGE ERROR:', err));

    try {
      // Navigate to the invoice page URL
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
      if (!baseUrl) {
        throw new Error('Base URL is not defined in environment variables');
      }

      await page.goto(`${baseUrl}/invoicePdf/${id}`, {
        waitUntil: 'domcontentloaded',  // Wait for the DOM to load
        timeout: 120000,  // Timeout after 120 seconds if the page doesn't load
      });

      // Wait for a specific selector to be visible indicating that the page is fully loaded
      await page.waitForSelector('.invoice-container', { timeout: 120000 });

      // Alternatively, wait for the JavaScript to finish executing
      await page.waitForFunction('document.querySelector("body").innerText.length > 0', {
        timeout: 120000,
      });

    } catch (err) {
      console.error('Page navigation failed:', err);
      await browser.close();
      return new NextResponse(
        JSON.stringify({ error: 'Failed to load the invoice page' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Generate PDF from the page
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
    });

    await browser.close();

    // Return the PDF as a response
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename=Invoice_${id}.pdf`,
      },
    });
  } catch (error) {
    console.error('Error generating PDF:', error);

    return new NextResponse(
      JSON.stringify({ error: 'Failed to generate PDF' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
