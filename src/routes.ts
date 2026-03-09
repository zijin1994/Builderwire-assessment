import { Router, Request, Response } from "express";
import { AppError } from "./errors.js";
import { createProduct, placeOrder } from "./services.js";

const router = Router();

router.post("/products", async (req: Request, res: Response) => {
  const { sku, quantity_on_hand } = req.body;

  if (!sku || typeof sku !== "string") {
    res.status(400).json({ error: "sku is required and must be a string" });
    return;
  }

  if (!Number.isInteger(quantity_on_hand) || quantity_on_hand < 0) {
    res
      .status(400)
      .json({ error: "quantity_on_hand must be a non-negative integer" });
    return;
  }

  try {
    const product = await createProduct(sku, quantity_on_hand);
    res.status(201).json(product);
  } catch (err: unknown) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error("Error creating product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/orders", async (req: Request, res: Response) => {
  const { product_id, quantity } = req.body;

  if (!Number.isInteger(product_id) || product_id <= 0) {
    res.status(400).json({ error: "product_id must be a positive integer" });
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    res.status(400).json({ error: "quantity must be a positive integer" });
    return;
  }

  try {
    const order = await placeOrder(product_id, quantity);
    res.status(201).json(order);
  } catch (err: unknown) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error("Error placing order:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
