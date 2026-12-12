import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getSupabaseClient, isSupabaseConfigured } from "../lib/supabaseClient";
import { useSubscribers, useUpdateSubscriber, useDeleteSubscriber, useAddSubscriber } from "../api/queries/useSubscribers";
import { useChangeRequests, useApproveChangeRequest, useRejectChangeRequest } from "../api/queries/useChangeRequests";
import { useAuth } from "../context/AuthContext";
import type { Subscriber, ProfileChangeRequest } from "../context/types";

type AdminTab = "plans" | "gateways" | "security" | "users";

interface Plan {
  id: string; name: string; price: number; duration_days: number;
  allowed_rides_per_day: number; has_advanced_charts: boolean; has_backup: boolean;
}

interface Gateway {
  id: string; provider_name: string; account_details: string;
  instructions: string; is_active: boolean;
}

interface Config {
  secure_pin: string; latest_web_version: string; alert_email: string;
}

function getCsrfToken(): string {
  let token = sessionStorage.getItem("super_admin_csrf");
  if (!token) {
    const arr = new Uint8Array(32);
    crypto.getRandomValues(arr);
    token = Array.from(arr, (b) => b.toString(36).padStart(2, "0")).join("");
    sessionStorage.setItem("super_admin_csrf", token);
  }
  return token;
}

function verifyCsrf(): boolean {
  const token = sessionStorage.getItem("super_admin_csrf");
  return !!token;
}

