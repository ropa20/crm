import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

export async function POST(req: Request) {
  try {
    const executablePath = await chromium.executablePath();

    if (!executablePath) {
      throw new Error("Chromium executable not found");
    }

    const browser = await puppeteer.launch({
      args: chromium.args,
      executablePath,
      headless: chromium.headless,
    });

    const page = await browser.newPage();
    const targetUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/invoice/invoicePdf/677bd9d3dfc22d5f39cf2d6e`;

    console.log("Navigating to:", targetUrl);
    await page.goto(targetUrl, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({ format: "A4" });

    await browser.close();

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=download.pdf",
      },
    });
  } catch (error: any) {
    console.error("Error generating PDF:", error);

    return new Response(
      JSON.stringify({ error: "Failed to generate PDF", details: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
