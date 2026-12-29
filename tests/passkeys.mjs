// Run after npm run build:cloudflare. All state and credentials are disposable and local.
import assert from "node:assert/strict";
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { URI } from "otpauth";
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import puppeteer from "puppeteer-core";

const root = "src/app/admin/(workspace)";
const pages = readdirSync(root, { recursive: true }).filter(x => x.endsWith("page.tsx"));
for (const file of pages) {
  const source = readFileSync(resolve(root, file), "utf8");
  assert.match(source, /export default async function [\s\S]*?\) \{\s*await requireUser\(\);/, file);
}
console.log("Protected admin pages:", pages.length);

const port = 8792;
const origin = "http://localhost:" + port;
const wrangler = resolve("node_modules/wrangler/bin/wrangler.js");
mkdirSync(".qa", { recursive: true });
const cwd = mkdtempSync(resolve(".qa", "auth-test-"));
copyFileSync("wrangler.jsonc", resolve(cwd, "wrangler.jsonc"));
cpSync("migrations", resolve(cwd, "migrations"), { recursive: true });
const env = { ...process.env, WRANGLER_SEND_METRICS: "false", OPEN_NEXT_DEPLOY: "true",
  WRANGLER_LOG_PATH: resolve(cwd, "wrangler.log") };
const run = (...args) => execFileSync(process.execPath, args, { env, cwd, encoding: "utf8" });
run(wrangler, "d1", "migrations", "apply", "DB", "--local");
const code = run(resolve("scripts/create-owner.mjs"), "--local", "--create", "demo@example.org").trim().split(/\s+/).at(-1);
assert.equal(code.length, 43);
const mfaCode = run(resolve("scripts/create-owner.mjs"), "--local", "--totp").trim().split(/\s+/).at(-1);
assert.equal(mfaCode.length,43);
const draft = "private-draft-" + crypto.randomUUID();
run(wrangler, "d1", "execute", "DB", "--local", "--command",
  `INSERT INTO posts(id,slug,title,created_at,updated_at) VALUES ('sample','sample','${draft}',datetime('now'),datetime('now'))`);

const worker = spawn(process.execPath, [wrangler, "dev", "--local", "--ip", "127.0.0.1",
  "--port", String(port), "--var", "ADMIN_ORIGIN:" + origin,
  "--var", "BLOG_AUTH_KEY:" + randomBytes(32).toString("hex"), "--persist-to", resolve(cwd, ".wrangler/state"),
  "--show-interactive-dev-session=false"], { env, stdio: ["ignore","pipe","pipe"] });
worker.stderr.on("data", chunk => process.stderr.write(chunk));
worker.stdout.on("data", chunk => process.stdout.write(chunk));
let browser;
try {
  for (let n = 0; n < 100; n++) {
    if (worker.exitCode !== null) throw new Error("Local Worker exited");
    if (await fetch(origin + "/admin/login", {signal:AbortSignal.timeout(3000)}).then(r=>r.ok).catch(()=>false)) break;
    await wait(350);
  }
  const checkPrivate = async (cookie) => {
    for (const rsc of [false,true]) {
      const response = await fetch(origin + "/admin/posts", {
        headers: {cookie, ...(rsc ? {RSC:"1"} : {})}, redirect: "manual",
      });
      const body = await response.text();
      assert(!body.includes(draft));
      assert((response.headers.get("location") || body).includes("/admin/login"));
      assert.match(response.headers.get("cache-control") || "", /no-store/);
    }
  };
  await checkPrivate("");
  const unknown = "__Host-jb_session=" + "A".repeat(43);
  await checkPrivate(unknown);
  for (const file of pages) {
    const path = "/admin/" + file.replaceAll("\\", "/").replace("[id]", "sample").replace("page.tsx", "");
    const response = await fetch(origin + path.replace(/\/$/, ""), {
      headers: {cookie: unknown, RSC: "1"}, redirect: "manual",
    });
    const body = await response.text();
    assert(!body.includes(draft) && !body.includes("demo@example.org"), path);
    assert((response.headers.get("location") || body).includes("/admin/login"), path);
  }
  console.log("Unauthenticated HTML and RSC withheld draft");
  async function begin(input, source=origin) {
    const response = await fetch(origin + "/api/passkey", { method:"POST",
      headers: { origin: source, "content-type":"application/json" }, body: JSON.stringify({step:"begin",...input}) });
    return response.status;
  }
  assert.equal(await begin({}, "https://example.org"),403);
  assert.equal(await begin({code:"B".repeat(43)}),403);
  browser = await puppeteer.launch({channel:"chrome",headless:true,args:["--no-first-run","--no-proxy-server"]});
  const page = await browser.newPage();
  await page.setViewport({width:1440,height:900});
  const cdp = await page.createCDPSession();
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {options:{
    protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,
    isUserVerified:true,automaticPresenceSimulation:true,
  }});
  page.on("pageerror", e => console.error(e.message));
  page.on("response", r => { if (r.url().endsWith("/api/passkey")) console.log("WebAuthn HTTP",r.status()); });
  await page.goto(origin+"/admin/login",{waitUntil:"domcontentloaded"});
  await wait(1200);
  console.log("Login form:", await page.$eval(".login-panel", el=>el.innerText));
  await page.screenshot({path:resolve(cwd,"login.png")});
  await page.click("[data-action=register-passkey]");
  await page.waitForSelector("input[name=code]",{timeout:5000});
  await page.type("input[name=code]",code);
  const submit = ".login-panel button[type=submit]";
  await page.click(submit);
  await page.waitForSelector(".login-panel [role=status]", {timeout:10000});
  console.log(await page.$eval(".login-panel [role=status]", el=>el.innerText));
  assert.equal(await page.$("input[name=code]") === null,true);
  assert(!(await page.cookies()).some(c=>c.name==="__Host-jb_session"));
  assert.equal(await begin({code}),403);
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click("[data-action=use-passkey]")]);
  assert.equal(page.url(),origin+"/admin");
  const cookie = (await page.cookies()).find(c=>c.name==="__Host-jb_session");
  assert(cookie?.httpOnly && cookie.secure && cookie.sameSite==="Strict");
  await page.goto(origin+"/admin/posts",{waitUntil:"domcontentloaded"});
  await wait(1000);
  assert((await page.content()).includes(draft));
  console.log("Registration, single-use code, sign-in and authenticated read passed");
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click("aside form button[type=submit]")]);
  assert.equal(page.url(),origin+"/admin/login");
  await checkPrivate(cookie.name+"="+cookie.value);
  console.log("Logout revoked session. PASS");
  await testMfa(page,checkPrivate);
  await page.goto(origin+"/admin/login",{waitUntil:"domcontentloaded"});
  await page.waitForSelector("fieldset:not([disabled])");
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click("[data-action=use-passkey]")]);
  assert.equal(page.url(),origin+"/admin");
  console.log("Passkey still usable after 2FAS enrollment. PASS");
} finally {
  await browser?.close().catch(e => console.warn("Chrome profile cleanup:", e.code));
  worker.kill();
}

