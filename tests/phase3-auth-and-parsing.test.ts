// @vitest-environment node
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as postSignup } from "@/app/api/auth/signup/route";
import { POST as postLogin } from "@/app/api/auth/login/route";
import { POST as postDemo } from "@/app/api/auth/demo/route";
import { POST as postLogout } from "@/app/api/auth/logout/route";
import { GET as getProfile, PUT as putProfile } from "@/app/api/profile/route";
import { POST as postResumeParse } from "@/app/api/resume/parse/route";
import { POST as postMatch } from "@/app/api/match/route";
import { POST as postStartups } from "@/app/api/startups/route";
import { POST as postEmailResearch } from "@/app/api/email/research/route";
import { resetServerDemoStore } from "@/lib/database/demo-store";
import { SAMPLE_DEMO_PROFILE } from "@/data";

const ORIG_APP_MODE = process.env.NEXT_PUBLIC_APP_MODE;
const ORIG_SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ORIG_SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function restoreEnv() {
  if (ORIG_APP_MODE === undefined) delete process.env.NEXT_PUBLIC_APP_MODE;
  else process.env.NEXT_PUBLIC_APP_MODE = ORIG_APP_MODE;

  if (ORIG_SB_URL === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = ORIG_SB_URL;

  if (ORIG_SB_KEY === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ORIG_SB_KEY;
}

describe("Phase 3: Auth, Profile Persistence, Resume Parsing & Route Guards", () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    resetServerDemoStore();
  });

  afterEach(() => {
    restoreEnv();
  });

  afterAll(() => {
    restoreEnv();
    resetServerDemoStore();
  });

  it("handles signup, login, demo mode, and logout cookie lifecycles in demo mode", async () => {
    const badSignup = await postSignup(
      new Request("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: "A", email: "bad", password: "123" }),
      })
    );
    expect(badSignup.status).toBe(400);

    const goodSignup = await postSignup(
      new Request("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Meera Nair",
          email: "meera@example.com",
          password: "password123",
        }),
      })
    );
    expect(goodSignup.status).toBe(200);
    const signupJson = await goodSignup.json();
    expect(signupJson.user.name).toBe("Meera Nair");
    expect(signupJson.user.mode).toBe("demo");
    expect(goodSignup.headers.get("set-cookie")).toContain(
      "foundrreach_demo_session="
    );

    const profileRes = await getProfile();
    const profileJson = await profileRes.json();
    expect(profileJson.profile.fullName).toBe("Meera Nair");
    expect(profileJson.profile.email).toBe("meera@example.com");

    const badLogin = await postLogin(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email", password: "123" }),
      })
    );
    expect(badLogin.status).toBe(400);

    const goodLogin = await postLogin(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "meera@example.com",
          password: "password123",
        }),
      })
    );
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.headers.get("set-cookie")).toContain(
      "foundrreach_demo_session="
    );

    const demoRes = await postDemo();
    expect(demoRes.status).toBe(200);
    const demoJson = await demoRes.json();
    expect(demoJson.user.mode).toBe("demo");
    expect(demoRes.headers.get("set-cookie")).toContain("foundrreach_demo_session=");

    const logoutRes = await postLogout();
    expect(logoutRes.status).toBe(200);
    const logoutJson = await logoutRes.json();
    expect(logoutJson.ok).toBe(true);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("persists manual profile edits, roles, cities, experience, and projects via /api/profile", async () => {
    const invalidPut = await putProfile(
      new Request("http://localhost:3000/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...SAMPLE_DEMO_PROFILE,
          email: "invalid-email",
        }),
      })
    );
    expect(invalidPut.status).toBe(400);

    const updatedPayload = {
      ...SAMPLE_DEMO_PROFILE,
      fullName: "Kabir Verma",
      email: "kabir.verma@example.com",
      university: "IIIT Hyderabad",
      graduationYear: "2026",
      preferredRoles: ["Founding Engineer", "AI / ML Engineer"],
      preferredLocations: ["Hyderabad", "Bengaluru"],
      experience: [
        {
          company: "Krutrim Lab",
          role: "Applied AI Intern",
          duration: "May 2025 - Jul 2025",
          summary: "Evaluated retrieval pipelines for Indic languages.",
        },
      ],
      projects: [
        {
          name: "OpenRoute",
          description: "Zero-config local request router in TypeScript.",
          technologies: ["TypeScript", "Next.js"],
        },
      ],
    };

    const saveRes = await putProfile(
      new Request("http://localhost:3000/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPayload),
      })
    );
    expect(saveRes.status).toBe(200);

    const getRes = await getProfile();
    expect(getRes.status).toBe(200);
    const loaded = await getRes.json();
    expect(loaded.profile.fullName).toBe("Kabir Verma");
    expect(loaded.profile.preferredRoles).toEqual([
      "Founding Engineer",
      "AI / ML Engineer",
    ]);
    expect(loaded.profile.preferredLocations).toEqual([
      "Hyderabad",
      "Bengaluru",
    ]);
    expect(loaded.profile.experience[0].company).toBe("Krutrim Lab");
  });

  it("parses TXT resumes without fabricating missing fields and rejects invalid or corrupted uploads", async () => {
    const minimalText = "Siddharth Rao\nsiddharth.rao@example.com\n";
    const validForm = new FormData();
    validForm.append(
      "file",
      new File([minimalText], "minimal-cv.txt", { type: "text/plain" })
    );

    const okRes = await postResumeParse(
      new Request("http://localhost:3000/api/resume/parse", {
        method: "POST",
        body: validForm,
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.parsed.fullName.value).toBe("Siddharth Rao");
    expect(okJson.parsed.email.value).toBe("siddharth.rao@example.com");
    // Must not invent missing education or skills
    expect(okJson.parsed.university.value).toBe("");
    expect(okJson.parsed.university.uncertain).toBe(true);
    expect(okJson.parsed.skills.value).toEqual([]);
    expect(okJson.parsed.experienceEntries.value).toEqual([]);

    const badExtForm = new FormData();
    badExtForm.append(
      "file",
      new File(["payload"], "script.sh", { type: "text/plain" })
    );
    const badExtRes = await postResumeParse(
      new Request("http://localhost:3000/api/resume/parse", {
        method: "POST",
        body: badExtForm,
      })
    );
    expect(badExtRes.status).toBe(400);

    const emptyForm = new FormData();
    emptyForm.append("file", new File([""], "empty.txt", { type: "text/plain" }));
    const emptyRes = await postResumeParse(
      new Request("http://localhost:3000/api/resume/parse", {
        method: "POST",
        body: emptyForm,
      })
    );
    expect(emptyRes.status).toBe(400);

    const corruptPdfForm = new FormData();
    corruptPdfForm.append(
      "file",
      new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x00])], "broken.pdf", {
        type: "application/pdf",
      })
    );
    const corruptRes = await postResumeParse(
      new Request("http://localhost:3000/api/resume/parse", {
        method: "POST",
        body: corruptPdfForm,
      })
    );
    expect(corruptRes.status).toBe(422);
  });

  it("blocks unauthenticated requests with 401 when Supabase live mode is enabled", async () => {
    delete process.env.NEXT_PUBLIC_APP_MODE;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

    const profileRes = await getProfile();
    expect(profileRes.status).toBe(401);

    const putRes = await putProfile(
      new Request("http://localhost:3000/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SAMPLE_DEMO_PROFILE),
      })
    );
    expect(putRes.status).toBe(401);

    const resumeForm = new FormData();
    resumeForm.append("file", new File(["hi"], "cv.txt", { type: "text/plain" }));
    const resumeRes = await postResumeParse(
      new Request("http://localhost:3000/api/resume/parse", {
        method: "POST",
        body: resumeForm,
      })
    );
    expect(resumeRes.status).toBe(401);

    const matchRes = await postMatch(
      new Request("http://localhost:3000/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enableLocalEmbeddings: false }),
      })
    );
    expect(matchRes.status).toBe(401);

    const startupRes = await postStartups(
      new Request("http://localhost:3000/api/startups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(startupRes.status).toBe(401);

    const researchRes = await postEmailResearch(
      new Request("http://localhost:3000/api/email/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(researchRes.status).toBe(401);
  });

  it("resets server demo workspace state when POST /api/auth/demo is called with reset: true", async () => {
    await putProfile(
      new Request("http://localhost:3000/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...SAMPLE_DEMO_PROFILE,
          fullName: "Modified Candidate Name",
        }),
      })
    );

    const beforeReset = await (await getProfile()).json();
    expect(beforeReset.profile.fullName).toBe("Modified Candidate Name");

    const resetRes = await postDemo(
      new Request("http://localhost:3000/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      })
    );
    expect(resetRes.status).toBe(200);

    const afterReset = await (await getProfile()).json();
    expect(afterReset.profile.fullName).toBe(SAMPLE_DEMO_PROFILE.fullName);
  });
});
