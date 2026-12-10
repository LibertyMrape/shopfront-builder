/**
 * Capture real README screenshots from a running app in a mobile viewport.
 *   npm run build && npm start   (in another terminal; or set BASE_URL)
 *   npm run screenshots
 * Images are written to docs/screenshots/.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, devices, type Page } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.join(process.cwd(), "docs", "screenshots");

async function shot(page: Page, name: string) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  console.log(`  ✓ ${path.relative(process.cwd(), file)}`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const device = { ...devices["iPhone 13"], defaultBrowserType: undefined };
  const owner = await browser.newContext({ ...device, baseURL: BASE_URL });
  const page = await owner.newPage();

  await page.goto("/");
  await shot(page, "01-landing");

  await page.goto("/create");
  await page.getByTestId("description").fill("I sell fresh vegetables and eggs in Harare, delivery on weekends");
  await shot(page, "02-describe");

  await page.getByRole("tab", { name: /guided/i }).click();
  await page.getByRole("button", { name: /grocery/i }).click();
  await shot(page, "03-wizard");
  await page.getByRole("tab", { name: /describe/i }).click();

  await page.getByRole("button", { name: /generate my shop/i }).click();
  await page.waitForURL(/\/admin\//);
  await page.getByRole("status").waitFor({ state: "detached" }); // "shop is ready" toast
  await page.getByLabel("Shop name").fill("Mai Tendai's Fresh Veg");
  await page.getByLabel("WhatsApp").fill("+263 77 555 0101");
  await shot(page, "04-editor-details");

  await page.getByRole("tab", { name: "Products" }).click();
  await page.getByRole("button", { name: /Tomatoes/ }).first().click();
  await shot(page, "05-editor-products");

  await page.getByTestId("publish").click();
  await page.getByTestId("qr-code").waitFor();
  await page.getByTestId("shop-url").filter({ hasText: "mai-tendais-fresh-veg" }).waitFor();
  await page.waitForTimeout(2800); // let the toast fade
  await shot(page, "06-share-qr");

  const shopPath = new URL((await page.getByTestId("shop-url").textContent())!.trim()).pathname;
  const adminPath = new URL(page.url()).pathname;

  const customerCtx = await browser.newContext({ ...device, baseURL: BASE_URL });
  const c = await customerCtx.newPage();
  await c.goto(shopPath);
  await shot(c, "07-storefront");

  await c.getByRole("button", { name: "Add Tomatoes" }).click();
  await c.getByRole("button", { name: "Add one Tomatoes" }).click();
  await c.getByRole("button", { name: /^Add Free-range Eggs/ }).click();
  await c.getByRole("button", { name: /^Add Covo/ }).click();
  await c.getByRole("button", { name: "ZWG" }).click(); // show prices in local currency
  await c.getByTestId("view-cart").click();
  await shot(c, "08-cart-local-currency");

  await c.getByTestId("checkout").click();
  await c.waitForURL(/checkout/);
  await c.getByRole("button", { name: "USD" }).click(); // back to dollars for checkout
  await c.getByLabel("Name").fill("Tariro Moyo");
  await c.getByLabel("Mobile-money number").fill("+263 77 123 4567");
  await c.getByRole("radio").nth(1).check();
  await c.getByLabel("Delivery address").fill("14 Fife Avenue, Avondale");
  await shot(c, "09-checkout");

  await c.getByTestId("pay").click();
  const dialog = c.getByRole("dialog", { name: "Confirm payment" });
  await dialog.getByRole("button", { name: "Digit 4" }).click();
  await dialog.getByRole("button", { name: "Digit 2" }).click();
  await shot(c, "10-pin-confirm");
  await dialog.getByRole("button", { name: "Digit 4" }).click();
  await dialog.getByRole("button", { name: "Digit 2" }).click();
  await c.waitForURL(/\/order\//);
  await shot(c, "11-order-confirmed");

  await page.goto(`${adminPath}/orders`);
  await shot(page, "12-orders-dashboard");

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
