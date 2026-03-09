import { pool } from "./db.js";
import { AppError } from "./errors.js";

const PG_UNIQUE_VIOLATION = "23505";

export async function createProduct(sku: string, quantityOnHand: number) {
  try {
    const result = await pool.query(
      "INSERT INTO products (sku, quantity_on_hand) VALUES ($1, $2) RETURNING *",
      [sku, quantityOnHand],
    );
    return result.rows[0];
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && err.code === PG_UNIQUE_VIOLATION) {
      throw new AppError(409, "SKU already exists");
    }
    throw err;
  }
}

export async function placeOrder(productId: number, quantity: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const productResult = await client.query(
      "SELECT id, quantity_on_hand FROM products WHERE id = $1 FOR UPDATE",
      [productId],
    );

    if (productResult.rows.length === 0) {
      throw new AppError(400, "Product not found");
    }

    const product = productResult.rows[0];

    if (product.quantity_on_hand < quantity) {
      throw new AppError(400, "Insufficient inventory");
    }

    await client.query(
      "UPDATE products SET quantity_on_hand = quantity_on_hand - $1 WHERE id = $2",
      [quantity, productId],
    );

    const orderResult = await client.query(
      "INSERT INTO orders (product_id, quantity) VALUES ($1, $2) RETURNING *",
      [productId, quantity],
    );

    await client.query("COMMIT");
    return orderResult.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
