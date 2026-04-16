import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:5000";

function VendorHome() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchVendorProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/products/vendor`, {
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
    fetchVendorProducts();
  }, [fetchVendorProducts]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleDelete = async (productId, productName) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${productName}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(productId);
    try {
      const response = await fetch(`${API_BASE}/api/products/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.error || "Failed to delete product.", true);
        return;
      }

      // Remove product from state
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast(`"${productName}" has been deleted.`);
    } catch (err) {
      showToast("Unable to delete product. Try again.", true);
    } finally {
      setDeletingId(null);
    }
  };

  // Compute stats
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.quantity, 0);
  const totalValue = products.reduce(
    (sum, p) => sum + p.price * p.quantity,
    0
  );

  return (
    <div className="page-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span>🏪</span> Vendor Dashboard
        </div>
        <div className="navbar-actions">
          <span className="navbar-user">Hello, {user.name || "Vendor"}</span>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate("/add-product")}
          >
            + Add Product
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
            <h1 className="page-title">My Products</h1>
            <p className="page-subtitle">Manage your product listings</p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={fetchVendorProducts}
            >
              Refresh
            </button>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/add-product")}
            >
              + Add New Product
            </button>
          </div>
        </div>

        {/* Stats Row */}
        {!loading && products.length > 0 && (
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-value">{totalProducts}</div>
              <div className="stat-label">Total Products</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{totalStock}</div>
              <div className="stat-label">Units in Stock</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">₹{totalValue.toFixed(0)}</div>
              <div className="stat-label">Inventory Value</div>
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <span>⚠</span> {error}
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p className="loading-text">Loading your products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>No products yet</h3>
            <p>Add your first product to start selling.</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: "16px" }}
              onClick={() => navigate("/add-product")}
            >
              + Add Your First Product
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product Name</th>
                  <th>Description</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product, index) => (
                  <tr key={product.id}>
                    <td style={{ color: "var(--text-muted)" }}>{index + 1}</td>
                    <td>
                      <strong>{product.name}</strong>
                    </td>
                    <td style={{ color: "var(--text-secondary)", maxWidth: "200px" }}>
                      {product.description
                        ? product.description.length > 50
                          ? product.description.substring(0, 50) + "..."
                          : product.description
                        : "—"}
                    </td>
                    <td className="td-price">
                      ₹{parseFloat(product.price).toFixed(2)}
                    </td>
                    <td>{product.quantity}</td>
                    <td>
                      <span
                        className={`badge ${
                          product.quantity > 0 ? "badge-success" : "badge-danger"
                        }`}
                      >
                        {product.quantity > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </td>
                    <td>
                      <div className="td-actions">
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(product.id, product.name)}
                          disabled={deletingId === product.id}
                        >
                          {deletingId === product.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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

export default VendorHome;
