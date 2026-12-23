import { afterEach, describe, expect, it, vi } from "vitest";
import { appUrl, siteAdminIds } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

describe("site address", () => {
  it("prefers the configured address, then Vercel's, then localhost", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://clientflow.example/");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "clientflow.vercel.app");
    expect(appUrl()).toBe("https://clientflow.example");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(appUrl()).toBe("https://clientflow.vercel.app");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(appUrl()).toBe("http://localhost:3000");
  });
});

describe("site admins", () => {
  it("lets nobody in when unset, and ignores blanks, spaces and case", () => {
    vi.stubEnv("ADMIN_USER_IDS", "");
    expect(siteAdminIds()).toEqual([]);
    vi.stubEnv("ADMIN_USER_IDS", " ABC-1 ,, def-2,");
    expect(siteAdminIds()).toEqual(["abc-1", "def-2"]);
  });
});
