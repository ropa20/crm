import puppeteer from "puppeteer";

export const POST = async (req: Request) => {
  try {
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Invoice ID is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const baseUrl = "https://europass-admin.vercel.app";
    const browser = await puppeteer.launch({
      headless: true, // headless mode should be true for production
      args: ['--no-sandbox', '--disable-setuid-sandbox',
              '--disable-dev-shm-usage', 
              '--single-process', ],});
console.log(baseUrl);

    const page = await browser.newPage();

    // Set a larger viewport for rendering
    await page.setViewport({ width: 1280, height: 800 });

    // Ensure external resources like images and CSS are not blocked
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      if (['image', 'stylesheet', 'font'].includes(request.resourceType())) {
        request.continue();
      } else {
        request.continue();
      }
    });

    console.log(`Navigating to: ${baseUrl}/invoicePdf/${id}`);
    await page.goto(`${baseUrl}/invoicePdf/${id}`, {
      waitUntil: "domcontentloaded",
      timeout: 180000, // Extended timeout for larger content
    });

    // Wait for a specific element that signifies page readiness
    await page.waitForSelector('.invoice-container', { timeout: 120000 });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,  // Ensure background images are included
    });

    await browser.close();

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=Invoice_${id}.pdf`,
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);

    return new Response(JSON.stringify({ error: "Failed to generate PDF" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
