import type { DatabaseSync } from "node:sqlite";
import type { InventoryItem, NewInventoryItem } from "./inventoryItem.repository.ts";
import { saveInventoryItem } from "./inventoryItem.repository.ts";

export function addInventoryItem(database: DatabaseSync, item: NewInventoryItem): InventoryItem {
  return saveInventoryItem(database, item);
}
