import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:5000";

function CustomerHome() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [addingToCart, setAddingToCart] = useState({});

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/products`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        handleLogout();
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to load products.");
        return;
      }

      setProducts(data);
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleAddToCart = async (productId) => {
    setAddingToCart((prev) => ({ ...prev, [productId]: true }));
    try {
      const response = await fetch(`${API_BASE}/api/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.error || "Failed to add to cart.", true);
        return;
      }

      showToast("Added to cart successfully!");
    } catch (err) {
      showToast("Unable to add to cart. Try again.", true);
    } finally {
      setAddingToCart((prev) => ({ ...prev, [productId]: false }));
    }
  };

  return (
    <div className="page-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span>🛒</span> Local Shopping
        </div>
        <div className="navbar-actions">
          <span className="navbar-user">Hello, {user.name || "Customer"}</span>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate("/cart")}
          >
            View Cart
          </button>
          <button
            className="btn btn-outline btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Page Content */}
      <main className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">All Products</h1>
            <p className="page-subtitle">
              Browse and add products to your cart
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchProducts}
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <span>⚠</span> {error}
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p className="loading-text">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>No products available</h3>
            <p>Check back later for new products from vendors.</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((product) => (
              <div key={product.id} className="product-card">
                <div className="product-image-banner">
                  <span className="product-emoji">{product.image || "🛍️"}</span>
                </div>
                <div className="product-card-body">
                <div className="product-card-header">
                  <h3 className="product-name">{product.name}</h3>
                  <p className="product-vendor">by {product.vendor_name}</p>
                </div>
                <p className="product-description">
                  {product.description || "No description available."}
                </p>
                <div className="product-card-footer">
                  <span className="product-price">
                    ₹{parseFloat(product.price).toFixed(2)}
                  </span>
                  <span
                    className={`product-stock ${
                      product.quantity === 0 ? "out-of-stock" : ""
                    }`}
                  >
                    {product.quantity === 0
                      ? "Out of stock"
                      : `${product.quantity} in stock`}
                  </span>
                </div>
                <button
                  className="btn btn-primary product-add-btn"
                  onClick={() => handleAddToCart(product.id)}
                  disabled={product.quantity === 0 || addingToCart[product.id]}
                >
                  {addingToCart[product.id]
                    ? "Adding..."
                    : product.quantity === 0
                    ? "Out of Stock"
                    : "Add to Cart"}
                </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.isError ? "toast-error" : ""}`}>
          {toast.isError ? "⚠ " : "✓ "} {toast.message}
        </div>
      )}
    </div>
  );
}

export default CustomerHome;
