import { useEffect, useState } from "react";
import api from "../api";

const emptyForm = {
  crop_id: "",
  sowing_date: "",
  expected_harvest_date: "",
  area_acres: "",
};

const today = () => new Date().toISOString().slice(0, 10);

function errorText(err, fallback) {
  const detail = err.response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => `${d.loc[d.loc.length - 1]}: ${d.msg}`).join(", ");
  }
  return detail || fallback;
}

export default function CropCycles() {
  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [farmId, setFarmId] = useState("");
  const [cycles, setCycles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [harvestId, setHarvestId] = useState(null);
  const [harvest, setHarvest] = useState({
    actual_harvest_date: today(),
    yield_quintals: "",
  });
  const [message, setMessage] = useState({ type: "", text: "" });

  const cropName = (id) => crops.find((c) => c.id === id)?.name || `#${id}`;

  useEffect(() => {
    async function loadBasics() {
      try {
        const [f, c] = await Promise.all([api.get("/farms"), api.get("/crops")]);
        setFarms(f.data);
        setCrops(c.data);
        if (f.data.length > 0) setFarmId(String(f.data[0].id));
      } catch (err) {
        setMessage({ type: "error", text: errorText(err, "Could not load farms") });
      }
    }
    loadBasics();
  }, []);

  useEffect(() => {
    if (farmId) loadCycles(farmId);
  }, [farmId]);

  async function loadCycles(id) {
    try {
      const res = await api.get(`/farms/${id}/crop-cycles`);
      setCycles(res.data);
    } catch (err) {
      setMessage({ type: "error", text: errorText(err, "Could not load crop cycles") });
    }
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleAdd(e) {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    try {
      await api.post(`/farms/${farmId}/crop-cycles`, {
        crop_id: Number(form.crop_id),
        sowing_date: form.sowing_date,
        expected_harvest_date: form.expected_harvest_date || null,
        area_acres: form.area_acres,
      });
      setForm(emptyForm);
      setMessage({ type: "success", text: "Crop cycle added" });
      loadCycles(farmId);
    } catch (err) {
      setMessage({ type: "error", text: errorText(err, "Could not add crop cycle") });
    }
  }

  async function updateCycle(cycleId, body, successText) {
    setMessage({ type: "", text: "" });
    try {
      await api.patch(`/farms/${farmId}/crop-cycles/${cycleId}`, body);
      setMessage({ type: "success", text: successText });
      setHarvestId(null);
      loadCycles(farmId);
    } catch (err) {
      setMessage({ type: "error", text: errorText(err, "Could not update crop cycle") });
    }
  }

  function submitHarvest(e, cycleId) {
    e.preventDefault();
    updateCycle(
      cycleId,
      {
        status: "harvested",
        actual_harvest_date: harvest.actual_harvest_date,
        yield_quintals: harvest.yield_quintals,
      },
      "Marked as harvested"
    );
  }

  const inputStyle = { padding: 8, marginRight: 8, marginBottom: 8 };
  const cell = { border: "1px solid #ccc", padding: 8, textAlign: "left" };

  if (farms.length === 0 && !message.text) {
    return (
      <div>
        <h2>Crop Cycles</h2>
        <p>You have no farms yet. Add a farm on the My Farms page first.</p>
      </div>
    );
  }

  return (
    <div>
      <h2>Crop Cycles</h2>

      <div style={{ marginBottom: 16 }}>
        <label>
          Farm:{" "}
          <select value={farmId} onChange={(e) => setFarmId(e.target.value)} style={inputStyle}>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.district})
              </option>
            ))}
          </select>
        </label>
      </div>

      <form onSubmit={handleAdd} style={{ marginBottom: 24 }}>
        <h3>Add a crop cycle</h3>
        <select name="crop_id" value={form.crop_id} onChange={handleChange}
          required style={inputStyle}>
          <option value="">Select crop</option>
          {crops.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <label>
          Sowing date{" "}
          <input name="sowing_date" type="date" value={form.sowing_date}
            onChange={handleChange} required style={inputStyle} />
        </label>
        <label>
          Expected harvest{" "}
          <input name="expected_harvest_date" type="date" value={form.expected_harvest_date}
            onChange={handleChange} style={inputStyle} />
        </label>
        <input name="area_acres" type="number" step="0.01" min="0.01"
          placeholder="Area (acres)" value={form.area_acres}
          onChange={handleChange} required style={inputStyle} />
        <div>
          <button type="submit" style={{ padding: "8px 16px" }}>Add crop cycle</button>
        </div>
      </form>

      {message.text && (
        <p style={{ color: message.type === "error" ? "red" : "green" }}>{message.text}</p>
      )}

      {cycles.length === 0 ? (
        <p>No crop cycles on this farm yet.</p>
      ) : (
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={cell}>ID</th>
              <th style={cell}>Crop</th>
              <th style={cell}>Sowing</th>
              <th style={cell}>Expected harvest</th>
              <th style={cell}>Area (acres)</th>
              <th style={cell}>Status</th>
              <th style={cell}>Yield (quintals)</th>
              <th style={cell}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {cycles.map((c) => (
              <tr key={c.id}>
                <td style={cell}>#{c.id}</td>
                <td style={cell}>{cropName(c.crop_id)}</td>
                <td style={cell}>{c.sowing_date}</td>
                <td style={cell}>{c.expected_harvest_date || "-"}</td>
                <td style={cell}>{c.area_acres}</td>
                <td style={cell}><strong>{c.status}</strong></td>
                <td style={cell}>{c.yield_quintals || "-"}</td>
                <td style={cell}>
                  {c.status === "planned" && (
                    <button onClick={() => updateCycle(c.id, { status: "growing" }, "Cycle is now growing")}>
                      Start growing
                    </button>
                  )}
                  {c.status === "growing" && harvestId !== c.id && (
                    <button onClick={() => setHarvestId(c.id)}>Mark harvested</button>
                  )}
                  {c.status === "growing" && harvestId === c.id && (
                    <form onSubmit={(e) => submitHarvest(e, c.id)}>
                      <input type="date" value={harvest.actual_harvest_date}
                        onChange={(e) => setHarvest({ ...harvest, actual_harvest_date: e.target.value })}
                        required style={{ marginRight: 4, marginBottom: 4 }} />
                      <input type="number" step="0.01" min="0" placeholder="Yield (quintals)"
                        value={harvest.yield_quintals}
                        onChange={(e) => setHarvest({ ...harvest, yield_quintals: e.target.value })}
                        required style={{ width: 130, marginRight: 4, marginBottom: 4 }} />
                      <button type="submit">Save</button>{" "}
                      <button type="button" onClick={() => setHarvestId(null)}>Cancel</button>
                    </form>
                  )}
                  {c.status === "harvested" && "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}