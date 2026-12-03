// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import http from "http";
import { fork, ChildProcess } from "child_process";
import path from "path";

let serverProcess: ChildProcess | null = null;
let baseUrl = "";

beforeAll(async () => {
  const testPort = 42234 + Math.floor(Math.random() * 1000);
  serverProcess = fork(path.resolve(__dirname, "..", "..", "server", "index.cjs"), [], {
    env: {
      ...process.env,
      PORT: String(testPort),
      RELAY_PORT: String(testPort + 10),
      TCP_PORT: String(testPort + 20),
      MODE: "isolated",
      NAME: "dweb-domain-test",
    },
    stdio: ["pipe", "pipe", "pipe", "ipc"],
  });

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Server start timeout")), 15000);
    serverProcess!.stdout?.on("data", (data: Buffer) => {
      if (data.toString().includes("Ports:")) {
        clearTimeout(timeout);
        setTimeout(resolve, 1500);
      }
    });
    serverProcess!.on("error", (err) => { clearTimeout(timeout); reject(err); });
    serverProcess!.on("exit", (code) => { clearTimeout(timeout); if (code !== 0) reject(new Error(`Server exited ${code}`)); });
  });
  baseUrl = `http://127.0.0.1:${testPort}`;
});

afterAll(() => {
  if (serverProcess) { serverProcess.kill("SIGINT"); serverProcess = null; }
});

function fetchUrl(pathname: string, method = "GET", body?: any): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const bodyStr = body ? JSON.stringify(body) : undefined;
    const req = http.request(`${baseUrl}${pathname}`, {
      method,
      headers: bodyStr ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(bodyStr) } : {},
    }, (res) => {
      let data = "";
      res.on("data", (chunk: Buffer) => { data += chunk.toString(); });
      res.on("end", () => { try { resolve({ status: res.statusCode || 500, data: JSON.parse(data) }); } catch { resolve({ status: res.statusCode || 500, data }); } });
    });
    req.on("error", reject);
    req.setTimeout(5000, () => { req.destroy(); reject(new Error("Request timeout")); });
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

describe("Domain API", () => {
  it("registers, binds, resolves, and queries a domain", async () => {
    const reg = await fetchUrl("/api/domain/register", "POST", { name: "test-domain", tier: "free" });
    expect(reg.status).toBe(201);
    expect(reg.data.name).toBe("test-domain");
    expect(reg.data.tier).toBe("free");

    const bind = await fetchUrl("/api/domain/bind", "POST", { name: "test-domain", port: 49750, path: "/ping" });
    expect(bind.status).toBe(200);
    expect(bind.data.port).toBe(49750);

    const resolve = await fetchUrl("/api/domain/resolve/test-domain");
    expect(resolve.status).toBe(200);
    expect(resolve.data.resolved).toBe(true);
    expect(resolve.data.name).toBe("test-domain");

    const query = await fetchUrl("/api/domain/query/test-domain");
    expect(query.status).toBe(200);
    expect(query.data.status).toBe("ok");
    expect(query.data.record.name).toBe("test-domain");
  });

  it("rejects invalid domain names and duplicate registration", async () => {
    const bad = await fetchUrl("/api/domain/register", "POST", { name: "A!", tier: "free" });
    expect(bad.status).toBe(400);

    await fetchUrl("/api/domain/register", "POST", { name: "dup-domain", tier: "free" });
    const dup = await fetchUrl("/api/domain/register", "POST", { name: "dup-domain", tier: "free" });
    expect(dup.status).toBe(409);
  });
});

describe("Proxy SSRF guard", () => {
  it("blocks non-http schemes", async () => {
    const res = await fetchUrl("/api/proxy/fetch?url=" + encodeURIComponent("file:///etc/passwd"));
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(String(res.data.error)).toMatch(/http\/https|Blocked|Invalid/i);
  });

  it("blocks link-local metadata IP", async () => {
    const res = await fetchUrl("/api/proxy/fetch?url=" + encodeURIComponent("http://169.254.169.254/latest/meta-data/"));
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(String(res.data.error)).toMatch(/Blocked/i);
  });

  it("blocks 0.0.0.0", async () => {
    const res = await fetchUrl("/api/proxy/fetch?url=" + encodeURIComponent("http://0.0.0.0:80/"));
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
