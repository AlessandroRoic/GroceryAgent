import type { DatabaseSync } from "node:sqlite";
import type { Express } from "express";
import {
  createInventoryItemRequestSchema,
  type InventoryItem as InventoryItemResponse,
  type InventoryItemsResponse,
} from "@grocery-agent/contracts/inventory-item";
import type { ApiErrorResponse } from "@grocery-agent/contracts/error-response";
import { addInventoryItem } from "./addInventoryItem.ts";
import { listInventory } from "./listInventory.ts";

const invalidInventoryItemMessage =
  "Invalid inventory item: name and quantity must be non-empty text";

export function registerInventoryItemRoutes(app: Express, database: DatabaseSync): void {
  app.get<Record<string, never>, InventoryItemsResponse, unknown, Record<string, never>>(
    "/api/inventory-items",
    (_request, response) => {
      response.json({ items: listInventory(database) });
    },
  );
  app.post<
    Record<string, never>,
    InventoryItemResponse | ApiErrorResponse,
    unknown,
    Record<string, never>
  >("/api/inventory-items", (request, response) => {
    const parsed = createInventoryItemRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ message: invalidInventoryItemMessage });
      return;
    }
    response.status(201).json(addInventoryItem(database, parsed.data));
  });
}
