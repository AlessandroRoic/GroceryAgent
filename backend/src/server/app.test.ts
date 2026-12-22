import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import type { Express } from "express";
import { healthResponseSchema } from "@grocery-agent/contracts";
import { apiErrorResponseSchema } from "@grocery-agent/contracts/error-response";
import {
  inventoryItemSchema,
  inventoryItemsResponseSchema,
} from "@grocery-agent/contracts/inventory-item";
import { openDatabase } from "../db/openDatabase.ts";
import { createApp } from "./app.ts";

async function withServer(app: Express, run: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address === "object");
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function withTemporaryDatabase(
  run: (database: DatabaseSync) => Promise<void>,
): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "grocery-agent-app-"));
  const database = openDatabase(join(directory, "household.sqlite"));
  try {
    await run(database);
  } finally {
    database.close();
    await rm(directory, { recursive: true, force: true });
  }
}

await test("GET /health reports that the backend is running", async () => {
  await withTemporaryDatabase(async (database) => {
    await withServer(createApp(database), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health`);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      const body: unknown = await response.json();
      assert.deepEqual(healthResponseSchema.parse(body), { status: "ok" });
    });
  });
});

await test("HTTP responses apply the Express security baseline", async () => {
  await withTemporaryDatabase(async (database) => {
    await withServer(createApp(database), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health`);
      await response.body?.cancel();
      assert.equal(response.headers.get("x-powered-by"), null);
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.equal(response.headers.get("cache-control"), "no-store");
    });
  });
});

await test("a failed health request reports the failure and returns a client-safe API error", async () => {
  let reportedErrors = 0;
  await withTemporaryDatabase(async (database) => {
    const app = createApp(database, undefined, () => {
      reportedErrors += 1;
    });
    app.set("json replacer", () => {
      app.disable("json replacer");
      throw new Error("Internal diagnostic that must stay private");
    });

    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health`);
      assert.equal(response.status, 500);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      const body: unknown = await response.json();
      assert.deepEqual(apiErrorResponseSchema.parse(body), { message: "Internal server error" });
      assert.equal(reportedErrors, 1);
    });
  });
});

await test("valid inventory items are saved and listed in insertion order", async () => {
  await withTemporaryDatabase(async (database) => {
    await withServer(createApp(database), async (baseUrl) => {
      const milkResponse = await fetch(`${baseUrl}/api/inventory-items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Milk", quantity: "2 cartons" }),
      });
      assert.equal(milkResponse.status, 201);
      assert.match(milkResponse.headers.get("content-type") ?? "", /application\/json/);
      const milkBody: unknown = await milkResponse.json();
      const milk = inventoryItemSchema.parse(milkBody);
      assert.deepEqual(
        { name: milk.name, quantity: milk.quantity },
        {
          name: "Milk",
          quantity: "2 cartons",
        },
      );

      const eggsResponse = await fetch(`${baseUrl}/api/inventory-items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "  Eggs  ", quantity: " several " }),
      });
      assert.equal(eggsResponse.status, 201);
      const eggsBody: unknown = await eggsResponse.json();
      const eggs = inventoryItemSchema.parse(eggsBody);
      assert.deepEqual(
        { name: eggs.name, quantity: eggs.quantity },
        {
          name: "Eggs",
          quantity: "several",
        },
      );
      assert.notEqual(eggs.id, milk.id);

      const listResponse = await fetch(`${baseUrl}/api/inventory-items`);
      assert.equal(listResponse.status, 200);
      assert.match(listResponse.headers.get("content-type") ?? "", /application\/json/);
      const listBody: unknown = await listResponse.json();
      assert.deepEqual(inventoryItemsResponseSchema.parse(listBody), { items: [milk, eggs] });
    });
  });
});

await test("invalid inventory items are rejected without being saved", async () => {
  await withTemporaryDatabase(async (database) => {
    await withServer(createApp(database), async (baseUrl) => {
      const invalidPayloads = [
        {},
        { name: "Milk" },
        { name: "  ", quantity: "2 cartons" },
        { name: "Milk", quantity: "\t" },
        { name: 42, quantity: "2 cartons" },
        { name: "Milk", quantity: "2 cartons", extra: true },
      ];
      await Promise.all(
        invalidPayloads.map(async (payload) => {
          const response = await fetch(`${baseUrl}/api/inventory-items`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
          assert.equal(response.status, 400);
          assert.match(response.headers.get("content-type") ?? "", /application\/json/);
          const body: unknown = await response.json();
          assert.deepEqual(apiErrorResponseSchema.parse(body), {
            message: "Invalid inventory item: name and quantity must be non-empty text",
          });
        }),
      );

      const listResponse = await fetch(`${baseUrl}/api/inventory-items`);
      assert.equal(listResponse.status, 200);
      const listBody: unknown = await listResponse.json();
      assert.deepEqual(inventoryItemsResponseSchema.parse(listBody), { items: [] });
    });
  });
});

await test("malformed JSON returns a client-safe error without reporting a server failure", async () => {
  let reportedErrors = 0;
  await withTemporaryDatabase(async (database) => {
    const app = createApp(database, undefined, () => {
      reportedErrors += 1;
    });
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/inventory-items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      });
      assert.equal(response.status, 400);
      const body: unknown = await response.json();
      assert.deepEqual(apiErrorResponseSchema.parse(body), { message: "Invalid JSON body" });
      assert.equal(reportedErrors, 0);
    });
  });
});

await test("oversized JSON bodies return a client-safe error", async () => {
  let reportedErrors = 0;
  await withTemporaryDatabase(async (database) => {
    const app = createApp(database, undefined, () => {
      reportedErrors += 1;
    });
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/inventory-items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Milk", quantity: "x".repeat(11_000) }),
      });
      assert.equal(response.status, 413);
      const body: unknown = await response.json();
      assert.deepEqual(apiErrorResponseSchema.parse(body), {
        message: "Request body is too large",
      });
      assert.equal(reportedErrors, 0);
    });
  });
});
