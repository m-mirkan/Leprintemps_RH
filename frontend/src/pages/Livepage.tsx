import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { shopService } from '../services/planningService';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const hdr = (token: string) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` });

// ─── Types ──────────────────────────────────────────────────
interface RoleInfo     { _id: string; name: string; label: string; }
interface EmployeeInfo { _id: string; fullName: string; matricule: string; roleId: RoleInfo; }
interface Entry {
  employeeId: EmployeeInfo;
  startTime: string; endTime: string; totalHours: number;
  state: 'SCHEDULED'|'PRESENT'|'LATE'|'ABSENT'|'EXCUSED'|'SICK'|'HOLIDAY'|'OFF';
  arrivedAt?: string; lateMinutes: number;
}
interface LivePlanning {
  _id: string; shift: 'DAY'|'NIGHT'; status: string; date: string;
  shiftStart: string; shiftEnd: string; entries: Entry[];
}
interface AttendanceRecord {
  _id: string;
  // employeeId can come back as a string OR a populated object
  employeeId: string | { _id: string };
  status: string;
  actualStart?: string; actualEnd?: string;
  lateMinutes: number; totalWorkedMinutes: number; totalPauseMinutes: number;
}
interface PauseRecord {
  _id: string;
  // employeeId can come back as a string OR a populated object after populate
  employeeId: string | { _id: string };
  status: 'WAITING'|'ON_PAUSE'|'DONE';
  startedAt?: string; durationMinutes?: number;
}
interface ShopOption { _id: string; name: string; city: string; }
interface DeptOption  { _id: string; name: string; }

// ─── Helpers ─────────────────────────────────────────────────
const STATE_COLOR: Record<string,string> = {
  SCHEDULED:'rgba(180,155,100,0.55)', PRESENT:'rgba(80,190,130,0.85)',
  LATE:'rgba(210,140,60,0.85)',       ABSENT:'rgba(200,70,70,0.85)',
  OFF:'rgba(120,120,140,0.6)',        SICK:'rgba(210,110,70,0.7)',
  HOLIDAY:'rgba(90,140,210,0.7)',     EXCUSED:'rgba(140,100,200,0.7)',
};
const STATE_BG: Record<string,string> = {
  SCHEDULED:'rgba(180,155,100,0.06)', PRESENT:'rgba(80,190,130,0.08)',
  LATE:'rgba(210,140,60,0.08)',       ABSENT:'rgba(200,70,70,0.08)',
  OFF:'rgba(120,120,140,0.06)',       SICK:'rgba(210,110,70,0.06)',
  HOLIDAY:'rgba(90,140,210,0.06)',    EXCUSED:'rgba(140,100,200,0.06)',
};

// Extract string ID whether value is string or populated object
const toId = (val: string | { _id: string } | undefined): string => {
  if (!val) return '';
  if (typeof val === 'object') return val._id;
  return val;
};

function parseShiftTime(base: Date, hhmm: string, overnight = false): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  if (overnight) d.setDate(d.getDate() + 1);
  return d;
}

function detectActivePlanning(plannings: LivePlanning[], now: Date): LivePlanning | null {
  for (const plan of plannings) {
    const base  = new Date(plan.date);
    const start = parseShiftTime(base, plan.shiftStart);
    const rawEnd = parseShiftTime(base, plan.shiftEnd);
    const end   = rawEnd <= start ? parseShiftTime(base, plan.shiftEnd, true) : rawEnd;
    if (now >= start && now < end) return plan;
  }
  if (plannings.length > 0) return plannings[0];
  return null;
}

export default function LivePage() {
  const { token, user } = useAuth();

  const [shops,         setShops]         = useState<ShopOption[]>([]);
  const [depts,         setDepts]         = useState<DeptOption[]>([]);
  const [selShop,       setSelShop]       = useState<ShopOption|null>(null);
  const [selDept,       setSelDept]       = useState<DeptOption|null>(null);
  const [plannings,     setPlannings]     = useState<LivePlanning[]>([]);
  // key = "planningId:employeeId" → AttendanceRecord
  const [attendance,    setAttendance]    = useState<Record<string,AttendanceRecord>>({});
  // key = "planningId:employeeId" → PauseRecord (only ON_PAUSE ones)
  const [pauses,        setPauses]        = useState<Record<string,PauseRecord>>({});
  const [loading,       setLoading]       = useState(false);
  const [actionLoading, setActionLoading] = useState<string|null>(null);
  const [toast,         setToast]         = useState<{type:'ok'|'err';text:string}|null>(null);
  const [now,           setNow]           = useState(new Date());

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const showToast = (type: 'ok'|'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Load shops
  useEffect(() => {
    if (!token) return;
    shopService.getShops(token)
      .then(d => { setShops(d.shops||[]); if (d.shops?.length>0) setSelShop(d.shops[0]); })
      .catch(() => {});
  }, [token]);

  // Load depts
  useEffect(() => {
    if (!selShop || !token) return;
    shopService.getDepartmentsByShop(token, selShop._id)
      .then(d => { setDepts(d.departments||[]); setSelDept(d.departments?.[0]||null); })
      .catch(() => {});
  }, [selShop, token]);

  // ── Load live plannings + attendance + pauses ──────────────
  const loadLive = useCallback(async () => {
    if (!selShop || !selDept || !token) return;
    setLoading(true);
    try {
      const res  = await fetch(`${API}/planning/live/${selShop._id}/${selDept._id}`, {
        headers: hdr(token), credentials: 'include',
      });
      const data = await res.json();
      const plans: LivePlanning[] = data.plannings || [];
      setPlannings(plans);

      const attMap:   Record<string,AttendanceRecord> = {};
      const pauseMap: Record<string,PauseRecord>      = {};

      await Promise.all(plans.map(async plan => {
        const [ar, pr] = await Promise.all([
          fetch(`${API}/attendance/planning/${plan._id}`, { headers: hdr(token), credentials: 'include' }),
          fetch(`${API}/pause/planning/${plan._id}`,     { headers: hdr(token), credentials: 'include' }),
        ]);
        const ad = await ar.json();
        const pd = await pr.json();

        // ── FIX: use toId() to always get a plain string regardless of populate ──
        (ad.records || []).forEach((r: AttendanceRecord) => {
          const empId = toId(r.employeeId);
          attMap[`${plan._id}:${empId}`] = { ...r, employeeId: empId };
        });

        (pd.pauses || []).forEach((p: PauseRecord) => {
          const empId = toId(p.employeeId);
          // Only keep the active pause for each employee
          if (p.status === 'ON_PAUSE') {
            pauseMap[`${plan._id}:${empId}`] = { ...p, employeeId: empId };
          }
        });
      }));

      setAttendance(attMap);
      setPauses(pauseMap);
    } catch (e) {
      console.error('loadLive error:', e);
    } finally {
      setLoading(false);
    }
  }, [selShop, selDept, token]);

  useEffect(() => { loadLive(); }, [loadLive]);

  // Auto-refresh every 30s
  useEffect(() => {
    const t = setInterval(loadLive, 30000);
    return () => clearInterval(t);
  }, [loadLive]);

  const canEdit = user?.permissions?.planning?.edit;

  // Auto-detect active planning based on real time
  const activePlanning = useMemo(() => detectActivePlanning(plannings, now), [plannings, now]);

  // Group entries by role — handles both populated and unpopulated roleId
  const entriesByRole = useMemo(() => {
    if (!activePlanning) return [];
    const map: Record<string,{ role: RoleInfo; entries: Entry[] }> = {};
    activePlanning.entries.forEach(entry => {
      const emp  = entry.employeeId;
      const role = emp?.roleId;
      const rid  = typeof role === 'object' && role?._id ? role._id : String(role || 'unknown');
      const lbl  = typeof role === 'object' ? (role?.label || role?.name || 'Unknown') : 'Unknown';
      if (!map[rid]) map[rid] = {
        role: typeof role === 'object' && role?._id
          ? role
          : { _id: rid, name: lbl, label: lbl },
        entries: [],
      };
      map[rid].entries.push(entry);
    });
    return Object.values(map);
  }, [activePlanning]);

  // Stats
  const stats = useMemo(() => {
    if (!activePlanning) return { present:0, absent:0, scheduled:0, onPause:0, total:0 };
    const e = activePlanning.entries;
    return {
      present:   e.filter(x => ['PRESENT','LATE'].includes(x.state)).length,
      absent:    e.filter(x => x.state === 'ABSENT').length,
      scheduled: e.filter(x => x.state === 'SCHEDULED').length,
      onPause:   Object.keys(pauses).filter(k => k.startsWith(activePlanning._id)).length,
      total:     e.length,
    };
  }, [activePlanning, pauses]);

  // ── Mark arrival ───────────────────────────────────────────
  const markArrival = async (planningId: string, employeeId: string) => {
    if (!token) return;
    setActionLoading(employeeId);
    try {
      const res  = await fetch(`${API}/attendance/arrive`, {
        method: 'POST', headers: hdr(token), credentials: 'include',
        body: JSON.stringify({ employeeId, planningId }),
      });
      const data = await res.json();
      if (!res.ok) { showToast('err', data.error); await loadLive(); return; }
      showToast('ok', data.status === 'LATE'
        ? `LATE — ${data.lateMinutes} min late`
        : 'Marked PRESENT ✓');
      await loadLive();
    } catch (e: any) { showToast('err', e.message); }
    finally { setActionLoading(null); }
  };

  // ── Toggle pause (start or end with one button) ────────────
  // The fix: use the pauseMap with the correct string key
  const togglePause = async (planningId: string, employeeId: string) => {
    if (!token || !selShop || !selDept) return;
    const key = `${planningId}:${employeeId}`;
    const activePause = pauses[key];

    setActionLoading(employeeId + '_pause');
    try {
      if (activePause) {
        // ── End pause ──
        const res  = await fetch(`${API}/pause/${activePause._id}/end`, {
          method: 'PATCH', headers: hdr(token), credentials: 'include',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast('ok', `Back from pause — ${data.pause.durationMinutes ?? 0} min`);
      } else {
        // ── Start pause ──
        const res  = await fetch(`${API}/pause/start`, {
          method: 'POST', headers: hdr(token), credentials: 'include',
          body: JSON.stringify({
            employeeId, planningId,
            shopId: selShop._id,
            departmentId: selDept._id,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast('ok', 'Pause started ⏸');
      }
      await loadLive();
    } catch (e: any) { showToast('err', e.message); }
    finally { setActionLoading(null); }
  };

  // ── Mark departure ─────────────────────────────────────────
  // Records actualEnd, calculates totalWorkedMinutes, marks state OFF
  const markDeparture = async (attendanceId: string, employeeId: string) => {
    if (!token) return;
    setActionLoading(employeeId + '_depart');
    try {
      const res  = await fetch(`${API}/attendance/${attendanceId}/depart`, {
        method: 'PATCH', headers: hdr(token), credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const worked = data.attendance?.totalWorkedMinutes ?? 0;
      const h = Math.floor(worked / 60);
      const m = worked % 60;
      showToast('ok', `Departed — ${h}h ${m}min worked`);
      await loadLive();
    } catch (e: any) { showToast('err', e.message); }
    finally { setActionLoading(null); }
  };

  const shiftLabel = activePlanning
    ? `${activePlanning.shift} SHIFT · ${activePlanning.shiftStart} – ${activePlanning.shiftEnd}`
    : '';
  const timeStr = now.toLocaleTimeString('fr-DZ', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
  const dateStr = now.toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

        .lv-root {
          flex:1; display:flex; flex-direction:column; min-height:100vh;
          background:radial-gradient(ellipse at 15% 60%,#0d2b1e 0%,#081510 60%,#040a07 100%);
          font-family:'DM Sans',sans-serif; position:relative;
        }
        .lv-root::before {
          content:''; position:fixed; inset:0; z-index:0; pointer-events:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          opacity:0.5;
        }
        .lv-root > * { position:relative; z-index:1; }

        .lv-topbar {
          display:flex; align-items:center; justify-content:space-between;
          padding:1.25rem 2rem; border-bottom:1px solid rgba(180,155,100,0.08);
          background:rgba(4,10,7,0.7); backdrop-filter:blur(16px);
          position:sticky; top:0; z-index:20; flex-wrap:wrap; gap:0.75rem;
        }
        .lv-title-block { display:flex; flex-direction:column; gap:0.15rem; }
        .lv-title { font-family:'Cormorant Garamond',serif; font-size:1.3rem; font-weight:400; color:#ede0c8; letter-spacing:0.05em; }
        .lv-date  { font-size:0.62rem; color:rgba(180,155,100,0.45); letter-spacing:0.12em; text-transform:uppercase; }
        .lv-topbar-right { display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap; }

        .lv-shift-badge {
          display:flex; align-items:center; gap:0.45rem;
          padding:0.35rem 0.8rem; border:1px solid rgba(180,155,100,0.2); border-radius:1px;
          background:rgba(27,67,50,0.3); font-size:0.68rem; letter-spacing:0.1em; text-transform:uppercase;
          color:rgba(200,180,130,0.75);
        }
        .lv-shift-dot {
          width:6px; height:6px; border-radius:50%; background:rgba(80,200,130,0.85);
          animation:lvpulse 2s ease-in-out infinite;
        }
        @keyframes lvpulse { 0%,100%{box-shadow:0 0 0 0 rgba(80,200,130,0.3)}70%{box-shadow:0 0 0 4px rgba(80,200,130,0)} }

        .lv-clock {
          font-family:'Cormorant Garamond',serif; font-size:1.6rem; font-weight:300;
          color:rgba(180,155,100,0.8); letter-spacing:0.08em;
          background:rgba(180,155,100,0.04); border:1px solid rgba(180,155,100,0.12);
          padding:0.3rem 0.9rem; border-radius:1px;
        }

        .lv-body { display:flex; flex:1; min-height:0; }

        .lv-left {
          width:220px; flex-shrink:0;
          border-right:1px solid rgba(180,155,100,0.07);
          padding:1.5rem 1rem; display:flex; flex-direction:column; gap:1.5rem;
          background:rgba(4,10,7,0.3);
        }
        .lv-sec-lbl { font-size:0.57rem; letter-spacing:0.2em; text-transform:uppercase; color:rgba(180,155,100,0.3); margin-bottom:0.5rem; }

        .lv-select {
          width:100%; background:rgba(255,255,255,0.03); border:1px solid rgba(180,155,100,0.12); border-radius:1px;
          padding:0.5rem 0.7rem; color:#e8dcc8; font-family:'DM Sans',sans-serif; font-size:0.76rem;
          outline:none; cursor:pointer; transition:border-color 0.2s; margin-bottom:0.25rem;
        }
        .lv-select:focus { border-color:rgba(180,155,100,0.35); }
        .lv-select option { background:#0d1f15; }

        .lv-stats-panel {
          display:flex; flex-direction:column; gap:0.5rem;
          padding:0.85rem 0.75rem; border:1px solid rgba(180,155,100,0.08); border-radius:1px;
          background:rgba(4,10,7,0.4);
        }
        .lv-stat-row { display:flex; align-items:baseline; justify-content:space-between; }
        .lv-stat-num { font-family:'Cormorant Garamond',serif; font-size:1.1rem; line-height:1; }
        .lv-stat-lbl { font-size:0.6rem; color:rgba(180,155,100,0.35); }

        .lv-refresh {
          display:flex; align-items:center; justify-content:center; gap:0.4rem;
          padding:0.4rem 0.75rem; border:1px solid rgba(180,155,100,0.15); border-radius:1px;
          background:transparent; color:rgba(180,155,100,0.6);
          font-family:'DM Sans',sans-serif; font-size:0.68rem; letter-spacing:0.08em;
          cursor:pointer; transition:all 0.2s; width:100%;
        }
        .lv-refresh:hover { border-color:rgba(180,155,100,0.35); color:rgba(180,155,100,0.9); }

        .lv-main { flex:1; overflow-y:auto; padding:1.5rem 1.75rem; }
        .lv-main::-webkit-scrollbar { width:3px; }
        .lv-main::-webkit-scrollbar-thumb { background:rgba(180,155,100,0.12); border-radius:2px; }

        .lv-panel-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.25rem; flex-wrap:wrap; gap:0.75rem; }
        .lv-panel-title { font-family:'Cormorant Garamond',serif; font-size:1.05rem; font-weight:400; color:#ede0c8; letter-spacing:0.04em; }
        .lv-panel-sub   { font-size:0.62rem; color:rgba(180,155,100,0.38); letter-spacing:0.12em; margin-top:0.15rem; }

        .lv-status-badge {
          display:inline-block; padding:0.18rem 0.5rem; border-radius:1px;
          font-size:0.58rem; letter-spacing:0.1em; text-transform:uppercase; border:1px solid; margin-left:0.6rem;
        }
        .lv-badge-live      { color:rgba(90,200,150,0.9);  border-color:rgba(90,200,150,0.28); background:rgba(90,200,150,0.07); }
        .lv-badge-published { color:rgba(90,170,130,0.8);  border-color:rgba(90,170,130,0.2);  background:rgba(90,170,130,0.06); }
        .lv-badge-draft     { color:rgba(180,155,100,0.65);border-color:rgba(180,155,100,0.18);background:rgba(180,155,100,0.05); }

        .lv-role-grp { margin-bottom:1.75rem; }
        .lv-role-hdr { display:flex; align-items:center; gap:0.6rem; margin-bottom:0.6rem; }
        .lv-role-lbl { font-size:0.62rem; letter-spacing:0.18em; text-transform:uppercase; color:rgba(180,155,100,0.55); }
        .lv-role-cnt { font-size:0.65rem; color:rgba(180,155,100,0.3); background:rgba(180,155,100,0.07); border:1px solid rgba(180,155,100,0.1); border-radius:20px; padding:0.1rem 0.5rem; }
        .lv-role-line { flex:1; height:1px; background:linear-gradient(90deg,rgba(180,155,100,0.1),transparent); }

        .lv-emp-card {
          display:flex; align-items:center; gap:0.85rem;
          padding:0.85rem 1rem; margin-bottom:0.5rem;
          border:1px solid rgba(180,155,100,0.08); border-radius:1px;
          background:rgba(255,255,255,0.02); transition:all 0.2s; flex-wrap:wrap;
        }
        .lv-emp-card:hover { border-color:rgba(180,155,100,0.16); background:rgba(255,255,255,0.03); }
        .lv-emp-card.on-pause { border-color:rgba(90,140,210,0.2); background:rgba(90,140,210,0.04); }
        .lv-emp-card.departed { opacity:0.55; }

        .lv-emp-info { display:flex; align-items:center; gap:0.65rem; flex:1; min-width:0; }
        .lv-avatar {
          width:36px; height:36px; border-radius:50%; flex-shrink:0;
          background:linear-gradient(135deg,#1b4332,#2d6a4f); border:1px solid rgba(180,155,100,0.18);
          display:flex; align-items:center; justify-content:center;
          font-size:0.68rem; font-weight:500; color:rgba(237,224,200,0.85); letter-spacing:0.04em;
        }
        .lv-emp-name { font-size:0.85rem; font-weight:500; color:#ede0c8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .lv-emp-sub  { font-size:0.62rem; color:rgba(180,155,100,0.4); margin-top:0.15rem; display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap; }
        .lv-late-tag  { background:rgba(210,140,60,0.12);  color:rgba(210,140,60,0.85);  border:1px solid rgba(210,140,60,0.2);  border-radius:20px; padding:0.05rem 0.4rem; font-size:0.6rem; }
        .lv-pause-tag { background:rgba(90,140,210,0.1);   color:rgba(90,140,210,0.85);  border:1px solid rgba(90,140,210,0.2);  border-radius:20px; padding:0.05rem 0.4rem; font-size:0.6rem; }
        .lv-worked-tag{ background:rgba(120,120,140,0.1);  color:rgba(180,180,200,0.7);  border:1px solid rgba(120,120,140,0.2); border-radius:20px; padding:0.05rem 0.4rem; font-size:0.6rem; }

        .lv-state-badge {
          padding:0.22rem 0.55rem; border-radius:1px; border:1px solid;
          font-size:0.62rem; letter-spacing:0.1em; text-transform:uppercase; flex-shrink:0;
        }

        .lv-actions { display:flex; gap:0.4rem; flex-shrink:0; flex-wrap:wrap; }
        .lv-btn {
          padding:0.38rem 0.8rem; border-radius:1px; border:1px solid; cursor:pointer;
          font-family:'DM Sans',sans-serif; font-size:0.68rem; font-weight:500; letter-spacing:0.1em; text-transform:uppercase;
          transition:all 0.18s; display:flex; align-items:center; gap:0.3rem; background:transparent;
          white-space:nowrap;
        }
        .lv-btn:disabled { opacity:0.4; cursor:not-allowed; }

        .lv-btn-arrive   { color:rgba(80,200,130,0.8);   border-color:rgba(80,200,130,0.25);  }
        .lv-btn-arrive:hover:not(:disabled)   { background:rgba(80,200,130,0.08);  border-color:rgba(80,200,130,0.5);  }

        .lv-btn-pause    { color:rgba(90,140,210,0.8);   border-color:rgba(90,140,210,0.25);  }
        .lv-btn-pause:hover:not(:disabled)    { background:rgba(90,140,210,0.08);  border-color:rgba(90,140,210,0.5);  }

        .lv-btn-endpause { color:rgba(180,155,100,0.8);  border-color:rgba(180,155,100,0.25); }
        .lv-btn-endpause:hover:not(:disabled) { background:rgba(180,155,100,0.08); border-color:rgba(180,155,100,0.5); }

        .lv-btn-depart   { color:rgba(200,100,70,0.8);   border-color:rgba(200,100,70,0.25);  }
        .lv-btn-depart:hover:not(:disabled)   { background:rgba(200,100,70,0.08);  border-color:rgba(200,100,70,0.5);  }

        .lv-spin { display:inline-block; width:12px; height:12px; border-radius:50%; border:1.5px solid rgba(180,155,100,0.15); border-top-color:rgba(180,155,100,0.6); animation:lvspin 0.65s linear infinite; }
        @keyframes lvspin { to { transform:rotate(360deg); } }

        .lv-empty { text-align:center; padding:4rem 2rem; }
        .lv-empty-title { font-family:'Cormorant Garamond',serif; font-size:1.2rem; color:rgba(237,224,200,0.4); margin-bottom:0.5rem; }
        .lv-empty-sub   { font-size:0.72rem; color:rgba(180,155,100,0.3); }

        .lv-toast {
          position:fixed; bottom:1.5rem; right:1.5rem; z-index:200;
          padding:0.7rem 1.2rem; border-radius:1px; border:1px solid; font-size:0.78rem;
          animation:lv-toast-in 0.2s ease;
        }
        @keyframes lv-toast-in { from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none} }
        .lv-toast.ok  { background:rgba(27,67,50,0.95); border-color:rgba(80,200,130,0.3); color:rgba(80,200,130,0.9); }
        .lv-toast.err { background:rgba(60,15,15,0.95); border-color:rgba(200,70,70,0.3);  color:rgba(200,100,100,0.9); }
      `}</style>

      <div className="lv-root">
        {/* Top bar */}
        <div className="lv-topbar">
          <div className="lv-title-block">
            <div className="lv-title">Live Attendance</div>
            <div className="lv-date">{dateStr}</div>
          </div>
          <div className="lv-topbar-right">
            {activePlanning && (
              <div className="lv-shift-badge">
                <div className="lv-shift-dot" />
                {activePlanning.shift === 'DAY' ? '☀' : '🌙'} {shiftLabel}
              </div>
            )}
            <div className="lv-clock">{timeStr}</div>
          </div>
        </div>

        <div className="lv-body">
          {/* Sidebar */}
          <div className="lv-left">
            <div>
              <div className="lv-sec-lbl">Shop</div>
              <select className="lv-select" value={selShop?._id||''} onChange={e => setSelShop(shops.find(s=>s._id===e.target.value)||null)}>
                {shops.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <div className="lv-sec-lbl">Department</div>
              <select className="lv-select" value={selDept?._id||''} onChange={e => setSelDept(depts.find(d=>d._id===e.target.value)||null)} disabled={depts.length===0}>
                {depts.length===0 ? <option>No departments</option> : depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>

            {activePlanning && (
              <div className="lv-stats-panel">
                <div className="lv-sec-lbl" style={{marginBottom:0}}>Stats</div>
                <div className="lv-stat-row"><span className="lv-stat-lbl">Present</span><span className="lv-stat-num" style={{color:'rgba(80,200,130,0.85)'}}>{stats.present}</span></div>
                <div className="lv-stat-row"><span className="lv-stat-lbl">Absent</span><span className="lv-stat-num" style={{color:'rgba(200,70,70,0.85)'}}>{stats.absent}</span></div>
                <div className="lv-stat-row"><span className="lv-stat-lbl">Pending</span><span className="lv-stat-num" style={{color:'rgba(180,155,100,0.6)'}}>{stats.scheduled}</span></div>
                <div className="lv-stat-row"><span className="lv-stat-lbl">On Pause</span><span className="lv-stat-num" style={{color:'rgba(90,140,210,0.8)'}}>{stats.onPause}</span></div>
                <div className="lv-stat-row" style={{borderTop:'1px solid rgba(180,155,100,0.08)',paddingTop:'0.4rem',marginTop:'0.2rem'}}>
                  <span className="lv-stat-lbl">Total</span><span className="lv-stat-num">{stats.total}</span>
                </div>
              </div>
            )}

            <button className="lv-refresh" onClick={loadLive} disabled={loading}>
              {loading ? <span className="lv-spin"/> : '↻'} Refresh
            </button>
          </div>

          {/* Main */}
          <div className="lv-main">
            {loading && plannings.length===0 ? (
              <div className="lv-empty">
                <span className="lv-spin" style={{width:22,height:22}}/>
                <div className="lv-empty-sub" style={{marginTop:'1rem'}}>Loading…</div>
              </div>
            ) : !activePlanning ? (
              <div className="lv-empty">
                <div className="lv-empty-title">
                  {plannings.length===0 ? 'No live planning today' : 'No active shift right now'}
                </div>
                <div className="lv-empty-sub">
                  {!selShop ? 'Select a shop'
                    : !selDept ? 'Select a department'
                    : plannings.length===0 ? 'Create and publish a planning for today'
                    : 'The active shift will appear when its start time is reached'}
                </div>
              </div>
            ) : (
              <>
                <div className="lv-panel-hdr">
                  <div>
                    <div className="lv-panel-title">
                      {new Date(activePlanning.date).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
                    </div>
                    <div className="lv-panel-sub">
                      {activePlanning.shift} SHIFT · {activePlanning.shiftStart} – {activePlanning.shiftEnd}
                      <span className={`lv-status-badge lv-badge-${activePlanning.status.toLowerCase()}`}>
                        {activePlanning.status}
                      </span>
                    </div>
                  </div>
                </div>

                {entriesByRole.map(({ role, entries }) => (
                  <div key={role._id} className="lv-role-grp">
                    <div className="lv-role-hdr">
                      <span className="lv-role-lbl">{role.label || role.name || 'Unknown'}</span>
                      <span className="lv-role-cnt">{entries.length}</span>
                      <div className="lv-role-line"/>
                    </div>

                    {entries.map(entry => {
                      const empId   = entry.employeeId._id;
                      const emp     = entry.employeeId;
                      const attKey  = `${activePlanning._id}:${empId}`;
                      const att     = attendance[attKey];
                      const pause   = pauses[attKey];      // defined only when ON_PAUSE
                      const onPause = !!pause;
                      const departed = !!(att?.actualEnd);
                      const ini = emp.fullName.split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2);
                      const isLd = (k: string) => actionLoading === k;

                      // Worked time display
                      const workedMin = att?.totalWorkedMinutes ?? 0;
                      const workedH   = Math.floor(workedMin/60);
                      const workedM   = workedMin%60;

                      return (
                        <div key={empId} className={`lv-emp-card ${onPause?'on-pause':''} ${departed?'departed':''}`}>
                          {/* Employee info */}
                          <div className="lv-emp-info">
                            <div className="lv-avatar">{ini}</div>
                            <div style={{minWidth:0}}>
                              <div className="lv-emp-name">{emp.fullName}</div>
                              <div className="lv-emp-sub">
                                <span>{emp.matricule}</span>
                                <span>{entry.startTime}–{entry.endTime}</span>
                                {att?.lateMinutes ? <span className="lv-late-tag">+{att.lateMinutes}min late</span> : null}
                                {onPause && <span className="lv-pause-tag">⏸ on pause</span>}
                                {departed && workedMin>0 && (
                                  <span className="lv-worked-tag">
                                    {workedH>0 ? `${workedH}h ` : ''}{workedM}min worked
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* State badge */}
                          <div className="lv-state-badge" style={{
                            color: STATE_COLOR[entry.state]||'#ccc',
                            borderColor:(STATE_COLOR[entry.state]||'rgba(180,155,100,0.15)').replace('0.85','0.25').replace('0.6','0.18').replace('0.7','0.2'),
                            background: STATE_BG[entry.state]||'transparent',
                          }}>
                            {entry.state}
                          </div>

                          {/* Actions */}
                          {canEdit && (
                            <div className="lv-actions">

                              {/* SCHEDULED → Arrive button */}
                              {entry.state === 'SCHEDULED' && (
                                <button className="lv-btn lv-btn-arrive"
                                  disabled={!!isLd(empId)}
                                  onClick={() => markArrival(activePlanning._id, empId)}>
                                  {isLd(empId) ? <span className="lv-spin"/> : '✓ Arrived'}
                                </button>
                              )}

                              {/* PRESENT / LATE → Pause toggle + Depart */}
                              {['PRESENT','LATE'].includes(entry.state) && !departed && (
                                <>
                                  {/* Single toggle button: ⏸ Pause OR ▶ Back */}
                                  <button
                                    className={`lv-btn ${onPause ? 'lv-btn-endpause' : 'lv-btn-pause'}`}
                                    disabled={!!isLd(empId+'_pause')}
                                    onClick={() => togglePause(activePlanning._id, empId)}>
                                    {isLd(empId+'_pause')
                                      ? <span className="lv-spin"/>
                                      : onPause ? '▶ Back' : '⏸ Pause'}
                                  </button>

                                  {/* Depart — disabled while on pause */}
                                  {att && (
                                    <button className="lv-btn lv-btn-depart"
                                      disabled={!!isLd(empId+'_depart') || onPause}
                                      title={onPause ? 'End pause before departing' : 'Mark departure'}
                                      onClick={() => markDeparture(att._id, empId)}>
                                      {isLd(empId+'_depart') ? <span className="lv-spin"/> : '⬇ Depart'}
                                    </button>
                                  )}
                                </>
                              )}

                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div className={`lv-toast ${toast.type}`}>
            {toast.type==='ok' ? '✓' : '✗'} {toast.text}
          </div>
        )}
      </div>
    </>
  );
}