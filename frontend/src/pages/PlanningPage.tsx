import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { planningService, shopService } from '../services/planningService';

// ─── Types ───────────────────────────────────────────────
interface ShopOption   { _id: string; name: string; city: string; }
interface DeptOption   { _id: string; name: string; }
interface RoleInfo     { _id: string; name: string; label: string; }
interface Employee     { _id: string; fullName: string; matricule: string; status: string; roleId: RoleInfo; }
interface EntryDraft   { employeeId: string; startTime: string; endTime: string; }

// ─── Helpers ─────────────────────────────────────────────
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

function formatDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function getDaysInMonth(y: number, m: number) { return new Date(y, m+1, 0).getDate(); }
function getFirstDay(y: number, m: number)    { const d = new Date(y,m,1).getDay(); return d===0?6:d-1; }

// ─── Icons ────────────────────────────────────────────────
const ChevL = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6"/></svg>;
const ChevR = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>;
const SunIco = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>;
const MoonIco = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>;
const SaveIco = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>;

// ─── Main ─────────────────────────────────────────────────
export default function PlanningPage() {
  const { token, employee, user } = useAuth();
  const isBoss = !employee?.shopIds || employee.shopIds.length === 0;

  // Shops & depts from API
  const [shops,       setShops]       = useState<ShopOption[]>([]);
  const [depts,       setDepts]       = useState<DeptOption[]>([]);
  const [selectedShop, setSelectedShop] = useState<ShopOption | null>(null);
  const [selectedDept, setSelectedDept] = useState<DeptOption | null>(null);
  const [loadingShops, setLoadingShops] = useState(false);

  // Calendar
  const today = new Date();
  const [calYear,  setCalYear]  = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selDate,  setSelDate]  = useState<Date | null>(null);

  // Shift
  const [shift,      setShift]      = useState<'DAY'|'NIGHT'>('DAY');
  const [shiftStart, setShiftStart] = useState('08:00');
  const [shiftEnd,   setShiftEnd]   = useState('20:00');

  // Employees & planning
  const [employees,    setEmployees]    = useState<Employee[]>([]);
  const [existingPlan, setExistingPlan] = useState<any>(null);
  const [entries,      setEntries]      = useState<Record<string, EntryDraft>>({});
  const [loadingEmps,  setLoadingEmps]  = useState(false);
  const [loadingPlan,  setLoadingPlan]  = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [saveMsg,      setSaveMsg]      = useState<{type:'ok'|'err',text:string}|null>(null);

  // ── 1. Load shops on mount ────────────────────────────
  useEffect(() => {
    if (!token) return;
    setLoadingShops(true);
    shopService.getShops(token)
      .then(data => {
        setShops(data.shops || []);
        // Auto-select first shop
        if (data.shops?.length > 0) setSelectedShop(data.shops[0]);
      })
      .catch(() => setShops([]))
      .finally(() => setLoadingShops(false));
  }, [token]);

  // ── 2. Load departments when shop changes ─────────────
  useEffect(() => {
    if (!selectedShop || !token) { setDepts([]); setSelectedDept(null); return; }
    shopService.getDepartmentsByShop(token, selectedShop._id)
      .then(data => {
        setDepts(data.departments || []);
        // Auto-select first dept
        if (data.departments?.length > 0) setSelectedDept(data.departments[0]);
        else setSelectedDept(null);
      })
      .catch(() => { setDepts([]); setSelectedDept(null); });
  }, [selectedShop, token]);

  // ── 3. Load employees when shop+dept selected ─────────
  useEffect(() => {
    if (!selectedShop || !selectedDept || !token) { setEmployees([]); return; }
    setLoadingEmps(true);
    planningService.getEmployeesByShopAndDepartment(token, selectedShop._id, selectedDept._id)
      .then(data => setEmployees(data.employees || []))
      .catch(() => setEmployees([]))
      .finally(() => setLoadingEmps(false));
  }, [selectedShop, selectedDept, token]);

  // ── 4. Load planning when date+shift changes ──────────
  useEffect(() => {
    if (!selDate || !selectedShop || !selectedDept || !token) {
      setExistingPlan(null); setEntries({}); return;
    }
    setLoadingPlan(true);
    planningService.getPlanningByDate(token, selectedShop._id, selectedDept._id, formatDate(selDate))
      .then(data => {
        if (data.exists && data.planning?.length > 0) {
          const plan = data.planning.find((p: any) => p.shift === shift);
          if (plan) {
            setExistingPlan(plan);
            if (plan.shiftStart) setShiftStart(plan.shiftStart);
            if (plan.shiftEnd)   setShiftEnd(plan.shiftEnd);
            const map: Record<string, EntryDraft> = {};
            plan.entries.forEach((e: any) => {
              const id = e.employeeId._id || e.employeeId;
              map[id] = { employeeId: id, startTime: e.startTime, endTime: e.endTime };
            });
            setEntries(map);
            return;
          }
        }
        setExistingPlan(null);
        buildDefaultEntries(employees, shift);
      })
      .catch(() => { setExistingPlan(null); buildDefaultEntries(employees, shift); })
      .finally(() => setLoadingPlan(false));
  }, [selDate, selectedShop, selectedDept, shift, token]);

  const buildDefaultEntries = (emps: Employee[], sh: 'DAY'|'NIGHT') => {
    const map: Record<string, EntryDraft> = {};
    emps.forEach(emp => {
      if (!['SICK','HOLIDAY','OUT'].includes(emp.status)) {
        map[emp._id] = {
          employeeId: emp._id,
          startTime: sh === 'DAY' ? '08:00' : '20:00',
          endTime:   sh === 'DAY' ? '16:00' : '04:00',
        };
      }
    });
    setEntries(map);
  };

  useEffect(() => {
    if (employees.length > 0 && !existingPlan) buildDefaultEntries(employees, shift);
  }, [employees]);

  // ── Group by role ─────────────────────────────────────
  const byRole = useMemo(() => {
    const map: Record<string, { role: RoleInfo; emps: Employee[] }> = {};
    employees.forEach(emp => {
      const rid = emp.roleId?._id || String(emp.roleId);
      if (!map[rid]) map[rid] = { role: emp.roleId, emps: [] };
      map[rid].emps.push(emp);
    });
    return Object.values(map);
  }, [employees]);

  // ── Summary ───────────────────────────────────────────
  const summary = useMemo(() => {
    const stats: Record<string, number> = {};
    let total = 0;
    byRole.forEach(({ role, emps }) => {
      const n = emps.filter(e => !['SICK','HOLIDAY','OUT'].includes(e.status) && entries[e._id]).length;
      const label = role?.label || role?.name || 'Unknown';
      stats[label] = n;
      total += n;
    });
    return { stats, total };
  }, [byRole, entries]);

  // ── Save ──────────────────────────────────────────────
  const handleSave = async () => {
    if (!selDate || !selectedShop || !selectedDept || !token) return;
    setSaving(true); setSaveMsg(null);
    try {
      const payload = {
        date: formatDate(selDate), shift,
        shiftStart, shiftEnd,
        shopId: selectedShop._id, departmentId: selectedDept._id,
        entries: Object.values(entries),
      };
      if (existingPlan) {
        await planningService.updatePlanning(token, payload);
      } else {
        const res = await planningService.createPlanning(token, payload);
        setExistingPlan(res.planning);
      }
      setSaveMsg({ type: 'ok', text: 'Planning saved successfully' });
      setTimeout(() => setSaveMsg(null), 3000);
    } catch (err: any) {
      setSaveMsg({ type: 'err', text: err.message || 'Failed to save' });
    } finally { setSaving(false); }
  };

  // ── Calendar ──────────────────────────────────────────
  const prevMonth = () => calMonth === 0 ? (setCalMonth(11), setCalYear(y=>y-1)) : setCalMonth(m=>m-1);
  const nextMonth = () => calMonth === 11 ? (setCalMonth(0), setCalYear(y=>y+1)) : setCalMonth(m=>m+1);
  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay    = getFirstDay(calYear, calMonth);
  const selStr      = selDate ? formatDate(selDate) : null;
  const todayStr    = formatDate(today);
  const canEdit     = user?.permissions?.planning?.create || user?.permissions?.planning?.edit;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

        .pl-root {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          /* Same atmospheric bg as login */
          background: radial-gradient(ellipse at 15% 60%, #0d2b1e 0%, #081510 60%, #040a07 100%);
          font-family: 'DM Sans', sans-serif;
          overflow-x: hidden;
          position: relative;
        }

        /* Noise overlay */
        .pl-root::before {
          content: '';
          position: fixed; inset: 0; z-index: 0; pointer-events: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          opacity: 0.5;
        }

        .pl-root > * { position: relative; z-index: 1; }

        /* Top bar */
        .pl-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1.25rem 2rem;
          border-bottom: 1px solid rgba(180,155,100,0.08);
          background: rgba(4,10,7,0.7);
          backdrop-filter: blur(16px);
          position: sticky; top: 0; z-index: 20;
          flex-wrap: wrap; gap: 0.75rem;
        }

        .pl-page-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 1.3rem; font-weight: 400;
          color: #ede0c8; letter-spacing: 0.05em;
        }

        .pl-page-sub {
          font-size: 0.63rem; color: rgba(200,180,130,0.45);
          letter-spacing: 0.15em; text-transform: uppercase; margin-top: 0.1rem;
        }

        /* Shop chips */
        .pl-shop-chips { display: flex; gap: 0.4rem; flex-wrap: wrap; }

        .pl-chip {
          padding: 0.35rem 0.8rem;
          border: 1px solid rgba(180,155,100,0.15);
          border-radius: 1px;
          background: transparent;
          color: rgba(200,180,130,0.45);
          font-family: 'DM Sans', sans-serif;
          font-size: 0.7rem; letter-spacing: 0.06em;
          cursor: pointer; transition: all 0.2s;
        }
        .pl-chip:hover { color: rgba(200,180,130,0.75); border-color: rgba(180,155,100,0.3); }
        .pl-chip.active {
          background: rgba(27,67,50,0.45);
          border-color: rgba(180,155,100,0.35);
          color: #ede0c8;
        }

        /* Body */
        .pl-body { display: flex; flex: 1; min-height: 0; }

        /* Left panel */
        .pl-left {
          width: 280px; flex-shrink: 0;
          border-right: 1px solid rgba(180,155,100,0.07);
          padding: 1.5rem 1.25rem;
          display: flex; flex-direction: column; gap: 1.75rem;
          background: rgba(4,10,7,0.3);
        }

        .pl-sec-label {
          font-size: 0.58rem; letter-spacing: 0.2em;
          text-transform: uppercase; color: rgba(180,155,100,0.3);
          margin-bottom: 0.5rem;
        }

        /* Dept buttons */
        .pl-dept-btn {
          display: block; width: 100%;
          padding: 0.55rem 0.75rem;
          border: 1px solid rgba(180,155,100,0.1);
          border-radius: 1px; background: transparent;
          color: rgba(200,180,130,0.45);
          font-family: 'DM Sans', sans-serif; font-size: 0.78rem;
          cursor: pointer; transition: all 0.2s; text-align: left;
          margin-bottom: 0.25rem;
        }
        .pl-dept-btn:hover { color: rgba(200,180,130,0.8); border-color: rgba(180,155,100,0.25); background: rgba(180,155,100,0.03); }
        .pl-dept-btn.active {
          background: rgba(27,67,50,0.35);
          border-color: rgba(180,155,100,0.28);
          color: #ede0c8;
        }

        /* Calendar */
        .pl-cal-hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; }

        .pl-cal-month {
          font-family: 'Cormorant Garamond', serif;
          font-size: 0.95rem; font-weight: 400; color: #ede0c8; letter-spacing: 0.05em;
        }

        .pl-cal-nav {
          width: 26px; height: 26px;
          display: flex; align-items: center; justify-content: center;
          border: 1px solid rgba(180,155,100,0.15); border-radius: 1px;
          background: transparent; color: rgba(180,155,100,0.55);
          cursor: pointer; transition: all 0.2s;
        }
        .pl-cal-nav:hover { border-color: rgba(180,155,100,0.4); color: rgba(180,155,100,0.85); background: rgba(180,155,100,0.04); }

        .pl-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }

        .pl-day-name {
          text-align: center; font-size: 0.58rem;
          letter-spacing: 0.08em; color: rgba(180,155,100,0.3); padding: 0.2rem 0;
        }

        .pl-day {
          aspect-ratio: 1;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.72rem; color: rgba(200,180,130,0.45);
          cursor: pointer; border-radius: 1px;
          border: 1px solid transparent; transition: all 0.15s;
        }
        .pl-day:hover { background: rgba(180,155,100,0.06); border-color: rgba(180,155,100,0.14); color: rgba(200,180,130,0.85); }
        .pl-day.today { color: rgba(180,155,100,0.85); border-color: rgba(180,155,100,0.22); }
        .pl-day.selected { background: rgba(27,67,50,0.55); border-color: rgba(180,155,100,0.38); color: #ede0c8; font-weight: 500; }
        .pl-day.empty { cursor: default; pointer-events: none; }

        /* Shift toggle */
        .pl-shift { display: flex; border: 1px solid rgba(180,155,100,0.14); border-radius: 1px; overflow: hidden; }
        .pl-shift-btn {
          flex: 1; display: flex; align-items: center; justify-content: center; gap: 0.4rem;
          padding: 0.55rem; border: none; background: transparent;
          color: rgba(200,180,130,0.35);
          font-family: 'DM Sans', sans-serif; font-size: 0.7rem; letter-spacing: 0.1em; text-transform: uppercase;
          cursor: pointer; transition: all 0.2s;
        }
        .pl-shift-btn:first-child { border-right: 1px solid rgba(180,155,100,0.14); }
        .pl-shift-btn.active { background: rgba(27,67,50,0.45); color: #ede0c8; }

        /* Right panel */
        .pl-right { flex: 1; display: flex; flex-direction: column; overflow: hidden; }

        .pl-panel-hdr {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1.25rem 1.75rem;
          border-bottom: 1px solid rgba(180,155,100,0.07);
          background: rgba(4,10,7,0.3);
        }

        .pl-panel-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 1.05rem; font-weight: 400; color: #ede0c8; letter-spacing: 0.04em;
        }
        .pl-panel-sub { font-size: 0.62rem; color: rgba(180,155,100,0.38); letter-spacing: 0.12em; margin-top: 0.15rem; }

        .pl-status-badge {
          display: inline-block; padding: 0.18rem 0.5rem;
          border-radius: 1px; font-size: 0.58rem; letter-spacing: 0.1em; text-transform: uppercase; border: 1px solid;
          margin-left: 0.6rem;
        }
        .pl-badge-draft     { color: rgba(180,155,100,0.65); border-color: rgba(180,155,100,0.18); background: rgba(180,155,100,0.05); }
        .pl-badge-published { color: rgba(90,170,130,0.8);  border-color: rgba(90,170,130,0.2);  background: rgba(90,170,130,0.06); }
        .pl-badge-live      { color: rgba(90,200,150,0.9);  border-color: rgba(90,200,150,0.28); background: rgba(90,200,150,0.07); }

        .pl-save-btn {
          display: flex; align-items: center; gap: 0.45rem;
          padding: 0.55rem 1.1rem;
          background: linear-gradient(135deg, #1b4332, #2d6a4f);
          border: 1px solid rgba(180,155,100,0.22);
          border-radius: 1px; color: #ede0c8;
          font-family: 'DM Sans', sans-serif; font-size: 0.7rem; font-weight: 500;
          letter-spacing: 0.14em; text-transform: uppercase;
          cursor: pointer; transition: all 0.2s;
        }
        .pl-save-btn:hover:not(:disabled) { border-color: rgba(180,155,100,0.42); box-shadow: 0 4px 16px rgba(27,67,50,0.35); transform: translateY(-1px); }
        .pl-save-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .pl-msg {
          margin: 0.6rem 1.75rem 0;
          padding: 0.5rem 0.7rem; border-radius: 1px; font-size: 0.73rem;
          display: flex; align-items: center; gap: 0.4rem;
          animation: fadeIn 0.2s ease;
        }
        .pl-msg.ok  { background: rgba(90,170,130,0.07); border: 1px solid rgba(90,170,130,0.18); color: rgba(90,200,150,0.9); }
        .pl-msg.err { background: rgba(200,70,70,0.07);  border: 1px solid rgba(200,70,70,0.18);  color: #d87070; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }

        /* Content scroll area */
        .pl-content { flex: 1; overflow-y: auto; padding: 1.5rem 1.75rem; }
        .pl-content::-webkit-scrollbar { width: 3px; }
        .pl-content::-webkit-scrollbar-track { background: transparent; }
        .pl-content::-webkit-scrollbar-thumb { background: rgba(180,155,100,0.12); border-radius: 2px; }

        /* Role group */
        .pl-role-grp { margin-bottom: 1.75rem; }
        .pl-role-hdr { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.6rem; }
        .pl-role-lbl { font-size: 0.62rem; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(180,155,100,0.55); }
        .pl-role-cnt {
          font-size: 0.6rem; color: rgba(180,155,100,0.32);
          background: rgba(180,155,100,0.05); border: 1px solid rgba(180,155,100,0.1);
          padding: 0.08rem 0.35rem; border-radius: 1px;
        }
        .pl-role-line { flex: 1; height: 1px; background: linear-gradient(90deg, rgba(180,155,100,0.12), transparent); }

        /* Employee row */
        .pl-emp-row {
          display: grid; grid-template-columns: 1fr 110px 110px;
          gap: 0.6rem; align-items: center;
          padding: 0.65rem 0.8rem;
          border: 1px solid rgba(180,155,100,0.07); border-radius: 1px;
          margin-bottom: 0.3rem;
          background: rgba(255,255,255,0.01);
          transition: border-color 0.15s, background 0.15s;
        }
        .pl-emp-row:hover { border-color: rgba(180,155,100,0.13); background: rgba(180,155,100,0.015); }
        .pl-emp-row.off   { opacity: 0.38; }

        .pl-emp-info { display: flex; align-items: center; gap: 0.55rem; min-width: 0; }

        .pl-avatar {
          width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
          background: linear-gradient(135deg, #1b4332, #2d6a4f);
          border: 1px solid rgba(180,155,100,0.14);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.6rem; font-weight: 500; color: rgba(237,224,200,0.75);
          letter-spacing: 0.03em;
        }

        .pl-emp-name  { font-size: 0.8rem; color: rgba(237,224,200,0.82); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .pl-emp-mat   { font-size: 0.6rem; color: rgba(180,155,100,0.35); }

        .pl-emp-tag {
          font-size: 0.57rem; letter-spacing: 0.1em; text-transform: uppercase;
          padding: 0.1rem 0.35rem; border-radius: 1px; border: 1px solid;
          margin-left: 0.35rem; flex-shrink: 0;
        }
        .pl-tag-sick    { color: rgba(210,110,70,0.8); border-color: rgba(210,110,70,0.18); background: rgba(210,110,70,0.05); }
        .pl-tag-holiday { color: rgba(90,140,210,0.8); border-color: rgba(90,140,210,0.18); background: rgba(90,140,210,0.05); }

        .pl-time-lbl { font-size: 0.56rem; color: rgba(180,155,100,0.3); letter-spacing: 0.08em; margin-bottom: 0.18rem; }

        .pl-time-in {
          background: rgba(255,255,255,0.025);
          border: 1px solid rgba(180,155,100,0.13); border-radius: 1px;
          padding: 0.38rem 0.45rem; color: #ede0c8;
          font-family: 'DM Sans', sans-serif; font-size: 0.78rem;
          outline: none; width: 100%; transition: all 0.18s;
        }
        .pl-time-in:focus { border-color: rgba(180,155,100,0.38); background: rgba(255,255,255,0.045); box-shadow: 0 0 0 2px rgba(180,155,100,0.05); }
        .pl-time-in:disabled { opacity: 0.25; cursor: not-allowed; }

        /* Summary */
        .pl-summary {
          padding: 1rem 1.75rem;
          border-top: 1px solid rgba(180,155,100,0.07);
          display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap;
          background: rgba(4,10,7,0.4);
        }
        .pl-sum-lbl  { font-size: 0.6rem; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(180,155,100,0.35); }
        .pl-sum-item { display: flex; align-items: baseline; gap: 0.35rem; }
        .pl-sum-num  { font-family: 'Cormorant Garamond', serif; font-size: 1.1rem; font-weight: 400; color: rgba(180,155,100,0.85); line-height: 1; }
        .pl-sum-role { font-size: 0.68rem; color: rgba(200,180,130,0.5); }
        .pl-sum-div  { width: 1px; height: 18px; background: rgba(180,155,100,0.1); }
        .pl-sum-total { margin-left: auto; display: flex; align-items: baseline; gap: 0.4rem; }
        .pl-sum-total-num { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; font-weight: 300; color: #ede0c8; line-height: 1; }

        /* Empty / loading */
        .pl-empty {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 0.65rem;
          padding: 4rem; text-align: center;
        }
        .pl-empty-ico {
          width: 44px; height: 44px; border-radius: 50%;
          border: 1px solid rgba(180,155,100,0.1);
          display: flex; align-items: center; justify-content: center;
        }
        .pl-empty-title { font-family: 'Cormorant Garamond', serif; font-size: 0.95rem; font-weight: 300; color: rgba(180,155,100,0.45); }
        .pl-empty-sub   { font-size: 0.7rem; color: rgba(180,155,100,0.22); letter-spacing: 0.04em; }

        .pl-spin {
          width: 16px; height: 16px;
          border: 1.5px solid rgba(237,224,200,0.15);
          border-top-color: rgba(237,224,200,0.7);
          border-radius: 50%;
          animation: spin 0.65s linear infinite; display: inline-block;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div className="pl-root">
        {/* Top bar */}
        <div className="pl-topbar">
          <div>
            <div className="pl-page-title">Planning</div>
            <div className="pl-page-sub">
              {selectedShop ? selectedShop.name : 'Loading…'}
              {selectedDept ? ` · ${selectedDept.name}` : ''}
            </div>
          </div>

          {/* Shop selector — shown when multiple shops */}
          {shops.length > 1 && (
            <div className="pl-shop-chips">
              {shops.map(s => (
                <button
                  key={s._id}
                  className={`pl-chip ${selectedShop?._id === s._id ? 'active' : ''}`}
                  onClick={() => setSelectedShop(s)}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pl-body">
          {/* Left panel */}
          <div className="pl-left">
            {/* Department selector */}
            {depts.length > 0 && (
              <div>
                <div className="pl-sec-label">Department</div>
                {depts.map(d => (
                  <button
                    key={d._id}
                    className={`pl-dept-btn ${selectedDept?._id === d._id ? 'active' : ''}`}
                    onClick={() => setSelectedDept(d)}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            )}

            {/* Calendar */}
            <div>
              <div className="pl-cal-hdr">
                <button className="pl-cal-nav" onClick={prevMonth}><ChevL /></button>
                <span className="pl-cal-month">{MONTHS[calMonth]} {calYear}</span>
                <button className="pl-cal-nav" onClick={nextMonth}><ChevR /></button>
              </div>

              <div className="pl-cal-grid" style={{marginBottom:'4px'}}>
                {DAYS.map(d => <div key={d} className="pl-day-name">{d}</div>)}
              </div>

              <div className="pl-cal-grid">
                {Array.from({length: firstDay}).map((_,i) => <div key={`e${i}`} className="pl-day empty"/>)}
                {Array.from({length: daysInMonth}).map((_,i) => {
                  const day = i + 1;
                  const ds = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                  return (
                    <div
                      key={day}
                      className={`pl-day ${ds===todayStr?'today':''} ${ds===selStr?'selected':''}`}
                      onClick={() => setSelDate(new Date(calYear, calMonth, day))}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shift toggle */}
            <div>
              <div className="pl-sec-label">Shift</div>
              <div className="pl-shift">
                <button className={`pl-shift-btn ${shift==='DAY'?'active':''}`} onClick={() => { setShift('DAY'); setShiftStart('08:00'); setShiftEnd('20:00'); }}>
                  <SunIco /> Day
                </button>
                <button className={`pl-shift-btn ${shift==='NIGHT'?'active':''}`} onClick={() => { setShift('NIGHT'); setShiftStart('20:00'); setShiftEnd('08:00'); }}>
                  <MoonIco /> Night
                </button>
              </div>
            </div>

            {/* Shift window times */}
            <div>
              <div className="pl-sec-label">Shift Window</div>
              <div style={{display:'flex', flexDirection:'column', gap:'0.5rem'}}>
                <div>
                  <div className="pl-time-lbl">Opens at</div>
                  <input type="time" className="pl-time-in" value={shiftStart}
                    onChange={e => setShiftStart(e.target.value)} />
                </div>
                <div>
                  <div className="pl-time-lbl">Closes at</div>
                  <input type="time" className="pl-time-in" value={shiftEnd}
                    onChange={e => setShiftEnd(e.target.value)} />
                </div>
              </div>
            </div>
          </div>

          {/* Right panel */}
          <div className="pl-right">
            <div className="pl-panel-hdr">
              <div>
                <div className="pl-panel-title">
                  {selDate
                    ? selDate.toLocaleDateString('en-GB', {weekday:'long', day:'numeric', month:'long', year:'numeric'})
                    : 'Select a date'
                  }
                </div>
                <div className="pl-panel-sub">
                  {shift} SHIFT
                  {existingPlan && (
                    <span className={`pl-status-badge pl-badge-${existingPlan.status.toLowerCase()}`}>
                      {existingPlan.status}
                    </span>
                  )}
                </div>
              </div>

              {selDate && selectedShop && selectedDept && canEdit && (
                <button className="pl-save-btn" onClick={handleSave} disabled={saving || loadingEmps || loadingPlan}>
                  {saving ? <span className="pl-spin" style={{width:13,height:13}} /> : <SaveIco />}
                  {saving ? 'Saving…' : existingPlan ? 'Update' : 'Save Planning'}
                </button>
              )}
            </div>

            {saveMsg && (
              <div className={`pl-msg ${saveMsg.type}`}>
                {saveMsg.type==='ok' ? '✓' : '✗'} {saveMsg.text}
              </div>
            )}

            {/* Content */}
            {!selDate || !selectedShop || !selectedDept ? (
              <div className="pl-empty">
                <div className="pl-empty-ico">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(180,155,100,0.35)" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                </div>
                <div className="pl-empty-title">
                  {!selectedShop ? 'Loading shops…' : !selectedDept ? 'Select a department' : 'Pick a date from the calendar'}
                </div>
                <div className="pl-empty-sub">
                  {!selectedShop ? '' : !selectedDept ? 'Choose a department on the left' : 'Click any day to view or create a planning'}
                </div>
              </div>
            ) : loadingEmps || loadingPlan ? (
              <div className="pl-empty">
                <span className="pl-spin" style={{width:22,height:22}} />
                <div className="pl-empty-sub">Loading…</div>
              </div>
            ) : employees.length === 0 ? (
              <div className="pl-empty">
                <div className="pl-empty-title">No employees found</div>
                <div className="pl-empty-sub">No active employees in this shop and department</div>
              </div>
            ) : (
              <>
                <div className="pl-content">
                  {byRole.map(({ role, emps }) => (
                    <div key={role?._id || role?.name} className="pl-role-grp">
                      <div className="pl-role-hdr">
                        <span className="pl-role-lbl">{role?.label || role?.name}</span>
                        <span className="pl-role-cnt">{emps.length}</span>
                        <div className="pl-role-line" />
                      </div>

                      {emps.map(emp => {
                        const sick = ['SICK','HOLIDAY','OUT'].includes(emp.status);
                        const entry = entries[emp._id];
                        const ini = emp.fullName.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);

                        return (
                          <div key={emp._id} className={`pl-emp-row ${sick ? 'off' : ''}`}>
                            <div className="pl-emp-info">
                              <div className="pl-avatar">{ini}</div>
                              <div style={{minWidth:0}}>
                                <div style={{display:'flex',alignItems:'center',gap:'0.35rem',flexWrap:'wrap'}}>
                                  <div className="pl-emp-name">{emp.fullName}</div>
                                  {emp.status === 'SICK'    && <span className="pl-emp-tag pl-tag-sick">Sick</span>}
                                  {emp.status === 'HOLIDAY' && <span className="pl-emp-tag pl-tag-holiday">Holiday</span>}
                                </div>
                                <div className="pl-emp-mat">{emp.matricule}</div>
                              </div>
                            </div>

                            <div>
                              <div className="pl-time-lbl">Start</div>
                              <input
                                type="time"
                                className="pl-time-in"
                                value={entry?.startTime || ''}
                                disabled={sick || !canEdit}
                                onChange={e => setEntries(prev => ({
                                  ...prev,
                                  [emp._id]: { ...prev[emp._id], employeeId: emp._id, startTime: e.target.value }
                                }))}
                              />
                            </div>

                            <div>
                              <div className="pl-time-lbl">End</div>
                              <input
                                type="time"
                                className="pl-time-in"
                                value={entry?.endTime || ''}
                                disabled={sick || !canEdit}
                                onChange={e => setEntries(prev => ({
                                  ...prev,
                                  [emp._id]: { ...prev[emp._id], employeeId: emp._id, endTime: e.target.value }
                                }))}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Summary */}
                <div className="pl-summary">
                  <span className="pl-sum-lbl">Summary</span>
                  {Object.entries(summary.stats).map(([role, count], idx, arr) => (
                    <span key={role} style={{display:'contents'}}>
                      {idx > 0 && <div className="pl-sum-div" />}
                      <div className="pl-sum-item">
                        <span className="pl-sum-num">{count}</span>
                        <span className="pl-sum-role">{role}</span>
                      </div>
                    </span>
                  ))}
                  <div className="pl-sum-total">
                    <span className="pl-sum-role">Total</span>
                    <span className="pl-sum-total-num">{summary.total}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}