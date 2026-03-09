import { Router, Request, Response } from "express";
import { pool } from "./db.js";

const router = Router();


router.post("/products", async (req: Request, res: Response) => {

  res.status(501).json({ error: "Not implemented" });
});


router.post("/orders", async (req: Request, res: Response) => {

  res.status(501).json({ error: "Not implemented" });
});

export default router;