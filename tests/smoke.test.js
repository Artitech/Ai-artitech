import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { app } from "../server.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test("health endpoint reports the API is alive", async () => {
  const response = await fetch(baseUrl + "/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", service: "artitech-api" });
});

test("chat rejects an empty message before calling the provider", async () => {
  const response = await fetch(baseUrl + "/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "   " }),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /non-empty string/);
});

test("chat rejects non-string input", async () => {
  const response = await fetch(baseUrl + "/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: 42 }),
  });
  assert.equal(response.status, 400);
});