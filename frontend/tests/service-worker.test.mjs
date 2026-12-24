import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

function worker() {
  const callbacks = new Map();
  const added = [];
  const deleted = [];
  const cache = {
    addAll: async (paths) => added.push(...paths),
    match: async () => undefined,
  };
  const context = {
    URL,
    caches: {
      open: async (name) => { assert.equal(name, "threadiq-v2"); return cache; },
      keys: async () => ["threadiq-v1", "threadiq-v2", "another-app"],
      delete: async (name) => deleted.push(name),
    },
    fetch: async () => "network",
    self: {
      location: { origin: "https://threadiq.example" },
      addEventListener: (name, callback) => callbacks.set(name, callback),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
  };
  vm.runInNewContext(source, context);
  return { callbacks, added, deleted };
}

test("precache contains public install assets and activation only removes old ThreadIQ caches", async () => {
  const { callbacks, added, deleted } = worker();
  let pending;
  const event = { waitUntil: (promise) => { pending = promise; } };
  callbacks.get("install")(event);
  await pending;
  assert.deepEqual(added, ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-icon.png"]);
  callbacks.get("activate")(event);
  await pending;
  assert.deepEqual(deleted, ["threadiq-v1"]);
});

test("private, dynamic, non-GET, navigation and cross-origin requests bypass the worker", async () => {
  const { callbacks } = worker();
  const intercepts = (url, extras = {}) => {
    let handled = false;
    callbacks.get("fetch")({
      request: { url, method: "GET", mode: "cors", ...extras },
      respondWith: () => { handled = true; },
    });
    return handled;
  };
  const origin = "https://threadiq.example";
  assert.equal(intercepts(origin + "/"), false);
  assert.equal(intercepts(origin + "/try-on", { mode: "navigate" }), false);
  assert.equal(intercepts(origin + "/api/v1/auth/me"), false);
  assert.equal(intercepts(origin + "/uploads/user-image.png"), false);
  assert.equal(intercepts(origin + "/icons/icon-192.png?private=1"), false);
  assert.equal(intercepts(origin + "/icons/icon-192.png", { method: "POST" }), false);
  assert.equal(intercepts("https://other.example/icons/icon-192.png"), false);
  assert.equal(intercepts(origin + "/icons/icon-192.png"), true);
});
