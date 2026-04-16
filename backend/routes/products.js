const express = require("express");
const db = require("../database");
const { authenticateToken } = require("../server");

const router = express.Router();

// GET /api/products - return all products with vendor name
router.get("/", authenticateToken, (req, res) => {
  try {
    const products = db
      .prepare(
        `SELECT p.id, p.name, p.description, p.price, p.quantity, p.vendor_id, p.image,
                u.name AS vendor_name
         FROM products p
         JOIN users u ON p.vendor_id = u.id
         ORDER BY p.id DESC`
      )
      .all();

    res.json(products);
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ error: "Failed to fetch products." });
  }
});

// GET /api/products/vendor - return products for the logged-in vendor
router.get("/vendor", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "vendor") {
      return res
        .status(403)
        .json({ error: "Access denied. Vendors only." });
    }

    const products = db
      .prepare(
        `SELECT * FROM products WHERE vendor_id = ? ORDER BY id DESC`
      )
      .all(req.user.id);

    res.json(products);
  } catch (err) {
    console.error("Get vendor products error:", err);
    res.status(500).json({ error: "Failed to fetch vendor products." });
  }
});

// POST /api/products - vendor only: add product
router.post("/", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "vendor") {
      return res
        .status(403)
        .json({ error: "Access denied. Vendors only." });
    }

    const { name, description, price, quantity, image } = req.body;

    if (!name || price === undefined || quantity === undefined) {
      return res
        .status(400)
        .json({ error: "Name, price, and quantity are required." });
    }

    if (isNaN(price) || price < 0) {
      return res.status(400).json({ error: "Price must be a positive number." });
    }

    if (isNaN(quantity) || quantity < 0) {
      return res
        .status(400)
        .json({ error: "Quantity must be a positive integer." });
    }

    const stmt = db.prepare(
      "INSERT INTO products (name, description, price, quantity, vendor_id, image) VALUES (?, ?, ?, ?, ?, ?)"
    );
    const result = stmt.run(
      name,
      description || "",
      parseFloat(price),
      parseInt(quantity),
      req.user.id,
      image || "🛍️"
    );

    const newProduct = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(result.lastInsertRowid);

    res.status(201).json(newProduct);
  } catch (err) {
    console.error("Add product error:", err);
    res.status(500).json({ error: "Failed to add product." });
  }
});

// DELETE /api/products/:id - vendor only: delete own product
router.delete("/:id", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "vendor") {
      return res
        .status(403)
        .json({ error: "Access denied. Vendors only." });
    }

    const productId = parseInt(req.params.id);

    // Check product exists and belongs to this vendor
    const product = db
      .prepare("SELECT * FROM products WHERE id = ? AND vendor_id = ?")
      .get(productId, req.user.id);

    if (!product) {
      return res
        .status(404)
        .json({ error: "Product not found or you don't have permission to delete it." });
    }

    // Remove from all carts first
    db.prepare("DELETE FROM cart WHERE product_id = ?").run(productId);

    // Delete the product
    db.prepare("DELETE FROM products WHERE id = ?").run(productId);

    res.json({ message: "Product deleted successfully." });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ error: "Failed to delete product." });
  }
});

module.exports = router;