async function testMfa(page,checkPrivate) {
  const endpoint = origin+"/api/owner-login";
  const post = async (data,source=origin) => fetch(endpoint,{
    method:"POST",headers:{origin:source,"content-type":"application/json"},body:JSON.stringify(data),
  });
  const setup = {step:"setup",code:mfaCode};
  const status = async (body,source) => (await post(body,source)).status;
  assert.equal(await status(setup,"https://example.org"),403);
  assert.equal(await status({...setup,code}),403);
  assert.equal((await (await fetch(endpoint)).json()).salt,null);
  await page.goto("about:blank");
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await page.goto(origin+"/admin/login#setup",{waitUntil:"domcontentloaded"});
  await page.waitForSelector("input[name=code]",{timeout:6000});
  await page.type("input[name=code]",mfaCode);
  const submit=".login-panel button[type=submit]";
  const start=page.waitForResponse(r=>r.url()===endpoint,{timeout:10000});
  await page.click(submit);
  const response=await start;
  assert.equal(response.status(),200);
  assert.match(response.headers()["cache-control"],/no-store/);
  const {uri,salt}=await response.json();
  const generator=URI.parse(uri);
  assert.equal(generator.period,30);
  assert.equal(generator.digits,6);
  assert.equal(generator.algorithm,"SHA1");
  assert.equal(generator.label,"demo@example.org");
  await page.waitForSelector(".login-panel svg[width='196']");
  assert(await page.$eval(".login-panel details code",(el,secret)=>el.textContent===secret,generator.secret.base32));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await status(setup),403);
  const password=randomBytes(24).toString("base64url");
  await page.type("input[name=password]",password);
  await page.type("input[name=repeat]",password);
  const invalid=generator.generate({timestamp:Date.now()-300000});
  await page.type("input[name=otp]",invalid);
  const invalidAttempt=page.waitForResponse(r=>r.url()===endpoint);
  await page.click(submit);
  assert.equal((await invalidAttempt).status(),403);
  assert.equal((await (await fetch(endpoint)).json()).salt,null);
  await page.waitForSelector("fieldset:not([disabled]) input[name=otp]");
  await page.$eval("input[name=otp]",input=>input.value="");
  if (generator.remaining()<4000) await wait(generator.remaining()+100);
  const first=generator.generate({timestamp:Date.now()-30000});
  await page.type("input[name=otp]",first);
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click(submit)]);
  assert.equal(page.url(),origin+"/admin");
  console.log("Mobile enrollment, separate invites, expired OTP and QR format. PASS");
  const proof=pbkdf2Sync(password,"blog-mfa-v1:"+salt,600000,32,"sha256").toString("hex");
  const login={step:"login",email:"demo@example.org",proof,otp:first};
  assert.equal(await status(login),403);
  assert.equal(await status({...login,otp:undefined}),400);
  assert.equal(await status({...login,otp:invalid}),403);
  assert.equal(await status({...login,otp:generator.generate(),proof:"a".repeat(64)}),403);
  assert.equal(await status({...login,email:"nobody@example.org",otp:generator.generate()}),403);
  await page.setViewport({width:1440,height:900});
  const session=(await page.cookies()).find(c=>c.name==="__Host-jb_session");
  assert(session?.httpOnly && session.secure && session.sameSite==="Strict");
  await page.goto(origin+"/admin/posts",{waitUntil:"domcontentloaded"});
  await wait(1000);
  assert((await page.content()).includes(draft));
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click("aside form button[type=submit]")]);
  await checkPrivate(session.name+"="+session.value);
  await page.waitForSelector("fieldset:not([disabled]) input[name=email]");
  await page.type("input[name=email]",login.email);
  await page.type("input[name=password]",password);
  const otp=generator.generate();
  await page.type("input[name=otp]",otp);
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click(submit)]);
  assert.equal(page.url(),origin+"/admin");
  assert.equal(await status({...login,otp}),403);
  const concurrent={...login,otp:generator.generate({timestamp:Date.now()+30000})};
  assert.deepEqual((await Promise.all([status(concurrent),status(concurrent)])).sort(),[200,403]);
  await wait(1000);
  await Promise.all([page.waitForNavigation({timeout:12000}),page.click("aside form button[type=submit]")]);
  console.log("Password, email, OTP checks, replay, concurrency, protected reads and logout. PASS");
}
