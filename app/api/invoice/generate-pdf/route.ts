import { chromium } from 'playwright'; // Use playwright instead of playwright-core for both cases
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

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

    // Determine if we are in a serverless environment (like Vercel)
    const isServerless = process.env.VERCEL === '1'; // Vercel has a VERCEL env variable

    // Set up the executable path for Playwright based on the environment
    const executablePath =
      isServerless
        ? path.join('/usr/local/bin', 'chromium') // Vercel default path
        : undefined; // Let Playwright auto-detect on local

    // Launch the Playwright Chromium browser
    const browser = await chromium.launch({
      headless: true,
      executablePath,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu', // Important for environments like Vercel
      ],
    });

    const page = await browser.newPage();

    // Handle page console logs and errors for debugging
    page.on('console', (msg) => console.log('PAGE LOG:', msg.text()));
    //@ts-ignore
    page.on('error', (err) => console.error('PAGE ERROR:', err));

    try {
      // Ensure base URL is correctly set in both environments
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
      if (!baseUrl) {
        throw new Error('Base URL is not defined in environment variables');
      }

      // Navigate to the invoice page
      await page.goto(`${baseUrl}/invoice/invoicePdf/${id}`, {
        waitUntil: 'domcontentloaded', // Wait for the page DOM to load
        timeout: 120000, // Increased timeout
      });

      // Ensure that the necessary selector is present indicating the page is ready
      await page.waitForSelector('.invoice-container', { timeout: 120000 });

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
