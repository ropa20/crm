// /app/api/invoice/generate-pdf/route.ts
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { url } = body;
    if (!url) {
      return new Response(JSON.stringify({ error: 'URL is required' }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const browser = await puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,    });

    const page = await browser.newPage();

    // Set the viewport size (optional, but can help with consistent rendering)
    await page.setViewport({ width: 1280, height: 800 });

    // Increase the timeout for navigation and rendering
    console.log('Navigating to:', url);
    await page.goto(url, { 
      waitUntil: 'domcontentloaded', 
      timeout: 120000 // 2 minutes timeout for loading the page
    });

    // Wait for the main content to load
    await page.waitForSelector('.invoice-container', { timeout: 120000 }); // Replace with a unique selector for your content

    // Increase the timeout for generating the PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,  // Ensure background images are included
      timeout: 120000, // 2 minutes timeout for PDF generation
    });

    await browser.close();

    return new Response(pdfBuffer, {
      status: 200,
      headers: { "Content-Type": "application/pdf" },
    });
  } catch (error : any) {
    console.error(error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate PDF', details: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
