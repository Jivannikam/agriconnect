import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  const barStyle = {
    display: "flex",
    gap: 16,
    alignItems: "center",
    padding: "12px 24px",
    background: "#2e7d32",
    color: "white",
  };
  const linkStyle = { color: "white", textDecoration: "none" };

     return (
    <nav style={barStyle}>
      <strong>AgriConnect</strong>
      <Link to="/" style={linkStyle}>Home</Link>
      {user.role === "farmer" && (
        <Link to="/farms" style={linkStyle}>My Farms</Link>
      )}
      <Link to="/marketplace" style={linkStyle}>Marketplace</Link>
      <Link to="/orders" style={linkStyle}>Orders</Link>
      <Link to="/dashboard" style={linkStyle}>Dashboard</Link>
      <Link to="/crop-cycles" style={linkStyle}>Crop Cycles</Link>
      <span style={{ marginLeft: "auto" }}>
        {user.full_name} ({user.role})
      </span>
      <button onClick={logout}>Logout</button>
    </nav>
  );
}