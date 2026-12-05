"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Truck, MapPin, Building2 } from "lucide-react";

type Branch = { _id: string; code: string; name: string; city: string; serviceCities: string[] };
type Facility = { _id: string; code: string; name: string; city: string; branchId: string };
type Courier = { _id: string; code: string; name: string; branchId: string; routes: string[]; vehicles: string[]; capacity: number; available: boolean };
type View = "Branches & Routes" | "Pickup Facilities" | "Couriers";
const controlStyle = { height: 30, border: "1px solid #d9e1e6", background: "#fff", color: "#536777", borderRadius: 2, padding: "0 8px", font: "10px Arial" };

export default function RoutingSetup({ view }: { view: View }) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [branchId, setBranchId] = useState("");
  const [routes, setRoutes] = useState("");
  const [vehicles, setVehicles] = useState("");
  const [capacity, setCapacity] = useState("10");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/routing");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load routing setup.");
    setBranches(data.branches || []);
    setFacilities(data.facilities || []);
    setCouriers(data.couriers || []);
  }, []);

  useEffect(() => { void refresh().catch((error) => setMessage(error instanceof Error ? error.message : "Could not load routing setup.")); }, [refresh]);

  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const payload = view === "Branches & Routes"
        ? { type: "branch", code, name, city, serviceCities: routes.split(",").map((item) => item.trim()).filter(Boolean) }
        : view === "Pickup Facilities"
          ? { type: "facility", code, name, city, branchId }
          : { type: "courier", code, name, branchId, routes: routes.split(",").map((item) => item.trim()).filter(Boolean), vehicles: vehicles.split(",").map((item) => item.trim()).filter(Boolean), capacity: Number(capacity) };
      const response = await fetch("/api/routing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this record.");
      setCode(""); setName(""); setCity(""); setRoutes(""); setVehicles(""); setCapacity("10");
      await refresh();
      setMessage(view === "Branches & Routes" ? "Branch saved." : "Saved. Eligible pending email pickups will be assigned automatically when a matching facility and courier are available.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save this record."); }
    finally { setBusy(false); }
  }

  const branchName = (id: string) => branches.find((branch) => branch._id === id)?.name || "Branch unavailable";
  const icon = view === "Couriers" ? <Truck size={16}/> : view === "Pickup Facilities" ? <MapPin size={16}/> : <Building2 size={16}/>;

  return <section className="placeholder-page settings-page" style={{ maxWidth: 1100, margin: "0 auto", textAlign: "left" }}>
    <div className="page-title-row"><div><h1>{icon} {view}</h1><p>Enter your real branch, pickup facility, and courier routes once. Matching pending pickup requests are reconsidered automatically.</p></div><button className="outline-btn" onClick={() => void refresh().catch((error) => setMessage(error.message))}><RefreshCw size={14}/> Reload</button></div>
    <div className="form-notice"><span>i</span><div><b>Real routing data is required for automatic assignment</b><small>Courier records here determine who can be assigned and named in a customer confirmation. Add only actual facilities and couriers.</small></div></div>
    <form className="form-panel" style={{ padding: 16, marginBottom: 14 }} onSubmit={save}>
      <div className="filter-row" style={{ flexWrap: "wrap" }}>
        <label className="filter-field"><span>{view === "Branches & Routes" ? "Branch code" : view === "Couriers" ? "Courier code" : "Facility code"}</span><input style={controlStyle} required value={code} onChange={(event) => setCode(event.target.value)} placeholder={view === "Branches & Routes" ? "e.g. CO-1" : view === "Couriers" ? "e.g. C-001" : "e.g. CO-KDN"}/></label>
        <label className="filter-field"><span>{view === "Branches & Routes" ? "Branch name" : view === "Couriers" ? "Courier name" : "Facility name"}</span><input style={controlStyle} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Actual name used by operations"/></label>
        {view !== "Couriers" && <label className="filter-field"><span>{view === "Branches & Routes" ? "Main city" : "City or town"}</span><input style={controlStyle} required value={city} onChange={(event) => setCity(event.target.value)} placeholder="e.g. Colombo"/></label>}
        {view !== "Branches & Routes" && <label className="filter-field"><span>Branch</span><select required value={branchId} onChange={(event) => setBranchId(event.target.value)}><option value="">Select branch…</option>{branches.map((branch) => <option key={branch._id} value={branch._id}>{branch.code} — {branch.name}</option>)}</select></label>}
        {view !== "Pickup Facilities" && <label className="filter-field" style={{ flexBasis: "100%" }}><span>{view === "Branches & Routes" ? "Cities this branch serves" : "Courier route cities or facility names"}</span><input style={controlStyle} required value={routes} onChange={(event) => setRoutes(event.target.value)} placeholder="Comma-separated, e.g. Colombo, Kandana, Gampaha"/></label>}
        {view === "Couriers" && <><label className="filter-field"><span>Vehicles (optional)</span><input style={controlStyle} value={vehicles} onChange={(event) => setVehicles(event.target.value)} placeholder="Comma-separated vehicle types"/></label><label className="filter-field"><span>Daily pickup capacity</span><input style={controlStyle} required type="number" min="1" value={capacity} onChange={(event) => setCapacity(event.target.value)}/></label></>}
        <button className="primary-btn" disabled={busy}><Plus size={14}/>{busy ? "Saving…" : `Add ${view === "Branches & Routes" ? "branch" : view === "Couriers" ? "courier" : "facility"}`}</button>
      </div>
      {message && <p role="status" style={{ margin: "12px 0 0", color: "#536878" }}>{message}</p>}
    </form>
    {view === "Branches & Routes" && <section className="form-panel" style={{ padding: 16 }}><h2>Active branches</h2>{branches.length ? branches.map((branch) => <p key={branch._id}><b>{branch.code} — {branch.name}</b> · {branch.city} · Serves: {(branch.serviceCities || []).join(", ") || branch.city}</p>) : <p>No branches configured yet.</p>}</section>}
    {view === "Pickup Facilities" && <section className="form-panel" style={{ padding: 16 }}><h2>Active pickup facilities</h2>{facilities.length ? facilities.map((facility) => <p key={facility._id}><b>{facility.code} — {facility.name}</b> · {facility.city} · {branchName(facility.branchId)}</p>) : <p>No pickup facilities configured yet.</p>}</section>}
    {view === "Couriers" && <section className="form-panel" style={{ padding: 16 }}><h2>Active couriers</h2>{couriers.length ? couriers.map((courier) => <p key={courier._id}><b>{courier.code} — {courier.name}</b> · {branchName(courier.branchId)} · Routes: {(courier.routes || []).join(", ")} · Capacity: {courier.capacity} · {courier.available ? "Available" : "Unavailable"}</p>) : <p>No couriers configured yet.</p>}</section>}
  </section>;
}
