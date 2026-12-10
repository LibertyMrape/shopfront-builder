import { expect, test } from "@playwright/test";

test("owner creates and publishes a shop, customer buys, owner sees the order", async ({ page }) => {
  // 1. Owner describes the business and lets the AI build the shop
  await page.goto("/");
  await page.getByTestId("cta-create").click();
  await page.getByTestId("description").fill("I sell fresh vegetables and eggs in Harare, delivery on weekends");
  await page.getByRole("button", { name: /generate my shop/i }).click();

  await page.waitForURL(/\/admin\/[\w-]+/);
  const adminUrl = new URL(page.url());
  await expect(page.getByTestId("status-badge")).toHaveText(/draft/i);

  // 2. Owner tweaks the name, then publishes
  await page.getByLabel("Shop name").fill("E2E Fresh Veg");
  await page.getByTestId("publish").click();
  await expect(page.getByTestId("status-badge")).toHaveText(/live/i);
  await expect(page.getByTestId("qr-code").locator("svg")).toBeVisible();
  // renaming a draft moves its URL to the new name
  await expect(page.getByTestId("shop-url")).toContainText("/s/e2e-fresh-veg");
  const shopUrl = (await page.getByTestId("shop-url").textContent())!.trim();
  expect(shopUrl).toMatch(/\/s\/[a-z0-9-]+$/);
  const shopPath = new URL(shopUrl).pathname;

  // 3. Customer opens the public shop (fresh context = no owner cookie)
  const customer = await page.context().browser()!.newContext();
  const shopper = await customer.newPage();
  await shopper.goto(shopPath);
  await expect(shopper.getByTestId("shop-name")).toHaveText("E2E Fresh Veg");

  await shopper.getByRole("button", { name: "Add Tomatoes" }).click();
  await shopper.getByRole("button", { name: "Add one Tomatoes" }).click();
  await shopper.getByRole("button", { name: /^Add Free-range Eggs/ }).click();
  await shopper.getByTestId("view-cart").click();
  await shopper.getByTestId("checkout").click();

  // 4. Checkout with home delivery
  await shopper.waitForURL(/\/checkout$/);
  await shopper.getByLabel("Name").fill("Tariro Moyo");
  await shopper.getByLabel("Mobile-money number").fill("+263 77 123 4567");
  await shopper.getByRole("radio").nth(1).check();
  await shopper.getByLabel("Delivery address").fill("12 Samora Machel Ave, Harare");
  await shopper.getByTestId("pay").click();

  // 5. Demo decline PIN first, then a good PIN
  const dialog = shopper.getByRole("dialog", { name: "Confirm payment" });
  for (let i = 0; i < 4; i++) await dialog.getByRole("button", { name: "Digit 0" }).click();
  await expect(dialog.getByRole("alert")).toContainText(/declined/i);
  for (const d of ["1", "2", "3", "4"]) await dialog.getByRole("button", { name: `Digit ${d}` }).click();

  await shopper.waitForURL(/\/order\/SF-/);
  const ref = (await shopper.getByTestId("order-ref").textContent())!.trim();
  expect(ref).toMatch(/^SF-[A-Z2-9]{6}$/);
  await expect(shopper.getByText("Payment successful")).toBeVisible();

  // 6. Customer cannot open the admin
  await shopper.goto(adminUrl.pathname);
  await expect(shopper.getByText(/owner's dashboard/i)).toBeVisible();
  await customer.close();

  // 7. Owner sees the paid order and moves it along
  await page.goto(`${adminUrl.pathname}/orders`);
  const card = page.getByTestId("orders-list").locator("li", { hasText: ref });
  await expect(card).toContainText("Tariro Moyo");
  await expect(card).toContainText(/paid/i);
  await card.getByRole("button", { name: "Mark preparing" }).click();
  await expect(card).toContainText(/preparing/i);
});

test("guided 4-step wizard creates a salon shop", async ({ page }) => {
  await page.goto("/create");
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
