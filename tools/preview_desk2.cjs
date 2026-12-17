// Render the actual viewer and verify that the model loads only on request.
const puppeteer = require("puppeteer-core");
const assert = require("node:assert/strict");
const path = require("node:path");

async function main() {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || "/usr/bin/google-chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage();
      await page.setViewport({ width, height: 850 });
      let requests = 0;
      let videos = 0;
      await page.setRequestInterception(true);
      page.on("request", request => {
        const url = new URL(request.url());
        if (url.pathname.endsWith("/desk2/scene.glb")) requests++;
        if (url.pathname.endsWith("/desk2/rgb.mp4")) videos++;
        if (url.pathname.startsWith("/assets/desk2/") || url.pathname.startsWith("/static/") ||
            ["/", "/site.js", "/content.js", "/desk-viewer.js"].includes(url.pathname)) {
          request.continue();
        } else {
          request.abort();
        }
      });
      await page.goto(process.argv[2] || "http://127.0.0.1:8000/");
      await page.$eval("#desk-rgb", el => el.scrollIntoView({block: "center"}));
      assert.equal(videos, 0);
      assert(await page.evaluate(() => document.querySelector("#desk-rgb").getBoundingClientRect().bottom <
        document.querySelector("#desk-viewer").getBoundingClientRect().top));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.$eval("#desk-rgb", el => el.play());
      await page.waitForFunction(() => document.querySelector("#desk-rgb").currentTime > 0.2);
      await page.$eval("#desk-rgb", el => el.pause());
      assert(videos > 0);
      if (width === 1280) {
        await page.addStyleTag({content: "#desk-viewer{width:1200px;aspect-ratio:16/9;border-radius:0;position:relative}"});
      }
      await page.$eval("#desk-load", el => el.scrollIntoView({block: "center"}));
      assert.equal(requests, 0);
      await page.click("#desk-load");
      const canvas = await page.waitForSelector("#desk-viewer canvas", {timeout: 10000});
      assert.equal(requests, 1);
      const rgb = await canvas.screenshot({type: "webp", quality: 86});
      await page.click("#desk-surface");
      assert(!Buffer.from(rgb).equals(await canvas.screenshot({type: "webp", quality: 86})));
      if (width === 1280) {
        require("node:fs").writeFileSync(path.join(__dirname, "../assets/desk2/preview.webp"), rgb);
      }
      console.log(width, "px: RGB playback, lazy loading and geometry toggle passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
