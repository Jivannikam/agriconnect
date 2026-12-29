import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../AuthContext";

const PAGE_SIZE = 5;

export default function Marketplace() {
  const { user } = useAuth();
  const [crops, setCrops] = useState([]);
  const [filters, setFilters] = useState({
    crop_id: "",
    district: "",
    min_price: "",
    max_price: "",
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState({ type: "", text: "" });

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const cropName = (id) => crops.find((c) => c.id === id)?.name || id;

  useEffect(() => {
    api.get("/crops").then((res) => setCrops(res.data));
  }, []);

  async function loadProducts(pageNumber, activeFilters) {
    const params = { page: pageNumber, page_size: PAGE_SIZE };
    Object.entries(activeFilters).forEach(([key, value]) => {
      if (value !== "") params[key] = value;
    });
    const res = await api.get("/products", { params });
    setData(res.data);
  }

  useEffect(() => {
    loadProducts(1, filters);
  }, []);

  function handleFilterChange(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    loadProducts(1, filters);
  }

  function handleReset() {
    const cleared = { crop_id: "", district: "", min_price: "", max_price: "" };
    setFilters(cleared);
    setPage(1);
    loadProducts(1, cleared);
  }

  function goToPage(newPage) {
    setPage(newPage);
    loadProducts(newPage, filters);
  }

  async function handleOrder(product) {
    setMessage({ type: "", text: "" });
    const quantity = quantities[product.id];
    if (!quantity || Number(quantity) <= 0) {
      setMessage({ type: "error", text: "Enter a quantity greater than 0" });
      return;
    }
    try {
      const res = await api.post("/orders", {
        product_id: product.id,
        quantity_quintals: quantity,
      });
      setMessage({
        type: "success",
        text: `Order placed. Total amount: ${res.data.total_amount}`,
      });
      setQuantities({ ...quantities, [product.id]: "" });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setMessage({
        type: "error",
        text: Array.isArray(detail)
          ? detail.map((d) => `${d.loc[d.loc.length - 1]}: ${d.msg}`).join(", ")
          : detail || "Could not place order",
      });
    }
  }

  const inputStyle = { padding: 8, marginRight: 8, marginBottom: 8 };
  const cell = { border: "1px solid #ccc", padding: 8, textAlign: "left" };

  return (
    <div>
      <h2>Marketplace</h2>

      <form onSubmit={handleSearch} style={{ marginBottom: 16 }}>
        <select name="crop_id" value={filters.crop_id}
          onChange={handleFilterChange} style={inputStyle}>
          <option value="">All crops</option>
          {crops.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input name="district" placeholder="District" value={filters.district}
          onChange={handleFilterChange} style={inputStyle} />
        <input name="min_price" type="number" min="0" placeholder="Min price"
          value={filters.min_price} onChange={handleFilterChange} style={inputStyle} />
        <input name="max_price" type="number" min="0" placeholder="Max price"
          value={filters.max_price} onChange={handleFilterChange} style={inputStyle} />
        <button type="submit" style={{ padding: "8px 16px", marginRight: 8 }}>Search</button>
        <button type="button" onClick={handleReset} style={{ padding: "8px 16px" }}>Reset</button>
      </form>

      {message.text && (
        <p style={{ color: message.type === "error" ? "red" : "green" }}>
          {message.text}
        </p>
      )}

      {data.items.length === 0 ? (
        <p>No products found.</p>
      ) : (
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={cell}>Title</th>
              <th style={cell}>Crop</th>
              <th style={cell}>District</th>
              <th style={cell}>Available (quintals)</th>
              <th style={cell}>Price per quintal</th>
              {user.role === "buyer" && <th style={cell}>Order</th>}
            </tr>
          </thead>
          <tbody>
            {data.items.map((p) => (
              <tr key={p.id}>
                <td style={cell}>{p.title}</td>
                <td style={cell}>{cropName(p.crop_id)}</td>
                <td style={cell}>{p.district}</td>
                <td style={cell}>{p.quantity_quintals}</td>
                <td style={cell}>{p.price_per_quintal}</td>
                {user.role === "buyer" && (
                  <td style={cell}>
                    <input type="number" min="0.01" step="0.01" placeholder="Qty"
                      value={quantities[p.id] || ""}
                      onChange={(e) =>
                        setQuantities({ ...quantities, [p.id]: e.target.value })
                      }
                      style={{ width: 70, marginRight: 8, padding: 4 }} />
                    <button onClick={() => handleOrder(p)}>Order</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div style={{ marginTop: 16 }}>
        <button disabled={page <= 1} onClick={() => goToPage(page - 1)}>
          Previous
        </button>
        <span style={{ margin: "0 12px" }}>
          Page {page} of {totalPages} ({data.total} products)
        </span>
        <button disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}