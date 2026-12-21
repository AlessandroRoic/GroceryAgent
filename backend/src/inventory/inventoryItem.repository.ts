import type { DatabaseSync } from "node:sqlite";

export interface InventoryItem {
  id: number;
  name: string;
  quantity: string;
}

export interface NewInventoryItem {
  name: string;
  quantity: string;
}

export function saveInventoryItem(database: DatabaseSync, item: NewInventoryItem): InventoryItem {
  const inserted = database
    .prepare("INSERT INTO inventory_items (name, quantity) VALUES (?, ?)")
    .run(item.name, item.quantity);
  const row = database
    .prepare("SELECT id, name, quantity FROM inventory_items WHERE id = ?")
    .get(inserted.lastInsertRowid);
  if (row === undefined) {
    throw new Error(
      `Inventory item ${String(inserted.lastInsertRowid)} was not found after insert`,
    );
  }
  return {
    id: Number(row["id"]),
    name: String(row["name"]),
    quantity: String(row["quantity"]),
  };
}

export function listInventoryItems(database: DatabaseSync): InventoryItem[] {
  return database
    .prepare("SELECT id, name, quantity FROM inventory_items ORDER BY id")
    .all()
    .map((row) => ({
      id: Number(row["id"]),
      name: String(row["name"]),
      quantity: String(row["quantity"]),
    }));
}
