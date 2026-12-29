import { useAuth } from "../AuthContext";

export default function Home() {
  const { user } = useAuth();

  return (
    <div>
      <h1>Welcome, {user.full_name}</h1>
      <p>You are logged in as a {user.role}.</p>
    </div>
  );
}