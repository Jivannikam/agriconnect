import { useAuth } from "../AuthContext";

export default function Home() {
  const { user, logout } = useAuth();

  return (
    <div style={{ padding: 24 }}>
      <h1>AgriConnect</h1>
      <p>
        Welcome, {user.full_name} ({user.role})
      </p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}