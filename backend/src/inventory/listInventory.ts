import type { DatabaseSync } from "node:sqlite";
import type { InventoryItem } from "./inventoryItem.repository.ts";
import { listInventoryItems } from "./inventoryItem.repository.ts";

export function listInventory(database: DatabaseSync): InventoryItem[] {
  return listInventoryItems(database);
}
