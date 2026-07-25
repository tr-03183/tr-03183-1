import Vinyl from 'vinyl';
import express, { Application } from 'express';
import { Server } from 'http';
import { printAccessiblePdf, prepareAsciidocPage, padTocLeaderDots } from 'accessible-pdf-printer';

const PORT = 3000;

export async function printPdf(file: Vinyl): Promise<Vinyl> {
  console.info("Printing: file:///" + file.path);
  const app: Application = express();
  app.use(express.static(file.dirname));

  const serverURL = `http://localhost:${PORT}`;
  const server: Server = app.listen(PORT, () => {
    console.log(`Running print server ${serverURL}/${file.basename}`);
  });

  const data = await printAccessiblePdf(`${serverURL}/${file.basename}`, {
    // On Ubuntu 24.04 Puppeteer doesn't seem to auto-detect the browser, so
    // this fallback covers that without impacting environments where it works.
    // Run `apt install chromium-browser` first.
    fallbackLaunchOptions: { executablePath: "/usr/bin/chromium-browser", headless: true },
    stylesheetUrls: ["./stylesheets/print.css"],
    tslibUrl: "./tslib/tslib.js",
    pagedPolyfillUrl: "./pagedjs/dist/paged.polyfill.js",
    debugHtmlOutputPath: "./dist/out.html",
    beforePagination: prepareAsciidocPage,
    afterPagination: padTocLeaderDots,
  });

  await server.close();

  return new Vinyl({
    path: file.basename.replace(".html", ".pdf"),
    contents: Buffer.from(data),
  });
}
