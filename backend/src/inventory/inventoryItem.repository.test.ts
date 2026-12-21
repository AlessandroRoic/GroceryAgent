import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";

import { openDatabase } from "../db/openDatabase.ts";
import { listInventoryItems, saveInventoryItem } from "./inventoryItem.repository.ts";

async function temporaryDatabasePath(context: TestContext): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "grocery-agent-"));
  context.after(() => rm(directory, { recursive: true, force: true }));
  return join(directory, "household.sqlite");
}

await test("opening an empty database applies the inventory migration", async (context) => {
  const path = await temporaryDatabasePath(context);
  using database = openDatabase(path);
  assert.deepEqual(
    database
      .prepare("SELECT version FROM schema_migrations ORDER BY version")
      .all()
      .map((row) => row["version"]),
    [1, 2],
  );
  assert.deepEqual(database.prepare("SELECT id FROM inventory_items").all(), []);
});

await test("a saved inventory item is readable after the database is reopened", async (context) => {
  const path = await temporaryDatabasePath(context);
  const saved = (() => {
    using database = openDatabase(path);
    return saveInventoryItem(database, {
      name: "Milk",
      quantity: "about half a bottle",
    });
  })();
  using reopened = openDatabase(path);
  assert.deepEqual(listInventoryItems(reopened), [saved]);
});

await test("listing inventory items returns them in insertion order", async (context) => {
  const path = await temporaryDatabasePath(context);
  using database = openDatabase(path);
  const milk = saveInventoryItem(database, { name: "Milk", quantity: "2 cartons" });
  const eggs = saveInventoryItem(database, { name: "Eggs", quantity: "several" });
  assert.deepEqual(listInventoryItems(database), [milk, eggs]);
});

await test("opening a version 1 database upgrades it without losing existing data", async (context) => {
  const path = await temporaryDatabasePath(context);
  {
    using database = new DatabaseSync(path);
    database.exec(`
        CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY);
        INSERT INTO schema_migrations (version) VALUES (1);
        CREATE TABLE restart_probe (value TEXT);
        INSERT INTO restart_probe (value) VALUES ('kept');
      `);
  }
  {
    using upgraded = openDatabase(path);
    assert.equal(upgraded.prepare("SELECT value FROM restart_probe").get()?.["value"], "kept");
    assert.deepEqual(
      upgraded
        .prepare("SELECT version FROM schema_migrations ORDER BY version")
        .all()
        .map((row) => row["version"]),
      [1, 2],
    );
    saveInventoryItem(upgraded, { name: "Bread", quantity: "1 loaf" });
  }
  using reopened = openDatabase(path);
  assert.deepEqual(
    reopened
      .prepare("SELECT version FROM schema_migrations ORDER BY version")
      .all()
      .map((row) => row["version"]),
    [1, 2],
  );
  assert.deepEqual(listInventoryItems(reopened), [{ id: 1, name: "Bread", quantity: "1 loaf" }]);
});

await test("inventory items reject blank names and quantities", async (context) => {
  const path = await temporaryDatabasePath(context);
  using database = openDatabase(path);
  assert.throws(
    () => saveInventoryItem(database, { name: "   ", quantity: "2" }),
    /CHECK constraint failed/,
  );
  assert.throws(
    () => saveInventoryItem(database, { name: "Milk", quantity: "  " }),
    /CHECK constraint failed/,
  );
  assert.deepEqual(listInventoryItems(database), []);
});
