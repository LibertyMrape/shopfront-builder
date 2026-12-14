import { expect, test, type Page } from "@playwright/test";

/** Saves a phone-sized picture of each main screen, for design review and store listings. */
async function shot(page: Page, name: string) {
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `screenshots/${name}.png` });
}

/** Create a fresh owner account; "Build my shop" sends signed-out visitors here first. */
async function signUp(page: Page, name = "Rudo Owner") {
  await expect(page).toHaveURL(/\/signin/);
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(`owner-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`);
  await page.getByLabel("Password").fill("a-strong-password");
  await page.getByTestId("auth-submit").click();
}

test("owner creates and publishes a shop, customer buys, owner sees the order", async ({ page }) => {
  // 1. Owner signs up, describes the business and lets the AI build the shop
  await page.goto("/");
  await shot(page, "01-home");
  await page.getByTestId("cta-create").click();
  await shot(page, "02-sign-up");
  await signUp(page);
  await page.waitForURL(/\/create$/);
  await shot(page, "03-create");
  await page.getByTestId("description").fill("I sell fresh vegetables and eggs in Harare, delivery on weekends");
  await page.getByRole("button", { name: /generate my shop/i }).click();

  await page.waitForURL(/\/admin\/[\w-]+/);
  const adminUrl = new URL(page.url());
  await expect(page.getByTestId("status-badge")).toHaveText(/draft/i);
  await shot(page, "04-editor");

  // 2. Owner tweaks the name, turns on EcoCash, then publishes
  await page.getByLabel("Shop name").fill("E2E Fresh Veg");
  await page.getByRole("tab", { name: "Payments" }).click();
  await page.getByTestId("payments-ecocash").check();
  await page.getByLabel("EcoCash number or merchant code").fill("+263 77 000 1111");
  await page.getByTestId("publish").click();
  await expect(page.getByTestId("status-badge")).toHaveText(/live/i);
  await expect(page.getByTestId("qr-code").locator("svg")).toBeVisible();
  // renaming a draft moves its URL to the new name
  await expect(page.getByTestId("shop-url")).toContainText("/s/e2e-fresh-veg");
  const shopUrl = (await page.getByTestId("shop-url").textContent())!.trim();
  expect(shopUrl).toMatch(/\/s\/[a-z0-9-]+$/);
  const shopPath = new URL(shopUrl).pathname;
  await shot(page, "05-share");

  // 3. Customer opens the public shop (fresh context = no owner cookie)
  const customer = await page.context().browser()!.newContext();
  const shopper = await customer.newPage();
  await shopper.goto(shopPath);
  await expect(shopper.getByTestId("shop-name")).toHaveText("E2E Fresh Veg");
  await shot(shopper, "06-storefront");

  await shopper.getByRole("button", { name: "Add Tomatoes" }).click();
  await shopper.getByRole("button", { name: "Add one Tomatoes" }).click();
  await shopper.getByRole("button", { name: /^Add Free-range Eggs/ }).click();
  await shopper.getByTestId("view-cart").click();
  await shot(shopper, "07-cart");
  await shopper.getByTestId("checkout").click();

  // 4. Checkout with home delivery
  await shopper.waitForURL(/\/checkout$/);
  await shopper.getByLabel("Name").fill("Tariro Moyo");
  await shopper.getByLabel("Phone number").fill("+263 77 123 4567");
  await shopper.getByRole("radio").nth(1).check(); // home delivery
  await shopper.getByLabel("Delivery address").fill("12 Samora Machel Ave, Harare");

  // 5. Pay by EcoCash: the code from the SMS is required
  await shopper.getByTestId("pay-ecocash").check();
  await expect(shopper.getByTestId("ecocash-number")).toHaveText("+263 77 000 1111");
  await shot(shopper, "08-checkout");
  await shopper.getByTestId("place-order").click();
  await expect(shopper.getByText("Enter the confirmation code from your EcoCash SMS.")).toBeVisible();
  await shopper.getByLabel("Confirmation code from the SMS").fill("MP241214.1530.A12345");
  await shopper.getByTestId("place-order").click();

  await shopper.waitForURL(/\/order\/SF-/);
  const ref = (await shopper.getByTestId("order-ref").textContent())!.trim();
  expect(ref).toMatch(/^SF-[A-Z2-9]{6}$/);
  await expect(shopper.getByRole("heading", { name: "Order placed" })).toBeVisible();
  await expect(shopper.getByTestId("payment-status")).toContainText(/waiting for the shop to confirm/i);
  await shot(shopper, "09-order-placed");

  // 6. Customer cannot open the admin
  await shopper.goto(adminUrl.pathname);
  await expect(shopper.getByText(/owner's dashboard/i)).toBeVisible();
  await customer.close();

  // 7. Owner checks the EcoCash code, confirms payment and moves the order along
  await page.goto(`${adminUrl.pathname}/orders`);
  const card = page.getByTestId("orders-list").locator("li", { hasText: ref });
  await expect(card).toContainText("Tariro Moyo");
  await expect(card).toContainText("Awaiting payment");
  await expect(card.getByTestId("order-payment")).toContainText("MP241214.1530.A12345");
  await shot(page, "10-orders");
  await card.getByRole("button", { name: "Confirm payment" }).click();
  await expect(card).toContainText("Paid");
  await card.getByRole("button", { name: "Mark preparing" }).click();
  await expect(card).toContainText("Preparing");

  // 8. The shop is listed on the owner's account page
  await page.goto("/account");
  await expect(page.getByTestId("my-shops")).toContainText("E2E Fresh Veg");
  await shot(page, "11-account");
});

test("owner can delete their account and its shops", async ({ page }) => {
  await page.goto("/create");
  await signUp(page, "Short Lived");
  await page.waitForURL(/\/create$/);
  await page.getByTestId("description").fill("I repair phones and sell chargers in Mutare");
  await page.getByRole("button", { name: /generate my shop/i }).click();
  await page.waitForURL(/\/admin\/[\w-]+/);
  const adminPath = new URL(page.url()).pathname;

  await page.goto("/account");
  await page.getByTestId("delete-account").click();
  await expect(page.getByTestId("delete-confirm")).toBeDisabled();
  await page.getByTestId("delete-confirm-input").fill("DELETE");
  await page.getByTestId("delete-confirm").click();
  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByTestId("nav-account")).toHaveText("Sign in");

  const res = await page.goto(adminPath);
  expect(res?.status()).toBe(404);
});

test("public legal and support pages are reachable from the home page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "What we collect" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "For shop owners" })).toBeVisible();
  await page.goto("/support");
  await expect(page.getByRole("heading", { name: "How do I delete my account?" })).toBeVisible();
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).icons.length).toBeGreaterThan(0);
});

test("guided 4-step wizard creates a salon shop", async ({ page }) => {
  await page.goto("/create");
  await signUp(page, "Glow Owner");
  await page.waitForURL(/\/create$/);
  await page.getByRole("tab", { name: /guided/i }).click();
  await page.getByRole("button", { name: /salon & beauty/i }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/shop name/i).fill("Glow Up Studio");
  await page.getByLabel(/city/i).fill("Bulawayo");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/main products/i).fill("braids, nails");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByText("Pickup only").click();
  await page.getByRole("button", { name: /generate my shop/i }).click();

  await page.waitForURL(/\/admin\//);
  await expect(page.getByLabel("Shop name")).toHaveValue("Glow Up Studio");
  await page.getByRole("tab", { name: "Products" }).click();
  await expect(page.getByText("Knotless Braids")).toBeVisible();
});

test("unknown shops return a friendly 404", async ({ page }) => {
  const res = await page.goto("/s/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByText(/couldn't find that page/i)).toBeVisible();
});
