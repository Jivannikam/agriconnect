import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../AuthContext";

const BUYER_ACTIONS = {
  placed: [{ status: "cancelled", label: "Cancel" }],
};

const SELLER_ACTIONS = {
  placed: [
    { status: "accepted", label: "Accept" },
    { status: "rejected", label: "Reject" },
  ],
  accepted: [{ status: "shipped", label: "Mark shipped" }],
  shipped: [{ status: "delivered", label: "Mark delivered" }],
};

const STATUS_COLORS = {
  placed: "#1565c0",
  accepted: "#2e7d32",
  shipped: "#ef6c00",
  delivered: "#1b5e20",
  rejected: "#c62828",
  cancelled: "#757575",
};

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [message, setMessage] = useState({ type: "", text: "" });

  const actions = user.role === "buyer" ? BUYER_ACTIONS : SELLER_ACTIONS;

  async function loadOrders() {
    const res = await api.get("/orders");
    setOrders(res.data);
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function changeStatus(orderId, newStatus) {
    setMessage({ type: "", text: "" });
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus });
      setMessage({ type: "success", text: `Order #${orderId} is now ${newStatus}` });
      loadOrders();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.detail || "Could not update the order",
      });
    }
  }

  const cell = { border: "1px solid #ccc", padding: 8, textAlign: "left" };

  return (
    <div>
      <h2>{user.role === "buyer" ? "My Orders" : "Orders for my products"}</h2>

      {message.text && (
        <p style={{ color: message.type === "error" ? "red" : "green" }}>
          {message.text}
        </p>
      )}

      {orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={cell}>Order</th>
              <th style={cell}>Product</th>
              <th style={cell}>Quantity (quintals)</th>
              <th style={cell}>Price per quintal</th>
              <th style={cell}>Total</th>
              <th style={cell}>Status</th>
              <th style={cell}>Date</th>
              <th style={cell}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td style={cell}>#{o.id}</td>
                <td style={cell}>{o.product_title || `#${o.product_id}`}</td>
                <td style={cell}>{o.quantity_quintals}</td>
                <td style={cell}>{o.price_per_quintal}</td>
                <td style={cell}>{o.total_amount}</td>
                <td style={cell}>
                  <strong style={{ color: STATUS_COLORS[o.status] }}>{o.status}</strong>
                </td>
                <td style={cell}>{new Date(o.created_at).toLocaleDateString()}</td>
                <td style={cell}>
                  {(actions[o.status] || []).map((a) => (
                    <button
                      key={a.status}
                      onClick={() => changeStatus(o.id, a.status)}
                      style={{ marginRight: 8 }}
                    >
                      {a.label}
                    </button>
                  ))}
                  {!(actions[o.status] || []).length && "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}