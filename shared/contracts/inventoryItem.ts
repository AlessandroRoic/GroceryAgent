import { z } from "zod";

export const inventoryItemSchema = z.strictObject({
  id: z.number().int().positive(),
  name: z.string().min(1),
  quantity: z.string().min(1),
});
export type InventoryItem = z.infer<typeof inventoryItemSchema>;

export const createInventoryItemRequestSchema = z.strictObject({
  name: z.string().trim().min(1),
  quantity: z.string().trim().min(1),
});
export type CreateInventoryItemRequest = z.infer<typeof createInventoryItemRequestSchema>;

export const inventoryItemsResponseSchema = z.strictObject({
  items: z.array(inventoryItemSchema),
});
export type InventoryItemsResponse = z.infer<typeof inventoryItemsResponseSchema>;
