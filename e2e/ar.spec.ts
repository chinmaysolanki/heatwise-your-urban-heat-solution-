import { expect, test } from "@playwright/test";

const user = { name: "Scan Tester", email: `scan+${Date.now()}@example.com`, password: "scan-tester-pass-1" };

test.use({ viewport: { width: 390, height: 844 } });

test("camera scan measures a turned 4 × 3 m space and saves it", async ({ page }) => {
  // A stand-in for the phone's AR system. The camera sits 1.5 m above the floor, looking straight down at (cam.x, cam.z).
  await page.addInitScript(() => {
    const cam = { x: 0, z: 0, floor: true, shake: 0 };
    const matrix = (x: number, y: number, z: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
    const down = () => [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, cam.x, 0, cam.z, 1];
    const downInverse = () => [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, -cam.x, cam.z, 0, 1];
    const proj = [2, 0, 0, 0, 0, 0.92, 0, 0, 0, 0, -1, -1, 0, 0, -0.1, 0];
    const frame = {
      getViewerPose: () => ({ 
        transform: { matrix: down(), inverse: { matrix: downInverse() } },
        views: [{ projectionMatrix: proj, transform: { matrix: down(), inverse: { matrix: downInverse() } } }],
      }),
      getHitTestResults: () =>
        cam.floor ? [{ getPose: () => ({ transform: { matrix: matrix(cam.x + (Math.random() - 0.5) * cam.shake, -1.5, cam.z) } }) }] : [],
    };
    class Session extends EventTarget {
      ended = false;
      updateRenderState() {}
      requestReferenceSpace = async () => new EventTarget();
      requestHitTestSource = async () => ({ cancel() {} });
      requestAnimationFrame(cb: (t: number, f: unknown) => void) {
        return requestAnimationFrame((t) => !this.ended && cb(t, frame));
      }
      async end() {
        this.ended = true;
        this.dispatchEvent(new Event("end"));
      }
    }
    Object.defineProperty(navigator, "xr", { value: { isSessionSupported: async () => true, requestSession: async () => new Session() } });
    Object.assign(window, { __cam: cam, XRWebGLLayer: class { framebuffer = null; } });
  });

  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill(user.name);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
  await page.goto("/projects/new");
  await page.getByLabel("Project name").fill("Scanned terrace");
  await page.getByLabel("Area or city").fill("New Del");
  await page.getByRole("option", { name: /New Delhi/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("tab", { name: "Scan with camera" }).click();
  await page.getByRole("button", { name: "Open camera and scan" }).click();
  const overlay = page.getByTestId("ar-overlay");
  await expect(overlay.getByText("Floor found")).toBeVisible();
  await expect(overlay.getByRole("button", { name: "Done" })).toBeDisabled();

  const set = (v: object) => page.evaluate((v) => Object.assign((window as unknown as { __cam: object }).__cam, v), v);
  const mark = (n: number) => overlay.getByRole("button", { name: `Mark corner ${n}` });

  // A shaking phone is refused.
  await set({ shake: 0.4 });
  await mark(1).click();
  await expect(overlay.getByText(/The phone moved/)).toBeVisible();
  await set({ shake: 0.01 });

  // The phone reads 2 % long. A real 4 × 3 m rectangle turned by 30°; the third corner has no detected surface.
  const a = Math.PI / 6;
  const pts = [[0, 0], [4.08, 0], [4.08, 3.06], [0, 3.06]].map(
    ([x, y]) => [x! * Math.cos(a) - y! * Math.sin(a), x! * Math.sin(a) + y! * Math.cos(a)] as const,
  );
  for (const [i, [x, z]] of pts.entries()) {
    await set({ x, z, floor: i !== 2 });
    if (i > 0) await expect(overlay.getByText(i % 2 ? /4\.0[789] m from the last/ : /3\.0[567] m from the last/)).toBeVisible();
    await mark(i + 1).click();
    await expect(mark(i + 2)).toBeVisible();
  }
  await mark(5).click();
  await expect(overlay.getByText(/on top of the last corner/)).toBeVisible();
  await set({ x: pts[3]![0] + 0.4, z: pts[3]![1] - 0.3 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/overlay.png` });
  await overlay.getByRole("button", { name: "Done" }).click();

  // Coming back to corner 1: far off is refused, close is corrected.
  const again = overlay.getByRole("button", { name: "Measure corner 1 again" });
  await set({ x: 1, z: 0 });
  await again.click();
  await expect(overlay.getByText(/Corner 1 moved by \d+ cm/)).toBeVisible();
  await set({ x: 0.03, z: 0 });
  await again.click();

  await expect(overlay).toBeHidden();
  await expect(page.getByText(/came back within [23]\.\d cm/)).toBeVisible();
  const tape = page.getByLabel(/Tape length of side/);
  await tape.fill("6");
  await expect(page.getByText(/more than 10 % away/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Use these measurements" })).toHaveCount(0);
  await tape.fill("4");
  await expect(page.getByText(/The scan was \d\.\d % long/)).toBeVisible();
  // The step must fit a phone screen without sideways scrolling.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/result.png`, fullPage: true });
  await page.getByRole("button", { name: "Use these measurements" }).click();
  // Within 3 cm of the real 4 × 3 m.
  expect(Math.abs(Number(await page.getByLabel("Length (m)").inputValue()) - 4)).toBeLessThan(0.03);
  expect(Math.abs(Number(await page.getByLabel("Width (m)").inputValue()) - 3)).toBeLessThan(0.03);
  await expect(page.getByText(/from your scan/)).toBeVisible();

  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Build my plan" }).click();
  await expect(page).toHaveURL(/\/projects\/[a-z0-9]{16}$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Scanned terrace" })).toBeVisible();
});

test("a browser without AR points to the photo option", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "xr", { value: undefined }));
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
  await page.goto("/projects/new");
  await page.getByLabel("Project name").fill("No AR");
  await page.getByLabel("Area or city").fill("New Del");
  await page.getByRole("option", { name: /New Delhi/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("tab", { name: "Scan with camera" }).click();
  await expect(page.getByText("Camera scan does not work in this browser")).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/noar.png`, fullPage: true });
  await page.getByRole("button", { name: "Measure from a photo" }).click();
  await expect(page.getByText("Choose a photo of the space")).toBeVisible();
});
