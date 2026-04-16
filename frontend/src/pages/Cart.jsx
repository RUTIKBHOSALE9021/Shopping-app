import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:5000";

function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [toast, setToast] = useState(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchCart = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/cart`, {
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
        setError(data.error || "Failed to load cart.");
        return;
      }

      setCartItems(data);
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleRemoveItem = async (cartItemId, productName) => {
    setRemovingId(cartItemId);
    try {
      const response = await fetch(`${API_BASE}/api/cart/${cartItemId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.error || "Failed to remove item.", true);
        return;
      }

      setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
      showToast(`"${productName}" removed from cart.`);
    } catch (err) {
      showToast("Unable to remove item. Try again.", true);
    } finally {
      setRemovingId(null);
    }
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      showToast("Your cart is empty.", true);
      return;
    }

    const confirmed = window.confirm(
      `Confirm checkout for ${cartItems.length} item(s)? Total: ₹${totalPrice.toFixed(2)}`
    );
    if (!confirmed) return;

    setCheckoutLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/cart/checkout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.error || "Checkout failed. Please try again.", true);
        return;
      }

      setCheckoutSuccess(true);
      setCartItems([]);
    } catch (err) {
      showToast("Unable to process checkout. Try again.", true);
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Calculate total price
  const totalPrice = cartItems.reduce((sum, item) => {
    return sum + item.price * item.cart_quantity;
  }, 0);

  return (
    <div className="page-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span>🛒</span> My Cart
        </div>
        <div className="navbar-actions">
          <span className="navbar-user">Hello, {user.name || "Customer"}</span>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate("/customer")}
          >
            Continue Shopping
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
            <h1 className="page-title">Shopping Cart</h1>
            <p className="page-subtitle">
              {cartItems.length === 0 && !loading && !checkoutSuccess
                ? "Your cart is empty"
                : `${cartItems.length} item(s) in your cart`}
            </p>
          </div>
          {!checkoutSuccess && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate("/customer")}
            >
              Continue Shopping
            </button>
          )}
        </div>

        {/* Checkout Success State */}
        {checkoutSuccess && (
          <div
            style={{
              textAlign: "center",
              padding: "60px 24px",
            }}
          >
            <div style={{ fontSize: "4rem", marginBottom: "16px" }}>🎉</div>
            <h2
              style={{
                fontSize: "1.5rem",
                color: "var(--primary-dark)",
                marginBottom: "8px",
              }}
            >
              Order Placed Successfully!
            </h2>
            <p
              style={{
                color: "var(--text-secondary)",
                marginBottom: "24px",
              }}
            >
              Thank you for your order. Your items will be ready soon!
            </p>
            <button
              className="btn btn-primary btn-lg"
              onClick={() => navigate("/customer")}
            >
              Continue Shopping
            </button>
          </div>
        )}

        {error && !checkoutSuccess && (
          <div className="alert alert-error">
            <span>⚠</span> {error}
          </div>
        )}

        {loading && !checkoutSuccess ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p className="loading-text">Loading your cart...</p>
          </div>
        ) : !checkoutSuccess && cartItems.length === 0 && !loading ? (
          <div className="empty-state">
            <div className="empty-state-icon">🛒</div>
            <h3>Your cart is empty</h3>
            <p>Add some products to get started.</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: "16px" }}
              onClick={() => navigate("/customer")}
            >
              Browse Products
            </button>
          </div>
        ) : !checkoutSuccess && cartItems.length > 0 ? (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Product</th>
                    <th>Unit Price</th>
                    <th>Quantity</th>
                    <th>Subtotal</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cartItems.map((item, index) => (
                    <tr key={item.id}>
                      <td style={{ color: "var(--text-muted)" }}>
                        {index + 1}
                      </td>
                      <td>
                        <div>
                          <strong>{item.product_name}</strong>
                          {item.description && (
                            <div
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--text-muted)",
                                marginTop: "2px",
                              }}
                            >
                              {item.description.length > 60
                                ? item.description.substring(0, 60) + "..."
                                : item.description}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="td-price">
                        ₹{parseFloat(item.price).toFixed(2)}
                      </td>
                      <td>
                        <span className="badge badge-success">
                          x{item.cart_quantity}
                        </span>
                      </td>
                      <td className="td-price">
                        ₹{(item.price * item.cart_quantity).toFixed(2)}
                      </td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            handleRemoveItem(item.id, item.product_name)
                          }
                          disabled={removingId === item.id}
                        >
                          {removingId === item.id ? "Removing..." : "Remove"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cart Summary */}
            <div className="cart-summary">
              <div>
                <div className="cart-total-label">
                  Total ({cartItems.length} items)
                </div>
                <div className="cart-total-amount">
                  ₹{totalPrice.toFixed(2)}
                </div>
              </div>
              <div className="cart-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate("/customer")}
                >
                  Continue Shopping
                </button>
                <button
                  className="btn btn-primary btn-lg"
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                >
                  {checkoutLoading
                    ? "Processing..."
                    : `Checkout (₹${totalPrice.toFixed(2)})`}
                </button>
              </div>
            </div>
          </>
        ) : null}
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

export default Cart;
