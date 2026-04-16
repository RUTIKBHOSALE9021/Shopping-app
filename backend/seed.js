const bcrypt = require("bcryptjs");
const db = require("./database");

// Add image column if it doesn't exist (migration)
const cols = db.prepare("PRAGMA table_info(products)").all();
if (!cols.find((c) => c.name === "image")) {
  db.exec("ALTER TABLE products ADD COLUMN image TEXT DEFAULT '🛍️'");
}

// Clear existing data
db.exec("DELETE FROM cart");
db.exec("DELETE FROM products");
db.exec("DELETE FROM users");
db.exec("DELETE FROM sqlite_sequence"); // reset auto-increment

// Insert demo users
const hashedPassword = bcrypt.hashSync("password123", 10);

const insertUser = db.prepare(
  "INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)"
);

const vendor1 = insertUser.run("Fresh Mart", "freshmart@shop.com", hashedPassword, "vendor");
const vendor2 = insertUser.run("Tech Zone", "techzone@shop.com", hashedPassword, "vendor");
const customer = insertUser.run("Riya Sharma", "riya@gmail.com", hashedPassword, "customer");

console.log("Users inserted:", vendor1.lastInsertRowid, vendor2.lastInsertRowid, customer.lastInsertRowid);

// Insert demo products
const insertProduct = db.prepare(
  "INSERT INTO products (name, description, price, quantity, vendor_id, image) VALUES (?, ?, ?, ?, ?, ?)"
);

// Fresh Mart products (groceries)
insertProduct.run("Fresh Apples (1kg)", "Crisp and juicy red apples sourced from local farms.", 60, 50, vendor1.lastInsertRowid, "🍎");
insertProduct.run("Organic Milk (1L)", "Full-cream organic milk, farm fresh daily.", 55, 30, vendor1.lastInsertRowid, "🥛");
insertProduct.run("Whole Wheat Bread", "Freshly baked whole wheat bread, no preservatives.", 40, 25, vendor1.lastInsertRowid, "🍞");
insertProduct.run("Basmati Rice (5kg)", "Premium long-grain basmati rice.", 320, 15, vendor1.lastInsertRowid, "🍚");
insertProduct.run("Desi Ghee (500g)", "Pure cow ghee, traditionally churned.", 280, 20, vendor1.lastInsertRowid, "🧈");

// Tech Zone products (electronics)
insertProduct.run("USB-C Charging Cable", "Fast charging 3A USB-C cable, 1.5m length.", 199, 40, vendor2.lastInsertRowid, "🔌");
insertProduct.run("Wireless Earbuds", "Bluetooth 5.0 earbuds with 20hr battery life.", 1299, 10, vendor2.lastInsertRowid, "🎧");
insertProduct.run("Phone Stand", "Adjustable aluminum desktop phone/tablet stand.", 349, 35, vendor2.lastInsertRowid, "📱");
insertProduct.run("Power Bank 10000mAh", "Slim power bank with dual USB output.", 899, 12, vendor2.lastInsertRowid, "🔋");
insertProduct.run("Screen Protector", "Tempered glass screen protector, universal 6.5 inch.", 129, 60, vendor2.lastInsertRowid, "🛡️");

console.log("Products inserted.");
console.log("\n--- Demo Login Credentials ---");
console.log("Vendor 1 :  freshmart@shop.com  / password123");
console.log("Vendor 2 :  techzone@shop.com   / password123");
console.log("Customer :  riya@gmail.com      / password123");
