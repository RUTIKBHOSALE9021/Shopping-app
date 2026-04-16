const express = require("express");
const db = require("../database");
const { authenticateToken } = require("../server");

const router = express.Router();

// GET /api/cart - return cart items for logged-in customer
router.get("/", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "customer") {
      return res
        .status(403)
        .json({ error: "Access denied. Customers only." });
    }

    const cartItems = db
      .prepare(
        `SELECT c.id, c.quantity AS cart_quantity, c.product_id,
                p.name AS product_name, p.description, p.price, p.quantity AS stock_quantity
         FROM cart c
         JOIN products p ON c.product_id = p.id
         WHERE c.customer_id = ?
         ORDER BY c.id DESC`
      )
      .all(req.user.id);

    res.json(cartItems);
  } catch (err) {
    console.error("Get cart error:", err);
    res.status(500).json({ error: "Failed to fetch cart." });
  }
});

// POST /api/cart - add product to cart (or increment quantity if exists)
router.post("/", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "customer") {
      return res
        .status(403)
        .json({ error: "Access denied. Customers only." });
    }

    const { product_id, quantity } = req.body;

    if (!product_id) {
      return res.status(400).json({ error: "Product ID is required." });
    }

    const qty = parseInt(quantity) || 1;

    // Check product exists and has stock
    const product = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(product_id);

    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    if (product.quantity < qty) {
      return res
        .status(400)
        .json({ error: "Insufficient stock available." });
    }

    // Check if item already exists in cart
    const existingItem = db
      .prepare(
        "SELECT * FROM cart WHERE customer_id = ? AND product_id = ?"
      )
      .get(req.user.id, product_id);

    if (existingItem) {
      // Increment quantity
      const newQty = existingItem.quantity + qty;
      if (product.quantity < newQty) {
        return res
          .status(400)
          .json({ error: "Not enough stock to add more of this item." });
      }
      db.prepare("UPDATE cart SET quantity = ? WHERE id = ?").run(
        newQty,
        existingItem.id
      );
      res.json({ message: "Cart updated successfully.", quantity: newQty });
    } else {
      // Insert new cart item
      db.prepare(
        "INSERT INTO cart (customer_id, product_id, quantity) VALUES (?, ?, ?)"
      ).run(req.user.id, product_id, qty);
      res.status(201).json({ message: "Product added to cart." });
    }
  } catch (err) {
    console.error("Add to cart error:", err);
    res.status(500).json({ error: "Failed to add product to cart." });
  }
});

// DELETE /api/cart/:id - remove item from cart
router.delete("/:id", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "customer") {
      return res
        .status(403)
        .json({ error: "Access denied. Customers only." });
    }

    const cartItemId = parseInt(req.params.id);

    // Check cart item belongs to this customer
    const cartItem = db
      .prepare("SELECT * FROM cart WHERE id = ? AND customer_id = ?")
      .get(cartItemId, req.user.id);

    if (!cartItem) {
      return res
        .status(404)
        .json({ error: "Cart item not found." });
    }

    db.prepare("DELETE FROM cart WHERE id = ?").run(cartItemId);

    res.json({ message: "Item removed from cart." });
  } catch (err) {
    console.error("Remove from cart error:", err);
    res.status(500).json({ error: "Failed to remove item from cart." });
  }
});

// POST /api/cart/checkout - decrement product quantities and clear cart
router.post("/checkout", authenticateToken, (req, res) => {
  try {
    if (req.user.user_type !== "customer") {
      return res
        .status(403)
        .json({ error: "Access denied. Customers only." });
    }

    const cartItems = db
      .prepare(
        `SELECT c.id, c.quantity AS cart_quantity, c.product_id,
                p.name AS product_name, p.quantity AS stock_quantity
         FROM cart c
         JOIN products p ON c.product_id = p.id
         WHERE c.customer_id = ?`
      )
      .all(req.user.id);

    if (cartItems.length === 0) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    // Verify stock availability before processing
    for (const item of cartItems) {
      if (item.stock_quantity < item.cart_quantity) {
        return res.status(400).json({
          error: `Insufficient stock for "${item.product_name}". Available: ${item.stock_quantity}, Requested: ${item.cart_quantity}`,
        });
      }
    }

    // Use a transaction to ensure atomicity
    const checkoutTransaction = db.transaction(() => {
      for (const item of cartItems) {
        // Decrement product stock
        db.prepare(
          "UPDATE products SET quantity = quantity - ? WHERE id = ?"
        ).run(item.cart_quantity, item.product_id);
      }

      // Clear the customer's cart
      db.prepare("DELETE FROM cart WHERE customer_id = ?").run(req.user.id);
    });

    checkoutTransaction();

    res.json({ message: "Checkout successful! Thank you for your order." });
  } catch (err) {
    console.error("Checkout error:", err);
    res.status(500).json({ error: "Failed to process checkout." });
  }
});

module.exports = router;
