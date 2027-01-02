import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../api";
import { useAuth } from "../AuthContext";

const COLORS = [ "#2e7d32", "#1565c0", "#ef6c00", "#6a1b9a", "#c62828", "#00838f", "#757575"];

const money = (value) =>
  Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });

function Card({ title, value, color }) {
  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16, minWidth: 180 }}>
      <div style={{ color: "#666", fontSize: 14 }}>{title}</div>
      <div style={{ fontSize: 24, fontWeight: "bold", color }}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isFarmer = user.role === "farmer";
  const [profit, setProfit] = useState(null);
  const [categories, setCategories] = useState([]);
  const [orderStats, setOrderStats] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const stats = await api.get("/dashboard/order-stats");
        setOrderStats(stats.data);
        if (isFarmer) {
          const [p, c] = await Promise.all([
            api.get("/dashboard/profit-summary"),
            api.get("/dashboard/expenses-by-category"),
          ]);
          setProfit(p.data);
          setCategories(c.data);
        }
      } catch (err) {
        setError(err.response?.data?.detail || "Could not load the dashboard");
      }
    }
    load();
  }, [isFarmer]);

  const profitChart = (profit?.items || []).map((i) => ({
    crop: i.crop_name,
    Expenses: Number(i.total_expenses),
    Sales: Number(i.total_sales),
    Profit: Number(i.profit),
  }));

  const categoryChart = categories.map((c) => ({
    name: c.category,
    value: Number(c.total),
  }));

  const cell = { border: "1px solid #ccc", padding: 8, textAlign: "left" };

  return (
    <div>
      <h2>Dashboard</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}

      {isFarmer && profit && (
        <>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
            <Card title="Total expenses" value={`₹ ${money(profit.total_expenses)}`} color="#c62828" />
            <Card title="Total sales (delivered)" value={`₹ ${money(profit.total_sales)}`} color="#1565c0" />
            <Card
              title="Total profit"
              value={`₹ ${money(profit.total_profit)}`}
              color={Number(profit.total_profit) >= 0 ? "#2e7d32" : "#c62828"}
            />
          </div>

          <h3>Profit per crop</h3>
          {profitChart.length === 0 ? (
            <p>No data yet. Add expenses and deliver an order to see this chart.</p>
          ) : (
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={profitChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="crop" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Expenses" fill="#c62828" />
                  <Bar dataKey="Sales" fill="#1565c0" />
                  <Bar dataKey="Profit" fill="#2e7d32" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <h3 style={{ marginTop: 32 }}>Expenses by category</h3>
          {categoryChart.length === 0 ? (
            <p>No expenses recorded yet.</p>
          ) : (
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={categoryChart} dataKey="value" nameKey="name" outerRadius={100} label>
                    {categoryChart.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      <h3 style={{ marginTop: 32 }}>Orders by status</h3>
      {orderStats.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <table style={{ borderCollapse: "collapse", minWidth: 240 }}>
          <thead>
            <tr>
              <th style={cell}>Status</th>
              <th style={cell}>Count</th>
            </tr>
          </thead>
          <tbody>
            {orderStats.map((s) => (
              <tr key={s.status}>
                <td style={cell}>{s.status}</td>
                <td style={cell}>{s.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}