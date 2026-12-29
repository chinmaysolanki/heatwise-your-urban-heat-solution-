import { expect, test, type Page } from "@playwright/test";

const stamp = Date.now();
const owner = { name: "Asha Rao", email: `asha+${stamp}@example.com`, password: "rooftop-garden-1" };
const installer = { name: "GreenFix Landscaping", email: `greenfix+${stamp}@example.com`, password: "installer-pass-1" };

async function signUp(page: Page, who: typeof owner, role: "homeowner" | "installer") {
  await page.goto("/sign-up");
  if (role === "installer") await page.getByLabel("Quote on garden installs").check();
  await page.getByLabel(role === "installer" ? "Business name" : "Your name").fill(who.name);
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Create account" }).click();
}

async function signIn(page: Page, who: typeof owner) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe.serial("homeowner to installer journey", () => {
  let projectUrl = "";

  test("landing page explains the product and works without an account", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("60 °C");
    const slider = page.getByLabel(/Green cover/);
    await slider.fill("60");
    await expect(page.getByText(/cooler than bare/)).toBeVisible();
    // Drawing on the roof plants it, and the average drops.
    await slider.fill("0");
    await expect(page.getByText(/Draw on the roof/)).toBeVisible();
    const roof = page.getByRole("img", { name: /Average roof surface 6\d degrees/ });
    await roof.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const box = (await roof.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.32);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 12 });
    await page.mouse.up();
    await expect(page.getByText(/cooler than bare/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /An example/ })).toBeVisible();
  });

  test("protected pages redirect to sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard/);
    const res = await page.request.get("/api/projects");
    expect(res.status()).toBe(401);
  });

  test("homeowner signs up and builds a plan", async ({ page }) => {
    await signUp(page, owner, "homeowner");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: "No projects yet" })).toBeVisible();

    await page.getByRole("link", { name: "Plan my first space" }).click();

    // Step 1: validation, then place search
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Give the project a name")).toBeVisible();
    await page.getByLabel("Project name").fill("Home rooftop");
    await page.getByLabel("Area or city").fill("New Del");
    await page.getByRole("option", { name: /New Delhi/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2
    await page.getByLabel("Length (m)").fill("10");
    await page.getByLabel("Width (m)").fill("0.5");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter a width from 1 to 60 m")).toBeVisible();
    await page.getByLabel("Width (m)").fill("8");
    await expect(page.getByText("80.0 m²")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3
    await page.getByLabel("West").check();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 4
    await page.getByLabel("Grow food").check();
    await page.getByRole("button", { name: "₹60,000" }).click();
    await page.getByRole("button", { name: "Build my plan" }).click();

    await expect(page).toHaveURL(/\/projects\/[a-z0-9]{16}$/, { timeout: 30_000 });
    projectUrl = page.url();
    await expect(page.getByRole("heading", { level: 1, name: "Home rooftop" })).toBeVisible();
    await expect(page.getByText("Floor surface, cooler at peak")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Herbs and food" })).toBeVisible();
    await expect(page.getByRole("img", { name: /3D model of a 10 by 8 metre space/ })).toBeVisible();
    await page.getByRole("tab", { name: "Top view" }).click();
    await expect(page.getByRole("img", { name: /Plan of a 10 by 8 metre space/ })).toBeVisible();
    await expect(page.getByText(/Within your ₹60,000 budget/)).toBeVisible();
  });

  test("homeowner edits the budget and the plan updates", async ({ page }) => {
    await signIn(page, owner);
    await page.getByRole("link", { name: /Home rooftop/ }).click();
    await page.getByRole("link", { name: "Edit inputs" }).click();
    await page.getByRole("button", { name: /Goals and budget/ }).click();
    await page.getByLabel("Budget (₹)").fill("15000");
    await page.getByRole("button", { name: "Update plan" }).click();
    await expect(page).toHaveURL(projectUrl);
    await expect(page.getByText(/Within your ₹15,000 budget/)).toBeVisible();
  });

  test("homeowner shares the plan publicly and asks for quotes", async ({ page, browser }) => {
    await signIn(page, owner);
    await page.goto(projectUrl);

    await page.getByRole("button", { name: "Create share link" }).click();
    const link = await page.locator("span[title^='http']").getAttribute("title");
    expect(link).toMatch(/\/r\/[a-z0-9]{12}$/);

    const anon = await browser.newPage();
    await anon.goto(link!);
    await expect(anon.getByText("Shared garden plan")).toBeVisible();
    await expect(anon.getByRole("button", { name: "Create share link" })).toHaveCount(0);
    await anon.close();

    await page.getByLabel("Phone number").fill("12");
    await page.getByRole("button", { name: "Ask for quotes" }).click();
    await expect(page.getByText(/8–15 digits/)).toBeVisible();
    await page.getByLabel("Phone number").fill("+91 98765 43210");
    await page.getByRole("button", { name: "Ask for quotes" }).click();
    await expect(page.getByText("Waiting for installers")).toBeVisible();
  });

  test("installer sees the request without the phone, quotes, then sees the phone", async ({ page }) => {
    await signUp(page, installer, "installer");
    await expect(page).toHaveURL(/\/installer/);
    const card = page.locator("li", { hasText: "For Asha Rao" });
    await expect(card).toBeVisible();
    await expect(card.getByText("98765")).toHaveCount(0);

    // Installers cannot touch homeowner APIs
    expect((await page.request.get("/api/projects")).status()).toBe(403);

    await card.getByLabel("Price (₹)").fill("14500");
    await card.getByLabel("Days to finish").fill("5");
    await card.getByLabel("What is included").fill("All plants, pots, drip line and two follow-up visits.");
    await card.getByRole("button", { name: "Send quote" }).click();
    await expect(card.getByText(/You quoted ₹14,500/)).toBeVisible();
    await expect(card.getByRole("link", { name: "+91 98765 43210" })).toBeVisible();
  });

  test("homeowner accepts the quote", async ({ page }) => {
    await signIn(page, owner);
    await page.goto(projectUrl);
    await expect(page.getByText("GreenFix Landscaping")).toBeVisible();
    await page.getByRole("button", { name: "Accept quote" }).click();
    await expect(page.getByText("Quote accepted")).toBeVisible();
  });

  test("another user cannot read the project", async ({ page }) => {
    await signUp(page, { name: "Other", email: `other+${stamp}@example.com`, password: "other-pass-123" }, "homeowner");
    await expect(page).toHaveURL(/\/dashboard/);
    const id = projectUrl.split("/").pop();
    expect((await page.request.get(`/api/projects/${id}`)).status()).toBe(404);
    await page.goto(projectUrl);
    await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
  });
});
