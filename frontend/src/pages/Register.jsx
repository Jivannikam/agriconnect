import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "farmer",
  });
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/auth/register", form);
      navigate("/login");
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((d) => `${d.loc[d.loc.length - 1]}: ${d.msg}`).join(", "));
      } else {
        setError(detail || "Registration failed");
      }
    }
  }

  const inputStyle = { width: "100%", padding: 8, marginBottom: 12 };

  return (
    <div style={{ maxWidth: 360, margin: "60px auto", padding: 24 }}>
      <h2>Create account</h2>
      <form onSubmit={handleSubmit}>
        <input name="full_name" placeholder="Full name" value={form.full_name}
          onChange={handleChange} required style={inputStyle} />
        <input name="email" type="email" placeholder="Email" value={form.email}
          onChange={handleChange} required style={inputStyle} />
        <input name="password" type="password" placeholder="Password (min 8 characters)"
          value={form.password} onChange={handleChange} required style={inputStyle} />
        <select name="role" value={form.role} onChange={handleChange} style={inputStyle}>
          <option value="farmer">Farmer</option>
          <option value="buyer">Buyer</option>
        </select>
        {error && <p style={{ color: "red" }}>{error}</p>}
        <button type="submit" style={{ padding: "8px 16px" }}>Register</button>
      </form>
      <p>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
}