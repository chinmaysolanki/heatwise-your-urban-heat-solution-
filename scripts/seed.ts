/**
 * Creates demo accounts and a sample project through the public API, so it exercises the same
 * paths as a real user. Run against a running server:
 *   npm run db:seed -- http://localhost:3000
 */
const base = process.argv[2] ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

const DEMO = {
  homeowner: { name: "Demo Homeowner", email: "demo@heatwise.app", password: "heatwise-demo-2026", role: "homeowner" },
  installer: { name: "Demo Green Installers", email: "installer@heatwise.app", password: "heatwise-demo-2026", role: "installer" },
};

async function session(user: (typeof DEMO)[keyof typeof DEMO]): Promise<string> {
  const headers = { "content-type": "application/json", origin: base };
  let res = await fetch(`${base}/api/auth/sign-up/email`, { method: "POST", headers, body: JSON.stringify(user) });
  if (!res.ok) {
    res = await fetch(`${base}/api/auth/sign-in/email`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email: user.email, password: user.password }),
    });
  }
  if (!res.ok) throw new Error(`Auth failed for ${user.email}: ${res.status} ${await res.text()}`);
  return res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}

const owner = await session(DEMO.homeowner);
await session(DEMO.installer);

const existing = (await (await fetch(`${base}/api/projects`, { headers: { cookie: owner } })).json()) as { projects: unknown[] };
if (existing.projects.length === 0) {
  const res = await fetch(`${base}/api/projects`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: owner, origin: base },
    body: JSON.stringify({
      name: "Lajpat Nagar rooftop",
      placeName: "New Delhi, Delhi, India",
      latitude: 28.5677,
      longitude: 77.2433,
      spaceType: "rooftop",
      lengthM: 11,
      widthM: 8,
      sunHours: 8,
      floorsAbove: 0,
      hasWaterTap: true,
      budgetInr: 80000,
      preferences: { food: true, flowers: true, lowMaintenance: true, petSafe: false, sunSide: "west" },
      measurement: null,
    }),
  });
  if (!res.ok) throw new Error(`Project failed: ${res.status} ${await res.text()}`);
  console.log("Created sample project", await res.json());
}
console.log(`Demo homeowner: ${DEMO.homeowner.email} / ${DEMO.homeowner.password}`);
console.log(`Demo installer: ${DEMO.installer.email} / ${DEMO.installer.password}`);

export {};
