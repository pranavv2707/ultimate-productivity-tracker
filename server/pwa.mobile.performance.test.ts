import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

describe("PWA and mobile readiness", () => {
  it("exposes a valid manifest with installable fields", () => {
    const manifestPath = resolve(root, "client/public/manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));

    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toMatch(/standalone|fullscreen|minimal-ui/);
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);
  });

  it("registers service worker lifecycle handlers", () => {
    const swPath = resolve(root, "client/public/sw.js");
    const swSource = readFileSync(swPath, "utf-8");

    expect(swSource).toContain("self.addEventListener('install'");
    expect(swSource).toContain("self.addEventListener('activate'");
    expect(swSource).toContain("self.addEventListener('fetch'");
  });

  it("includes mobile viewport settings", () => {
    const indexPath = resolve(root, "client/index.html");
    const html = readFileSync(indexPath, "utf-8");

    expect(html).toContain("name=\"viewport\"");
  });
});

describe("performance baseline", () => {
  it("lazy-loads tab pages to reduce initial bundle", () => {
    const appPath = resolve(root, "client/src/App.tsx");
    const appSource = readFileSync(appPath, "utf-8");

    expect(appSource).toContain("lazy(() => import(\"./pages/Dashboard\"))");
    expect(appSource).toContain("Suspense");
  });
});
