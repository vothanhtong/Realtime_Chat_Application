import { describe, it, expect, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { getAllowedOrigins, getPrimaryClientUrl, findInvalidOrigins } from "../src/config/cors.js";

// CLIENT_URL sai định dạng là lỗi deploy hay gặp nhất: trình duyệt gửi
// `Origin: https://app.vercel.app` (không có "/"), nên "https://app.vercel.app/"
// trong CLIENT_URL trước đây không khớp → mọi request từ frontend bị CORS chặn.

const ORIGINAL = process.env.CLIENT_URL;
afterEach(() => {
  process.env.CLIENT_URL = ORIGINAL;
});

describe("CLIENT_URL parsing", () => {
  it("trims spaces and trailing slashes, drops empty entries", () => {
    process.env.CLIENT_URL = " https://app.vercel.app/ ,http://localhost:5173//,, ";
    expect(getAllowedOrigins()).toEqual(["https://app.vercel.app", "http://localhost:5173"]);
    expect(getPrimaryClientUrl()).toBe("https://app.vercel.app");
  });

  it("flags entries that can never match a browser Origin", () => {
    expect(
      findInvalidOrigins(["https://ok.app", "app.vercel.app", "https://x.app/path", "http://localhost:5173"])
    ).toEqual(["app.vercel.app", "https://x.app/path"]);
  });

  it("allows the frontend origin even when CLIENT_URL has a trailing slash", async () => {
    process.env.CLIENT_URL = "https://app.vercel.app/";
    const res = await request(createApp({ rateLimit: false }))
      .options("/api/auth/refresh")
      .set("Origin", "https://app.vercel.app")
      .set("Access-Control-Request-Method", "POST");

    expect(res.headers["access-control-allow-origin"]).toBe("https://app.vercel.app");
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("still rejects origins that are not listed", async () => {
    process.env.CLIENT_URL = "https://app.vercel.app";
    const res = await request(createApp({ rateLimit: false }))
      .options("/api/auth/refresh")
      .set("Origin", "https://evil.example")
      .set("Access-Control-Request-Method", "POST");

    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
