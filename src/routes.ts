import { Router, Request, Response } from "express";
import { pool } from "./db.js";

const router = Router();


router.post("/products", async (req: Request, res: Response) => {
  const { sku, quantity_on_hand } = req.body;

  if (!sku || typeof sku !== "string") {
    res.status(400).json({ error: "sku is required and must be a string" });
    return;
  }

  if (!Number.isInteger(quantity_on_hand) || quantity_on_hand < 0) {
    res.status(400).json({ error: "quantity_on_hand must be a non-negative integer" });
    return;
  }

  try {
    const result = await pool.query(
      "INSERT INTO products (sku, quantity_on_hand) VALUES ($1, $2) RETURNING *",
      [sku, quantity_on_hand]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(409).json({ error: "SKU already exists" });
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

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock the product row to prevent concurrent modifications
    const productResult = await client.query(
      "SELECT id, quantity_on_hand FROM products WHERE id = $1 FOR UPDATE",
      [product_id]
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: "Product not found" });
      return;
    }

    const product = productResult.rows[0];

    if (product.quantity_on_hand < quantity) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: "Insufficient inventory" });
      return;
    }

    // Decrement inventory
    await client.query(
      "UPDATE products SET quantity_on_hand = quantity_on_hand - $1 WHERE id = $2",
      [quantity, product_id]
    );

    // Create the order
    const orderResult = await client.query(
      "INSERT INTO orders (product_id, quantity) VALUES ($1, $2) RETURNING *",
      [product_id, quantity]
    );

    await client.query("COMMIT");
    res.status(201).json(orderResult.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error placing order:", err);
    res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

export default router;