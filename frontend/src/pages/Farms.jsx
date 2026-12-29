import { useEffect, useState } from "react";
import api from "../api";

const emptyForm = {
  name: "",
  village: "",
  district: "",
  area_acres: "",
  soil_type: "",
};

const SOIL_TYPES = [
  "Black",
  "Red",
  "Laterite",
  "Alluvial",
  "Sandy",
  "Loamy",
  "Clay",
];
export default function Farms() {
  const [farms, setFarms] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function loadFarms() {
    const res = await api.get("/farms");
    setFarms(res.data);
  }

  useEffect(() => {
    loadFarms();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const payload = { ...form, soil_type: form.soil_type || null };
    try {
      if (editingId) {
        await api.patch(`/farms/${editingId}`, payload);
      } else {
        await api.post("/farms", payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      loadFarms();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((d) => `${d.loc[d.loc.length - 1]}: ${d.msg}`).join(", "));
      } else {
        setError(detail || "Could not save farm");
      }
    }
  }

  function startEdit(farm) {
    setEditingId(farm.id);
    setForm({
      name: farm.name,
      village: farm.village,
      district: farm.district,
      area_acres: farm.area_acres,
      soil_type: farm.soil_type || "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this farm?")) return;
    try {
      await api.delete(`/farms/${id}`);
      loadFarms();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete farm");
    }
  }

  const inputStyle = { padding: 8, marginRight: 8, marginBottom: 8 };
  const cell = { border: "1px solid #ccc", padding: 8, textAlign: "left" };

  return (
    <div>
      <h2>My Farms</h2>

      <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
        <h3>{editingId ? "Edit farm" : "Add a farm"}</h3>
        <input name="name" placeholder="Farm name" value={form.name}
          onChange={handleChange} required style={inputStyle} />
        <input name="village" placeholder="Village" value={form.village}
          onChange={handleChange} required style={inputStyle} />
        <input name="district" placeholder="District" value={form.district}
          onChange={handleChange} required style={inputStyle} />
        <input name="area_acres" type="number" step="0.01" min="0.01"
          placeholder="Area (acres)" value={form.area_acres}
          onChange={handleChange} required style={inputStyle} />
               <select name="soil_type" value={form.soil_type}
          onChange={handleChange} style={inputStyle}>
          <option value="">Select soil type </option>
          {SOIL_TYPES.map((soil) => (
            <option key={soil} value={soil}>{soil}</option>
          ))}
        </select>
        <div>
          <button type="submit" style={{ padding: "8px 16px", marginRight: 8 }}>
            {editingId ? "Update" : "Add farm"}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} style={{ padding: "8px 16px" }}>
              Cancel
            </button>
          )}
        </div>
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>

      {farms.length === 0 ? (
        <p>No farms yet. Add your first farm above.</p>
      ) : (
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={cell}>Name</th>
              <th style={cell}>Village</th>
              <th style={cell}>District</th>
              <th style={cell}>Area (acres)</th>
              <th style={cell}>Soil</th>
              <th style={cell}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {farms.map((farm) => (
              <tr key={farm.id}>
                <td style={cell}>{farm.name}</td>
                <td style={cell}>{farm.village}</td>
                <td style={cell}>{farm.district}</td>
                <td style={cell}>{farm.area_acres}</td>
                <td style={cell}>{farm.soil_type || "-"}</td>
                <td style={cell}>
                  <button onClick={() => startEdit(farm)} style={{ marginRight: 8 }}>
                    Edit
                  </button>
                  <button onClick={() => handleDelete(farm.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}