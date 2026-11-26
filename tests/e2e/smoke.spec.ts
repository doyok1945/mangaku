import { expect, test } from "@playwright/test";

test.describe("public shell", () => {
  test("loads without console errors and has no horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto("/", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);

    const notice = page.getByText("Koneksi Supabase belum aktif");
    if (await notice.count()) {
      await expect(notice).toBeVisible();
    } else {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("theme toggle changes the document theme", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const before = await html.getAttribute("class");
    const toggle = page
      .locator('header button[aria-label="Aktifkan mode terang"], header button[aria-label="Aktifkan mode gelap"]')
      .first();
    await toggle.click();
    await expect
      .poll(async () => html.getAttribute("class"))
      .not.toBe(before);
  });

  test("search dialog opens, focuses the input, and closes with Escape", async ({ page }) => {
    await page.goto("/");
    const trigger = page.locator('header button[aria-label="Cari manga"]:visible').first();
    await trigger.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByLabel("Judul manga")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("mobile navigation exposes real destinations", async ({ page }) => {
    const viewport = page.viewportSize();
    test.skip(!viewport || viewport.width > 700, "Mobile-only navigation check");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Navigasi bawah" });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("link", { name: "Beranda" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Jelajahi" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Rak" })).toBeVisible();
  });

  test("login page has labeled fields and a working password reveal", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Masuk ke rak Anda" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    const password = page.getByLabel("Kata sandi", { exact: true });
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Tampilkan kata sandi" }).click();
    await expect(password).toHaveAttribute("type", "text");
  });

  test("manifest is installable and declares icons", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    const manifest = (await response.json()) as {
      name: string;
      display: string;
      icons: Array<{ sizes: string }>;
    };
    expect(manifest.name).toBe("MANGAKU");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
  });
});
