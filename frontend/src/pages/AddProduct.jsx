import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:5000";

function AddProduct() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const EMOJI_OPTIONS = [
    "🍎","🥛","🍞","🍚","🧈","🥦","🍅","🥕","🍋","🫙",
    "🔌","🎧","📱","🔋","🛡️","💻","🖥️","⌨️","🖱️","📷",
    "👗","👟","👜","🧢","🕶️","💍","🧴","🪥","🧹","🪑",
    "🛍️","📦","🎁","🧸","🪴","🕯️","🔑","🧲","🪣","🧺",
  ];
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    quantity: "",
    image: "🛍️",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validation
    if (!formData.name.trim()) {
      setError("Product name is required.");
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price < 0) {
      setError("Please enter a valid price (must be a positive number).");
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (isNaN(quantity) || quantity < 0) {
      setError("Please enter a valid quantity (must be a positive integer).");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim(),
          price,
          quantity,
          image: formData.image,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to add product.");
        return;
      }

      setSuccess(`"${data.name}" has been added successfully!`);
      // Reset form
      setFormData({ name: "", description: "", price: "", quantity: "", image: "🛍️" });

      // Navigate back to vendor page after a short delay
      setTimeout(() => {
        navigate("/vendor");
      }, 1500);
    } catch (err) {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span>🏪</span> Vendor Dashboard
        </div>
        <div className="navbar-actions">
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate("/vendor")}
          >
            Back to Products
          </button>
        </div>
      </nav>

      {/* Page Content */}
      <main className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Add New Product</h1>
            <p className="page-subtitle">
              Fill in the details to list a new product
            </p>
          </div>
        </div>

        <div className="form-card">
          {error && (
            <div className="alert alert-error">
              <span>⚠</span> {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              <span>✓</span> {success} Redirecting...
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Product Image</label>
              <div className="emoji-picker">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={`emoji-btn ${formData.image === emoji ? "selected" : ""}`}
                    onClick={() => setFormData((prev) => ({ ...prev, image: emoji }))}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="name">
                Product Name *
              </label>
              <input
                id="name"
                type="text"
                name="name"
                className="form-input"
                placeholder="e.g. Fresh Organic Apples"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className="form-input"
                placeholder="Describe your product (optional)"
                value={formData.description}
                onChange={handleChange}
                rows={3}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="price">
                  Price (₹) *
                </label>
                <input
                  id="price"
                  type="number"
                  name="price"
                  className="form-input"
                  placeholder="0.00"
                  value={formData.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="quantity">
                  Quantity (Stock) *
                </label>
                <input
                  id="quantity"
                  type="number"
                  name="quantity"
                  className="form-input"
                  placeholder="0"
                  value={formData.quantity}
                  onChange={handleChange}
                  min="0"
                  step="1"
                  required
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={loading || !!success}
              >
                {loading ? "Adding Product..." : "Add Product"}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => navigate("/vendor")}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default AddProduct;
