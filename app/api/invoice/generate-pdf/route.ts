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

    // Check for serverless environment (Vercel)
    const isVercel = process.env.VERCEL === '1';

    if (isVercel) {
      console.log('Running on Vercel, installing Playwright dependencies...');
      // Dynamically install playwright browsers for Vercel deployment
      await installPlaywrightBrowsers();
    }

    // Launch the Playwright Chromium browser
    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();

    // Handle page console logs and errors for debugging
    page.on('console', (msg: any) => console.log('PAGE LOG:', msg.text()));
    //@ts-ignore
    page.on('error', (err: any) => console.error('PAGE ERROR:', err));

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    if (!baseUrl) {
      throw new Error('Base URL is not defined in environment variables');
    }

      // Navigate to the invoice page
      await page.goto(`${baseUrl}/invoicePdf/${id}`, {
        waitUntil: 'domcontentloaded', // Wait for the page DOM to load
        timeout: 120000, // Increased timeout
      });

      // Ensure that the necessary selector is present indicating the page is ready
      await page.waitForSelector('.invoice-container', { timeout: 120000 });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
    });

    await browser.close();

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

async function installPlaywrightBrowsers() {
  try {
    const { execSync } = require('child_process');
    console.log('Installing Playwright browsers...');
    execSync('npx playwright install', { stdio: 'inherit' });
  } catch (error) {
    console.error('Error installing Playwright browsers:', error);
    throw new Error('Failed to install Playwright browsers');
  }
}
