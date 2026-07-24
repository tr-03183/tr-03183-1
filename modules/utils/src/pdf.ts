import Vinyl from 'vinyl';
import puppeteer from 'puppeteer';
import express, { Express } from 'express';
import { Application } from 'express';
import { Server } from 'http';
import { setTimeout } from "timers/promises";

const PORT = 3000;


export async function printPdf(file: Vinyl): Promise<Vinyl> {


  let pdfOptions: any = {
    preferCSSPageSize: true,
    outline: true,
    tagged: false
  }



  console.info("Printing: file:///" + file.path)
  let app: Application = express();

  app.use(express.static(file.dirname));

  const serverURL = `http://localhost:${PORT}`;

  let server: Server = app.listen(PORT, () => {
    console.log(`Running print server ${serverURL}/${file.basename}`);
  });

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true
    });
  } catch (e) {
    // On Ubuntu 24.04 it does not seem to be able to auto-detect the browser,
    // so I added this as a fix without impacting people where it does work.
    // Run `apt install chromium-browser` first.
    console.error("Error launching browser, re-trying with explicit path")
    browser = await puppeteer.launch({
      executablePath: "/usr/bin/chromium-browser",
      headless: true
    });
  }
  const page = await browser.newPage();
  await page.setCacheEnabled(false);

  // page.on('console', msg => console.log('PAGE LOG:', msg.text()));


  await page.goto("http://localhost:3000/" + file.basename, {
    waitUntil: 'networkidle2',
  });


  let window: any;

  await page.evaluate(() => {

    //Deactivate automatic preview
    window.PagedConfig = {
      auto: false
    };

    //Clean Styles
    document.querySelectorAll("head link").forEach(e => e.remove());

    // Prepare TOC
    let toc = document.querySelector("#toc");
    if (toc !== null) {
      document.querySelector(".toc-page")?.appendChild(toc);
    }

  });



  await page.addStyleTag({ url: `./stylesheets/print.css` });
  await page.addScriptTag({ url: `./tslib/tslib.js` });
  await page.addScriptTag({ url: `./pagedjs/dist/paged.polyfill.js` });

  let Paged: any;





  await page.evaluate(() => {
    // Fix Headings - Remove trailing dots and colons
    const regExHeading = new RegExp("^([\\dA-Z]+)" + "\\.?(\\d*)" + "\\.?(\\d*)" + "\\.?(\\d*)" + "\\.?(\\d*)" + "[\\.:]\\s+(.*)$");

    function refactorHeading(e: Element) {

      let matches = e.textContent.match(regExHeading);
      let headingNumbering: String[] = [];
      matches?.forEach((e: string, idx: number) => {
        if (idx > 0 && idx < matches.length - 1 && e !== undefined && e.length > 0) {
          headingNumbering.push(e);
        }
      });

      if (matches != undefined) {
        let number = document.createElement("span") as HTMLSpanElement;
        let caption = document.createElement("span") as HTMLSpanElement;

        number.textContent = `${headingNumbering.join(".")} `;
        number.className = "heading-number";
        caption.textContent = `${matches[matches.length - 1]}`;
        caption.className = "heading-caption"

        e.textContent = "";
        e.appendChild(number);
        e.appendChild(caption);
      }
    }

    document.querySelectorAll("h2, h3, h4, h5, h6").forEach(e => refactorHeading(e));

    document.querySelectorAll(".toc-page a").forEach(e => {
      refactorHeading(e);


      let padding = document.createElement("span");
      padding.className = "toc-padding"
      e.appendChild(padding);


      let pageRef = document.createElement("span");
      pageRef.className = "toc-ref"
      pageRef.setAttribute("ref", e.getAttribute("href") || "");

      e.appendChild(pageRef)
    });

  });

  await page.evaluate(() => {

    let previewer: any = new Paged.Previewer();
    return previewer.preview()

  });


  // Add TOC-Padding
  await page.evaluate(() => {

    let tocPage = document.querySelector(".toc-page")
    if (tocPage != undefined) {

      const dot = document.createElement("a");
      dot.textContent = ".";
      tocPage.appendChild(dot);
      let dotWidth = dot.getBoundingClientRect().width;
      dot.remove();



      document.querySelectorAll(".toc-page a .toc-padding").forEach((e) => {

        let numDots = e.getBoundingClientRect().width / dotWidth;

        e.textContent = ".".repeat(numDots)

      });
    }
  });

  await page.evaluate(() => {

    let tables = document.querySelectorAll('table[data-split-original="true"]')
    if (tables != undefined) {
      tables.forEach((table) => {

        let data_ref = table.getAttribute("data-ref");
        let tables_split = document.querySelectorAll('table[data-ref="' + data_ref + '"]');


        let thead = table.querySelector("thead");

        let cols: number[] = [];

        let firstRow = table.querySelector("tr");

        firstRow?.querySelectorAll("th,td").forEach(
          cell => {
            cols.push(cell.getBoundingClientRect().width);
          }
        )

        tables_split.forEach(table_split => {
          if (table_split !== table) {

            if (thead !== null) {
              table_split.insertBefore(thead.cloneNode(true), table_split.querySelector("tbody"));
            }

            table_split.querySelectorAll("tr").forEach(tr => {
              tr.querySelectorAll("td").forEach((td, idx) => {
                td.style.width = cols[idx] + "px";
              });

            });

          }
        });


      });

    }
  });


  let fs = await import('fs')

  let data: Uint8Array = await page.pdf(pdfOptions);

  await fs.writeFile("./dist/out.html", "" + await page.content(), () => { });


  await browser.close();

  await server.close();

  let result: Vinyl = new Vinyl({
    path: file.basename.replace('.html', '.pdf'),
    contents: Buffer.from(data)
  });

  return result;
}