const SuperAdmin: React.FC = () => {
  const navigate = useNavigate();
  const { currentUserRole } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("plans");
  const [csrfToken] = useState(getCsrfToken);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [gateways, setGateways] = useState<Gateway[]>([]);
  const [config, setConfig] = useState<Config>({ secure_pin: "", latest_web_version: "", alert_email: "" });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [isConfigured, setIsConfigured] = useState(false);
  const [savingPlanIndex, setSavingPlanIndex] = useState<number | null>(null);

  // P0: role check — redirect non-super-admin immediately
  useEffect(() => {
    if (currentUserRole !== "super-admin") {
      navigate("/", { replace: true });
    }
  }, [currentUserRole, navigate]);

  const sb = getSupabaseClient();

  // FIX: Debounced save — only fires after 800ms of no changes
  const planSaveTimers = React.useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  // P0: Cleanup timers on unmount to prevent memory leaks and stale state updates
  useEffect(() => {
    return () => {
      planSaveTimers.current.forEach((timer) => clearTimeout(timer));
      planSaveTimers.current.clear();
    };
  }, []);
  const debouncedSavePlan = useCallback(async (index: number, field: keyof Plan, value: string | number | boolean) => {
    const updated = plans.map((p) => ({ ...p }));
    (updated[index] as unknown as Record<keyof Plan, string | number | boolean>)[field] = value;
    setPlans(updated);

    const existing = planSaveTimers.current.get(index);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(async () => {
      setSavingPlanIndex(index);
      if (sb) {
        const { error } = await sb.from("subscription_plans").upsert({
          id: updated[index].id,
          [field]: value,
        }, { onConflict: "id" });
        if (error) { setMessageType("error"); setMessage("Error: " + error.message); }
        else { setMessageType("success"); setMessage("تم الحفظ"); }
      }
      setSavingPlanIndex(null);
      planSaveTimers.current.delete(index);
    }, 800);
    planSaveTimers.current.set(index, timer);
  }, [plans, sb]);

  const showMessage = useCallback((msg: string, type: "success" | "error" = "success") => {
    setMessageType(type);
    setMessage(msg);
    setTimeout(() => setMessage(""), 3000);
  }, []);
  const { data: subscribers = [] } = useSubscribers();
  const updateSubscriber = useUpdateSubscriber();
  const deleteSubscriber = useDeleteSubscriber();
  const addSubscriber = useAddSubscriber();
  const { data: changeRequests = [] } = useChangeRequests();
  const approveChangeRequest = useApproveChangeRequest();
  const rejectChangeRequest = useRejectChangeRequest();
  const [usersTab, setUsersTab] = useState<"subscribers" | "requests">("subscribers");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured() || !sb) {
      setIsConfigured(false);
      return;
    }
    setIsConfigured(true);

    const loadAll = async () => {
      const { data: planData } = await sb.from("subscription_plans").select("*");
      if (planData) setPlans(planData);

      const { data: gwData } = await sb.from("payment_gateways").select("*");
      if (gwData) setGateways(gwData);

      const { data: cfgData } = await sb.from("admin_config").select("key, value");
      if (cfgData) {
        const cfg: Config = { secure_pin: "", latest_web_version: "", alert_email: "" };
        for (const row of cfgData) {
          if (row.key === "secure_pin") cfg.secure_pin = row.value;
          if (row.key === "latest_web_version") cfg.latest_web_version = row.value;
          if (row.key === "alert_email") cfg.alert_email = row.value;
        }
        setConfig(cfg);
      }
    };
    loadAll();
  }, [sb]);

  // FIX: Uses debouncedSavePlan to avoid excess Supabase calls
  const savePlan = (index: number, field: keyof Plan, value: string | number | boolean) => {
    debouncedSavePlan(index, field, value);
  };

  const savePlanAll = async (plan: Plan) => {
    if (!sb) return;
    if (!verifyCsrf()) { showMessage("Session expired, please refresh", "error"); return; }
    const { error } = await sb.from("subscription_plans").upsert(plan, { onConflict: "id" });
    if (error) showMessage("Error: " + error.message);
    else showMessage("Plan saved");
  };

  const toggleGateway = async (index: number) => {
    const updated = [...gateways];
    updated[index] = { ...updated[index], is_active: !updated[index].is_active };
    setGateways(updated);
    if (!sb) return;
    const { error } = await sb.from("payment_gateways").upsert({
      id: updated[index].id,
      is_active: updated[index].is_active,
    }, { onConflict: "id" });
    if (error) showMessage("Error: " + error.message);
    else showMessage("Gateway toggled");
  };

  const withCsrf = <T,>(fn: () => T): T | void => {
    if (!verifyCsrf()) { showMessage("Session expired, please refresh", "error"); return; }
    return fn();
  };

  const saveGateway = async (index: number) => {
    if (!sb) return;
    if (!verifyCsrf()) { showMessage("Session expired, please refresh", "error"); return; }
    const gw = gateways[index];
    const { error } = await sb.from("payment_gateways").upsert({
      id: gw.id,
      provider_name: gw.provider_name,
      account_details: gw.account_details,
      instructions: gw.instructions,
      is_active: gw.is_active,
    }, { onConflict: "id" });
    if (error) showMessage("Error: " + error.message);
    else showMessage("Gateway saved");
  };

  const saveConfig = async (key: string, value: string) => {
    if (!sb) return;
    if (!verifyCsrf()) { showMessage("Session expired, please refresh", "error"); return; }
    const { error } = await sb.from("admin_config").upsert({ key, value }, { onConflict: "key" });
    if (error) showMessage("Error: " + error.message);
    else showMessage("Config updated for " + key);
  };

  return (
    <div className="min-h-screen bg-[#f9f9ff] flex" dir="rtl">
      <aside className="w-72 h-screen bg-white shadow-2xl flex flex-col overflow-y-auto fixed right-0 top-0 z-50">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#004ac6] rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-white" style={{ fontVariationSettings: "'FILL' 1" }}>electric_rickshaw</span>
            </div>
            <h1 className="text-[20px] font-bold text-[#004ac6]">Super Admin</h1>
          </div>
          <button onClick={() => navigate("/")} className="w-full flex items-center gap-2 p-3 mb-6 rounded-xl bg-[#d8e3fb] text-[#004ac6] text-sm font-bold transition-all cursor-pointer">
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
            Back to App
          </button>
          <nav className="space-y-2">
            {([["plans", "Subscription Plans", "workspace_premium"],
               ["gateways", "Payment Gateways", "payments"],
               ["users", "Users", "group"],
               ["security", "Security & OTA", "security"]] as [AdminTab, string, string][]).map(([key, label, icon]) => (
              <button key={key} onClick={() => setActiveTab(key)}
                className={"w-full flex items-center gap-4 p-4 rounded-xl text-right transition-all cursor-pointer " +
                  (activeTab === key ? "text-[#004ac6] font-bold border-r-4 border-[#004ac6] bg-[#d8e3fb]"
                    : "text-[#434655] hover:bg-[#d8e3fb] hover:text-[#004ac6]")}>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: activeTab === key ? "'FILL' 1" : "'FILL' 0" }}>{icon}</span>
                <span className="text-sm">{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex-1 mr-72 min-w-0 p-8">
        <header className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-[#111c2d]">
            {activeTab === "plans" ? "Subscription Plans" : activeTab === "gateways" ? "Payment Gateways" : activeTab === "users" ? "Users Management" : "Security & OTA Settings"}
          </h2>
          {message && (
            <div className={"px-4 py-2 rounded-xl text-sm font-bold border " + (messageType === "error" ? "bg-red-100 border-red-300 text-red-700" : "bg-green-100 border-green-300 text-green-700")}>
              {message}
            </div>
          )}
        </header>

        {!isConfigured && (
          <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl text-center">
            <p className="text-amber-700 font-bold">Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</p>
          </div>
        )}

        {activeTab === "plans" && (
          <div className="space-y-6">
            {plans.map((plan, i) => (
              <div key={plan.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-[#111c2d] mb-4">{plan.name} ({plan.id})</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Price ($)</label>
                    <input type="number" step="0.01" value={plan.price}
                      onChange={(e) => savePlan(i, "price", parseFloat(e.target.value) || 0)}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Duration (days)</label>
                    <input type="number" value={plan.duration_days}
                      onChange={(e) => savePlan(i, "duration_days", parseInt(e.target.value) || 0)}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Rides/day</label>
                    <input type="number" value={plan.allowed_rides_per_day}
                      onChange={(e) => savePlan(i, "allowed_rides_per_day", parseInt(e.target.value) || 0)}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-500">Advanced Charts</label>
                    <button type="button" onClick={() => savePlan(i, "has_advanced_charts", !plan.has_advanced_charts)}
                      className={"w-12 h-6 rounded-full transition-colors cursor-pointer " + (plan.has_advanced_charts ? "bg-[#004ac6]" : "bg-gray-300")}>
                      <div className={"w-5 h-5 bg-white rounded-full shadow-sm transition-transform " + (plan.has_advanced_charts ? "translate-x-6" : "translate-x-0.5")} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-500">Backup</label>
                    <button type="button" onClick={() => savePlan(i, "has_backup", !plan.has_backup)}
                      className={"w-12 h-6 rounded-full transition-colors cursor-pointer " + (plan.has_backup ? "bg-[#004ac6]" : "bg-gray-300")}>
                      <div className={"w-5 h-5 bg-white rounded-full shadow-sm transition-transform " + (plan.has_backup ? "translate-x-6" : "translate-x-0.5")} />
                    </button>
                  </div>
                </div>
                <button type="button" onClick={() => savePlanAll(plan)}
                  className="mt-4 px-6 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                  Save All Changes
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === "gateways" && (
          <div className="space-y-6">
            {gateways.map((gw, i) => (
              <div key={gw.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-[#111c2d]">{gw.provider_name}</h3>
                  <button type="button" onClick={() => toggleGateway(i)}
                    className={"flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer " +
                      (gw.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500")}>
                    <div className={"w-3 h-3 rounded-full " + (gw.is_active ? "bg-green-500" : "bg-gray-400")} />
                    {gw.is_active ? "Active" : "Inactive"}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Account Details</label>
                    <input type="text" value={gw.account_details}
                      onChange={(e) => { const u = [...gateways]; u[i] = { ...u[i], account_details: e.target.value }; setGateways(u); }}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Instructions</label>
                    <input type="text" value={gw.instructions}
                      onChange={(e) => { const u = [...gateways]; u[i] = { ...u[i], instructions: e.target.value }; setGateways(u); }}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                  </div>
                </div>
                <button type="button" onClick={() => saveGateway(i)}
                  className="mt-4 px-6 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                  Save Gateway
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === "users" && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <button type="button" onClick={() => setUsersTab("subscribers")}
                className={"px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer " + (usersTab === "subscribers" ? "bg-[#004ac6] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200")}>
                Subscribers ({subscribers.length})
              </button>
              <button type="button" onClick={() => setUsersTab("requests")}
                className={"px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer " + (usersTab === "requests" ? "bg-[#004ac6] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200")}>
                Change Requests ({changeRequests.filter((r) => r.status === "pending").length})
              </button>
            </div>

            {usersTab === "subscribers" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div />
                  <button type="button" onClick={() => setShowAddModal(true)}
                    className="px-5 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                    + Add Captain
                  </button>
                </div>

                {/* Add Captain Modal */}
                {showAddModal && (
                  <>
                    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" onClick={() => setShowAddModal(false)}>
                      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-[#111c2d] mb-4">Add New Captain</h3>
                        <div className="space-y-3">
                          <input type="text" placeholder="Full Name" value={newName} onChange={(e) => setNewName(e.target.value)}
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:border-[#004ac6]" />
                          <input type="tel" placeholder="Phone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)}
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:border-[#004ac6]" />
                          <input type="email" placeholder="Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)}
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:border-[#004ac6]" />
                        </div>
                        <div className="flex items-center gap-2 mt-4">
                          <button type="button" onClick={() => {
                            if (!newName.trim() || !newPhone.trim()) return;
                            addSubscriber.mutate({ phone: newPhone.trim(), email: newEmail.trim() || newPhone.trim() + "@deliveryhero.app", fullName: newName.trim(), isActivated: false, role: "driver", vehicleType: "", totalEarnings: 0 });
                            setShowAddModal(false); setNewName(""); setNewPhone(""); setNewEmail("");
                          }}
                            className="px-5 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                            Add
                          </button>
                          <button type="button" onClick={() => setShowAddModal(false)}
                            className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-200 transition-all cursor-pointer">
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-right p-3 font-bold text-gray-500">Name</th>
                        <th className="text-right p-3 font-bold text-gray-500">Phone</th>
                        <th className="text-right p-3 font-bold text-gray-500">Email</th>
                        <th className="text-right p-3 font-bold text-gray-500">Role</th>
                        <th className="text-center p-3 font-bold text-gray-500">Status</th>
                        <th className="text-right p-3 font-bold text-gray-500">Subscription</th>
                        <th className="text-center p-3 font-bold text-gray-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers.length === 0 && (
                        <tr><td colSpan={7} className="p-8 text-center text-gray-400 font-bold">No subscribers found</td></tr>
                      )}
                      {subscribers.map((sub) => (
                        <tr key={sub.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                          <td className="p-3 font-bold text-[#111c2d]">{sub.fullName || "—"}</td>
                          <td className="p-3 text-gray-600 font-medium">{sub.phone}</td>
                          <td className="p-3 text-gray-600">{sub.email}</td>
                          <td className="p-3">
                            <select value={sub.role || "driver"}
                              onChange={(e) => updateSubscriber.mutate({ id: sub.id, changes: { role: e.target.value as Subscriber["role"] } })}
                              className="p-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold outline-none focus:border-[#004ac6]">
                              <option value="driver">Driver</option>
                              <option value="admin">Admin</option>
                              <option value="super-admin">Super Admin</option>
                            </select>
                          </td>
                          <td className="p-3 text-center">
                            <button type="button" onClick={() => updateSubscriber.mutate({ id: sub.id, changes: { isActivated: !sub.isActivated } })}
                              className={"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer " +
                                (sub.isActivated ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                              <div className={"w-2 h-2 rounded-full " + (sub.isActivated ? "bg-green-500" : "bg-red-500")} />
                              {sub.isActivated ? "Active" : "Inactive"}
                            </button>
                          </td>
                          <td className="p-3 text-[11px] text-gray-500 font-medium">
                            {sub.subscriptionStart ? `${sub.subscriptionStart} → ${sub.subscriptionEnd || "∞"}` : "—"}
                          </td>
                          <td className="p-3 text-center">
                            <button type="button" onClick={() => { if (confirm("Delete this subscriber?")) deleteSubscriber.mutate(sub.id); }}
                              className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold hover:bg-red-100 transition-all cursor-pointer">
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              </div>
            )}

            {usersTab === "requests" && (
              <div className="space-y-4">
                {changeRequests.filter((r) => r.status === "pending").length === 0 && (
                  <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-gray-100">
                    <p className="text-gray-400 font-bold">No pending change requests</p>
                  </div>
                )}
                {changeRequests.filter((r) => r.status === "pending").map((req) => (
                  <div key={req.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-[#111c2d]">Request from {req.oldData.fullName}</h3>
                      <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-lg text-[10px] font-bold">Pending</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 mb-1">Old Data</p>
                        <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1">
                          <p><span className="font-bold">Name:</span> {req.oldData.fullName}</p>
                          <p><span className="font-bold">Phone:</span> {req.oldData.phone}</p>
                          <p><span className="font-bold">Email:</span> {req.oldData.email}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 mb-1">New Data</p>
                        <div className="bg-blue-50 p-3 rounded-xl text-xs space-y-1">
                          <p><span className="font-bold">Name:</span> {req.newData.fullName}</p>
                          <p><span className="font-bold">Phone:</span> {req.newData.phone}</p>
                          <p><span className="font-bold">Email:</span> {req.newData.email}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => approveChangeRequest.mutate(req)}
                        className="px-5 py-2 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700 transition-all cursor-pointer">
                        Approve
                      </button>
                      <button type="button" onClick={() => rejectChangeRequest.mutate(req)}
                        className="px-5 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-bold hover:bg-red-100 transition-all cursor-pointer">
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "security" && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-[#111c2d] mb-4">🔐 Security PIN</h3>
              <p className="text-xs text-gray-500 mb-3">Used for sensitive operations in the admin panel</p>
              <input type="password" value={config.secure_pin} maxLength={10}
                onChange={(e) => setConfig({ ...config, secure_pin: e.target.value })}
                className="w-full max-w-xs p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-center tracking-widest focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
              <button type="button" onClick={() => saveConfig("secure_pin", config.secure_pin)}
                className="mr-3 px-6 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                Update PIN
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-[#111c2d] mb-4">📲 OTA Update</h3>
              <p className="text-xs text-gray-500 mb-3">Set the latest web version for over-the-air updates</p>
              <div className="flex items-center gap-3">
                <input type="text" value={config.latest_web_version} placeholder="1.0.0"
                  onChange={(e) => setConfig({ ...config, latest_web_version: e.target.value })}
                  className="w-full max-w-xs p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-center focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                <button type="button" onClick={() => saveConfig("latest_web_version", config.latest_web_version)}
                  className="px-6 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                  Push Update
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-[#111c2d] mb-4">📧 Alert Email</h3>
              <p className="text-xs text-gray-500 mb-3">Email for receiving system alerts and reports</p>
              <div className="flex items-center gap-3">
                <input type="email" value={config.alert_email}
                  onChange={(e) => setConfig({ ...config, alert_email: e.target.value })}
                  className="w-full max-w-xs p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-center focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/20 outline-none" />
                <button type="button" onClick={() => saveConfig("alert_email", config.alert_email)}
                  className="px-6 py-2.5 bg-[#004ac6] text-white rounded-xl text-sm font-bold hover:bg-[#0039a8] transition-all cursor-pointer">
                  Update Email
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SuperAdmin;