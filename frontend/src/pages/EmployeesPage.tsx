import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { shopService } from '../services/planningService';

// ─── Types ────────────────────────────────────────────────
interface ShopOption { _id: string; name: string; city: string; }
interface DeptOption { _id: string; name: string; }
interface RoleInfo   { _id: string; name: string; label: string; }
interface Employee {
  _id: string;
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  picture?: string;
  birthDate?: string;
  matricule: string;
  joinDate: string;
  roleId: RoleInfo | string;
  shopIds: string[];
  departmentId: { _id: string; name: string } | string;
  profile: 'STUDENT' | 'GRADUATED' | 'RECEPTIONIST';
  status: 'ACTIVE' | 'SICK' | 'HOLIDAY' | 'OUT';
  isActive: boolean;
  hasUserAccount?: boolean;
  
}

interface EmployeeForm {
  fullName: string; email: string; phone: string; address: string;
  birthDate: string; matricule: string; joinDate: string;
  profile: 'STUDENT' | 'GRADUATED' | 'RECEPTIONIST';
  status: 'ACTIVE' | 'SICK' | 'HOLIDAY' | 'OUT';

}

const DEFAULT_PERMISSIONS = {
  planning:  { view: true,  create: false, edit: false, delete: false },
  employees: { view: true,  create: false, edit: false, delete: false },
  caisse:    { view: true,  create: false, edit: false, delete: false },
  shop:      { view: false, create: false, edit: false, delete: false },
};

const EMPTY_FORM: EmployeeForm = {
  fullName: '', email: '', phone: '', address: '',
  birthDate: '', matricule: '', joinDate: '',
  profile: 'STUDENT', status: 'ACTIVE',
};

const MODULES  = ['planning', 'employees', 'caisse', 'shop'] as const;
const ACTIONS  = ['view', 'create', 'edit', 'delete'] as const;

// ─── Icons ────────────────────────────────────────────────
const PlusIco = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>;
const EditIco = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const PromoteIco = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>;
const CloseIco = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>;
const SearchIco = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>;
const SaveIco = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>;
const UserIco = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const CheckIco = () => <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="rgba(80,200,130,0.9)" strokeWidth="2.5" strokeLinecap="round"><path d="M2 6l3 3 5-5"/></svg>;

// ─── Helpers ──────────────────────────────────────────────
const STATUS_COLORS: Record<string,string> = { ACTIVE:'emp-badge-active', SICK:'emp-badge-sick', HOLIDAY:'emp-badge-holiday', OUT:'emp-badge-out' };
const STATUS_LABELS: Record<string,string> = { ACTIVE:'Active', SICK:'Sick', HOLIDAY:'Holiday', OUT:'Out' };
const PROFILE_LABELS: Record<string,string> = { STUDENT:'Student', GRADUATED:'Graduated', RECEPTIONIST:'Receptionist' };

const getInitials = (n: string) => n.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '—';

// ─── API ──────────────────────────────────────────────────
const API = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const empSvc = {
  list: async (token:string, shopId:string, deptId:string) => {
    const r = await fetch(`${API}/api/employees/shop/${shopId}/department/${deptId}`,{headers:{Authorization:`Bearer ${token}`}});
    if(!r.ok) throw new Error('Failed to fetch employees');
    return r.json();
  },
  create: async (token:string, shopId:string, deptId:string, roleId:string, data:EmployeeForm) => {
    const r = await fetch(`${API}/api/employees`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({...data,shopIds:[shopId],departmentId:deptId,roleId})});
    if(!r.ok){const e=await r.json();throw new Error(e.error||'Failed');}
    return r.json();
  },
  update: async (token:string, id:string, data:Partial<EmployeeForm>) => {
    const r = await fetch(`${API}/api/employees/${id}`,{method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(data)});
    if(!r.ok){const e=await r.json();throw new Error(e.error||'Failed');}
    return r.json();
  },
  promote: async (token:string, empId:string, payload:{email:string;password:string;shopIds:string[];permissions:typeof DEFAULT_PERMISSIONS}) => {
    const r = await fetch(`${API}/api/employees/${empId}/promote`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(!r.ok){const e=await r.json();throw new Error(e.error||'Failed');}
    return r.json();
  },
  updateUser: async (token:string, empId:string, payload:{email?:string;password?:string;shopIds?:string[];permissions?:typeof DEFAULT_PERMISSIONS}) => {
    const r = await fetch(`${API}/api/employees/${empId}/user`,{method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(!r.ok){const e=await r.json();throw new Error(e.error||'Failed');}
    return r.json();
  },
  // In empSvc object, add this method:
getUser: async (token:string, empId:string) => {
  const r = await fetch(`${API}/api/employees/${empId}/user`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if(!r.ok) throw new Error('Failed to fetch user account');
  return r.json();
},
};

const roleSvc = {
  listByDept: async (token:string, deptId:string) => {
    const r = await fetch(`${API}/api/roles/department/${deptId}`,{headers:{Authorization:`Bearer ${token}`}});
    if(!r.ok) throw new Error('Failed to fetch roles');
    return r.json();
  },
};

// ─── Component ────────────────────────────────────────────
export default function EmployeesPage() {
  const { token, employee: me, user } = useAuth();
  const isBoss   = !me?.shopIds || me.shopIds.length === 0;
  const canEdit   = user?.permissions?.employees?.edit   || isBoss;
  const canCreate = user?.permissions?.employees?.create || isBoss;

  const [shops, setShops]               = useState<ShopOption[]>([]);
  const [depts, setDepts]               = useState<DeptOption[]>([]);
  const [selectedShop, setSelectedShop] = useState<ShopOption|null>(null);
  const [selectedDept, setSelectedDept] = useState<DeptOption|null>(null);
  const [loadingShops, setLoadingShops] = useState(false);
  const [employees, setEmployees]       = useState<Employee[]>([]);
  const [loading, setLoading]           = useState(false);
  const [search, setSearch]             = useState('');

  // Edit / Add modal
  const [modal, setModal]           = useState<'none'|'add'|'edit'>('none');
  const [editTarget, setEditTarget] = useState<Employee|null>(null);
  const [form, setForm]             = useState<EmployeeForm>(EMPTY_FORM);
  const [saving, setSaving]         = useState(false);
  const [formMsg, setFormMsg]       = useState<{type:'ok'|'err';text:string}|null>(null);

  // Department + Role selection inside Add modal
  const [modalDepts,    setModalDepts]    = useState<DeptOption[]>([]);
  const [modalRoles,    setModalRoles]    = useState<RoleInfo[]>([]);
  const [modalDeptId,   setModalDeptId]   = useState('');
  const [modalRoleId,   setModalRoleId]   = useState('');
  const [loadingRoles,  setLoadingRoles]  = useState(false);

  // Promote modal
  const [promoteTarget, setPromoteTarget] = useState<Employee|null>(null);
  const [pForm, setPForm] = useState({ email:'', password:'', confirmPassword:'', shopIds:[] as string[], permissions:{...DEFAULT_PERMISSIONS} });
  const [promoteSaving, setPromoteSaving] = useState(false);
  const [promoteMsg, setPromoteMsg]       = useState<{type:'ok'|'err';text:string}|null>(null);

  // Edit user account (for employees who already have an account)
  const [userEditTarget, setUserEditTarget] = useState<Employee|null>(null);
  const [uForm, setUForm] = useState({ email:'', newPassword:'', confirmPassword:'', shopIds:[] as string[], permissions:{...DEFAULT_PERMISSIONS} });
  const [userSaving, setUserSaving]     = useState(false);
  const [userMsg, setUserMsg]           = useState<{type:'ok'|'err';text:string}|null>(null);

  // Load shops
  useEffect(()=>{
    if(!token) return;
    setLoadingShops(true);
    shopService.getShops(token)
      .then(d=>{ setShops(d.shops||[]); if(d.shops?.length>0) setSelectedShop(d.shops[0]); })
      .catch(()=>setShops([]))
      .finally(()=>setLoadingShops(false));
  },[token]);

  // Load depts
  useEffect(()=>{
    if(!selectedShop||!token){setDepts([]);setSelectedDept(null);return;}
    shopService.getDepartmentsByShop(token,selectedShop._id)
      .then(d=>{ setDepts(d.departments||[]); setSelectedDept(d.departments?.[0]||null); })
      .catch(()=>{setDepts([]);setSelectedDept(null);});
  },[selectedShop,token]);

  // Load employees
  useEffect(()=>{
    if(!selectedShop||!selectedDept||!token){setEmployees([]);return;}
    setLoading(true);
    empSvc.list(token,selectedShop._id,selectedDept._id)
      .then(d=>setEmployees(d.employees||[]))
      .catch(()=>setEmployees([]))
      .finally(()=>setLoading(false));
  },[selectedShop,selectedDept,token]);

  const filtered = useMemo(()=>{
    if(!search.trim()) return employees;
    const q=search.toLowerCase();
    return employees.filter(e=>e.fullName.toLowerCase().includes(q)||e.matricule.toLowerCase().includes(q)||e.email?.toLowerCase().includes(q));
  },[employees,search]);

  const byRole = useMemo(()=>{
    const map:Record<string,{role:RoleInfo;emps:Employee[]}> = {};
    filtered.forEach(emp=>{
      const r = emp.roleId as RoleInfo;
      const rid = typeof r==='object'?r._id:String(r);
      const lbl = typeof r==='object'?(r.label||r.name):'Unknown';
      if(!map[rid]) map[rid]={role:typeof r==='object'?r:{_id:rid,name:lbl,label:lbl},emps:[]};
      map[rid].emps.push(emp);
    });
    return Object.values(map);
  },[filtered]);

  const stats = useMemo(()=>({
    total:filtered.length, active:filtered.filter(e=>e.status==='ACTIVE').length,
    sick:filtered.filter(e=>e.status==='SICK').length, holiday:filtered.filter(e=>e.status==='HOLIDAY').length,
  }),[filtered]);

  // When modal opens for Add, load depts for selected shop
  const openAdd = async () => {
    setForm(EMPTY_FORM); setEditTarget(null); setFormMsg(null);
    // Load departments for selected shop
    if (selectedShop && token) {
      const d = await shopService.getDepartmentsByShop(token, selectedShop._id).catch(()=>({departments:[]}));
      const depts: DeptOption[] = d.departments || [];
      setModalDepts(depts);
      const firstDept = depts[0] || null;
      setModalDeptId(firstDept?._id || '');
      if (firstDept && token) {
        setLoadingRoles(true);
        const r = await roleSvc.listByDept(token, firstDept._id).catch(()=>({roles:[]}));
        const roles: RoleInfo[] = r.roles || [];
        setModalRoles(roles);
        setModalRoleId(roles[0]?._id || '');
        setLoadingRoles(false);
      }
    }
    setModal('add');
  };
  const openEdit = (e:Employee) => {
    setEditTarget(e);
    setForm({ fullName:e.fullName, email:e.email||'', phone:e.phone||'', address:e.address||'',
      birthDate:e.birthDate?e.birthDate.split('T')[0]:'', matricule:e.matricule,
      joinDate:e.joinDate?e.joinDate.split('T')[0]:'', profile:e.profile, status:e.status });
    setFormMsg(null); setModal('edit');
  };
  const closeModal = () => { setModal('none'); setEditTarget(null); setFormMsg(null); };

  // When department changes inside modal, reload roles
  const handleModalDeptChange = async (deptId: string) => {
    setModalDeptId(deptId);
    setModalRoles([]); setModalRoleId('');
    if (!deptId || !token) return;
    setLoadingRoles(true);
    try {
      const r = await roleSvc.listByDept(token, deptId);
      const roles: RoleInfo[] = r.roles || [];
      setModalRoles(roles);
      setModalRoleId(roles[0]?._id || '');
    } catch {} finally { setLoadingRoles(false); }
  };

  const handleSave = async () => {
    if(!form.fullName.trim()||!form.matricule.trim()||!form.joinDate){
      setFormMsg({type:'err',text:'Full name, matricule and join date are required'}); return;
    }
    if(!selectedShop){ setFormMsg({type:'err',text:'Select a shop first'}); return; }
    if(modal==='add' && !modalDeptId){ setFormMsg({type:'err',text:'Select a department'}); return; }
    if(modal==='add' && !modalRoleId){ setFormMsg({type:'err',text:'Select a role'}); return; }
    setSaving(true); setFormMsg(null);
    try {
      if(modal==='add'){
        const deptId = modalDeptId;
        const roleId = modalRoleId;
        const res = await empSvc.create(token!,selectedShop._id,deptId,roleId,form);
        setEmployees(p=>[...p,res.employee]);
        setFormMsg({type:'ok',text:'Employee added successfully'});
        setTimeout(closeModal,1200);
      } else if(modal==='edit'&&editTarget){
        const res = await empSvc.update(token!,editTarget._id,form);
        setEmployees(p=>p.map(e=>e._id===editTarget._id?res.employee:e));
        setFormMsg({type:'ok',text:'Employee updated successfully'});
        setTimeout(closeModal,1200);
      }
    } catch(err:any){ setFormMsg({type:'err',text:err.message}); }
    finally{ setSaving(false); }
  };

  // Promote handlers
  const openPromote = (emp:Employee) => {
    setPromoteTarget(emp);
    setPromoteMsg(null);
    const empShopIds = Array.isArray(emp.shopIds)
      ? emp.shopIds.map((s:any)=>typeof s==='object'?s._id:s)
      : [];
    setPForm({ email:emp.email||'', password:'', confirmPassword:'', shopIds:empShopIds, permissions:{...DEFAULT_PERMISSIONS} });
  };
  const closePromote = () => { setPromoteTarget(null); setPromoteMsg(null); };

 const openUserEdit = async (emp: Employee) => {
  setUserEditTarget(emp);
  setUserMsg(null);
  const empShopIds = Array.isArray(emp.shopIds)
    ? emp.shopIds.map((s:any) => typeof s==='object' ? s._id : s)
    : [];
  // Start with defaults while loading
  setUForm({ email: emp.email||'', newPassword:'', confirmPassword:'', shopIds: empShopIds, permissions:{...DEFAULT_PERMISSIONS} });
  try {
    const data = await empSvc.getUser(token!, emp._id);
    // Load real permissions and email from the actual User document
    setUForm({
      email: data.user.email || emp.email || '',
      newPassword: '',
      confirmPassword: '',
      shopIds: empShopIds,
      permissions: data.user.permissions || {...DEFAULT_PERMISSIONS},
    });
  } catch {
    // If fetch fails just keep defaults — modal is already open
  }
};
  const closeUserEdit = () => { setUserEditTarget(null); setUserMsg(null); };

  const toggleShop = (id:string) => setPForm(p=>({...p,shopIds:p.shopIds.includes(id)?p.shopIds.filter(s=>s!==id):[...p.shopIds,id]}));
  const toggleShopU = (id:string) => setUForm(p=>({...p,shopIds:p.shopIds.includes(id)?p.shopIds.filter(s=>s!==id):[...p.shopIds,id]}));
  const togglePerm = (mod:typeof MODULES[number], action:typeof ACTIONS[number]) =>
    setPForm(p=>({...p,permissions:{...p.permissions,[mod]:{...p.permissions[mod],[action]:!p.permissions[mod][action]}}}));
  const togglePermU = (mod:typeof MODULES[number], action:typeof ACTIONS[number]) =>
    setUForm(p=>({...p,permissions:{...p.permissions,[mod]:{...p.permissions[mod],[action]:!p.permissions[mod][action]}}}));

  const handlePromote = async () => {
    if(!pForm.email.trim())                     { setPromoteMsg({type:'err',text:'Email is required'}); return; }
    if(!pForm.password||pForm.password.length<6){ setPromoteMsg({type:'err',text:'Password must be at least 6 characters'}); return; }
    if(pForm.password!==pForm.confirmPassword)  { setPromoteMsg({type:'err',text:'Passwords do not match'}); return; }
    if(!promoteTarget) return;
    setPromoteSaving(true); setPromoteMsg(null);
    try {
      await empSvc.promote(token!,promoteTarget._id,{
        email:pForm.email.trim(), password:pForm.password,
        shopIds:pForm.shopIds, permissions:pForm.permissions,
      });
      setEmployees(p=>p.map(e=>e._id===promoteTarget._id?{...e,hasUserAccount:true}:e));
      setPromoteMsg({type:'ok',text:`${promoteTarget.fullName} is now a system user!`});
      setTimeout(closePromote,1500);
    } catch(err:any){ setPromoteMsg({type:'err',text:err.message}); }
    finally{ setPromoteSaving(false); }
  };

  const handleUserUpdate = async () => {
    if(!uForm.email.trim())                                             { setUserMsg({type:'err',text:'Email is required'}); return; }
    if(uForm.newPassword && uForm.newPassword.length < 6)              { setUserMsg({type:'err',text:'New password must be at least 6 characters'}); return; }
    if(uForm.newPassword && uForm.newPassword !== uForm.confirmPassword){ setUserMsg({type:'err',text:'Passwords do not match'}); return; }
    if(!userEditTarget) return;
    setUserSaving(true); setUserMsg(null);
    try {
      const payload: any = {
        email: uForm.email.trim(),
        shopIds: uForm.shopIds,
        permissions: uForm.permissions,
      };
      if(uForm.newPassword) payload.password = uForm.newPassword;
      await empSvc.updateUser(token!, userEditTarget._id, payload);
      setEmployees(p => p.map(e => e._id===userEditTarget._id ? {...e, email: uForm.email.trim()} : e));
      setUserMsg({type:'ok', text:'User account updated successfully'});
      setTimeout(closeUserEdit, 1500);
    } catch(err:any){ setUserMsg({type:'err',text:err.message}); }
    finally{ setUserSaving(false); }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

        .emp-root {
          flex:1; min-height:100vh;
          background: radial-gradient(ellipse at 15% 60%, #0d2b1e 0%, #081510 60%, #040a07 100%);
          font-family:'DM Sans',sans-serif; overflow-x:hidden; position:relative;
        }
        .emp-root::before {
          content:''; position:fixed; inset:0; z-index:0; pointer-events:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          opacity:0.5;
        }
        .emp-root > * { position:relative; z-index:1; }

        .emp-topbar {
          display:flex; align-items:center; justify-content:space-between;
          padding:1.25rem 2rem; border-bottom:1px solid rgba(180,155,100,0.08);
          background:rgba(4,10,7,0.7); backdrop-filter:blur(16px);
          position:sticky; top:0; z-index:20; flex-wrap:wrap; gap:0.75rem;
        }
        .emp-page-title { font-family:'Cormorant Garamond',serif; font-size:1.3rem; font-weight:400; color:#ede0c8; letter-spacing:0.05em; }
        .emp-page-sub   { font-size:0.63rem; color:rgba(200,180,130,0.45); letter-spacing:0.15em; text-transform:uppercase; margin-top:0.1rem; }

        .emp-add-btn {
          display:flex; align-items:center; gap:0.5rem;
          background:linear-gradient(135deg,#1b4332,#2d6a4f);
          border:1px solid rgba(180,155,100,0.25); border-radius:1px;
          padding:0.55rem 1rem; color:#ede0c8; cursor:pointer;
          font-family:'DM Sans',sans-serif; font-size:0.7rem; font-weight:500; letter-spacing:0.14em; text-transform:uppercase;
          transition:all 0.2s;
        }
        .emp-add-btn:hover { border-color:rgba(180,155,100,0.5); box-shadow:0 4px 16px rgba(27,67,50,0.4); transform:translateY(-1px); }

        .emp-inner { padding:2rem; }

        .emp-stats { display:flex; gap:1rem; margin-bottom:1.75rem; flex-wrap:wrap; }
        .emp-stat { flex:1; min-width:110px; background:rgba(255,255,255,0.02); border:1px solid rgba(180,155,100,0.08); border-radius:1px; padding:1rem 1.25rem; }
        .emp-stat-num { font-family:'Cormorant Garamond',serif; font-size:2rem; font-weight:300; color:#ede0c8; line-height:1; }
        .emp-stat-lbl { font-size:0.6rem; letter-spacing:0.18em; text-transform:uppercase; color:rgba(180,155,100,0.4); margin-top:0.3rem; }

        .emp-filters { display:flex; gap:0.75rem; margin-bottom:1.75rem; flex-wrap:wrap; align-items:center; }
        .emp-select {
          background:rgba(255,255,255,0.03); border:1px solid rgba(180,155,100,0.12); border-radius:1px;
          padding:0.55rem 0.85rem; color:#e8dcc8; font-family:'DM Sans',sans-serif; font-size:0.8rem;
          outline:none; cursor:pointer; transition:border-color 0.2s; min-width:160px;
        }
        .emp-select:focus { border-color:rgba(180,155,100,0.35); }
        .emp-select option { background:#0d1f15; }

        .emp-search-wrap { position:relative; flex:1; min-width:200px; }
        .emp-search-ico { position:absolute; left:0.75rem; top:50%; transform:translateY(-50%); color:rgba(180,155,100,0.3); pointer-events:none; }
        .emp-search {
          width:100%; background:rgba(255,255,255,0.03); border:1px solid rgba(180,155,100,0.12); border-radius:1px;
          padding:0.55rem 0.85rem 0.55rem 2.2rem; color:#e8dcc8; font-family:'DM Sans',sans-serif; font-size:0.8rem;
          outline:none; transition:border-color 0.2s;
        }
        .emp-search::placeholder { color:rgba(180,155,100,0.2); }
        .emp-search:focus { border-color:rgba(180,155,100,0.35); }

        .emp-div { height:1px; background:linear-gradient(90deg,transparent,rgba(180,155,100,0.08),transparent); margin-bottom:1.75rem; }

        .emp-role-grp { margin-bottom:2rem; }
        .emp-role-hdr { display:flex; align-items:center; gap:0.75rem; margin-bottom:1rem; }
        .emp-role-lbl { font-size:0.6rem; letter-spacing:0.2em; text-transform:uppercase; color:rgba(180,155,100,0.5); white-space:nowrap; }
        .emp-role-cnt { font-size:0.65rem; color:rgba(180,155,100,0.3); background:rgba(180,155,100,0.07); border:1px solid rgba(180,155,100,0.1); border-radius:20px; padding:0.1rem 0.55rem; }
        .emp-role-line { flex:1; height:1px; background:linear-gradient(90deg,rgba(180,155,100,0.1),transparent); }

        .emp-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:1rem; }
        .emp-card {
          background:rgba(255,255,255,0.02); border:1px solid rgba(180,155,100,0.08); border-radius:1px; padding:1.25rem;
          transition:all 0.2s;
        }
        .emp-card:hover { border-color:rgba(180,155,100,0.18); background:rgba(255,255,255,0.03); }
        .emp-card.off { opacity:0.5; }

        .emp-card-top { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:1rem; gap:0.75rem; }
        .emp-card-left { display:flex; align-items:center; gap:0.75rem; min-width:0; }
        .emp-avatar {
          width:40px; height:40px; border-radius:50%; flex-shrink:0;
          background:linear-gradient(135deg,#1b4332,#2d6a4f); border:1px solid rgba(180,155,100,0.2);
          display:flex; align-items:center; justify-content:center;
          font-size:0.72rem; font-weight:500; color:rgba(237,224,200,0.85); letter-spacing:0.04em;
        }
        .emp-name { font-size:0.88rem; font-weight:500; color:#ede0c8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .emp-mat  { font-size:0.65rem; color:rgba(180,155,100,0.4); margin-top:0.15rem; letter-spacing:0.05em; }

        .emp-card-actions { display:flex; gap:0.35rem; flex-shrink:0; }
        .emp-icon-btn {
          background:none; border:1px solid rgba(180,155,100,0.12); border-radius:1px;
          padding:0.35rem 0.45rem; color:rgba(180,155,100,0.4); cursor:pointer;
          transition:all 0.18s; display:flex; align-items:center; justify-content:center;
        }
        .emp-icon-btn:hover { border-color:rgba(180,155,100,0.35); color:rgba(180,155,100,0.85); background:rgba(180,155,100,0.05); }
        .emp-icon-btn.promote { color:rgba(100,180,240,0.5); border-color:rgba(100,180,240,0.15); }
        .emp-icon-btn.promote:hover { color:rgba(100,180,240,0.9); border-color:rgba(100,180,240,0.4); background:rgba(100,180,240,0.06); }
        .emp-icon-btn.has-user { color:rgba(80,200,130,0.6); border-color:rgba(80,200,130,0.2); cursor:default; }

        .emp-badge { display:inline-flex; align-items:center; font-size:0.6rem; letter-spacing:0.12em; text-transform:uppercase; padding:0.2rem 0.55rem; border-radius:20px; border:1px solid; }
        .emp-badge-active  { color:rgba(80,200,130,0.85);  border-color:rgba(80,200,130,0.2);   background:rgba(80,200,130,0.07); }
        .emp-badge-sick    { color:rgba(220,120,80,0.85);  border-color:rgba(220,120,80,0.2);   background:rgba(220,120,80,0.07); }
        .emp-badge-holiday { color:rgba(100,160,240,0.85); border-color:rgba(100,160,240,0.2);  background:rgba(100,160,240,0.07); }
        .emp-badge-out     { color:rgba(160,160,160,0.6);  border-color:rgba(160,160,160,0.15); background:rgba(160,160,160,0.05); }
        .emp-badge-user    { color:rgba(100,180,240,0.75); border-color:rgba(100,180,240,0.2);  background:rgba(100,180,240,0.06); }
        .emp-profile-badge { font-size:0.58rem; letter-spacing:0.1em; text-transform:uppercase; padding:0.18rem 0.5rem; border-radius:20px; color:rgba(180,155,100,0.6); border:1px solid rgba(180,155,100,0.12); background:rgba(180,155,100,0.05); }
        .emp-card-badges { display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.75rem; }

        .emp-info-grid { display:grid; grid-template-columns:1fr 1fr; gap:0.6rem; margin-top:0.75rem; }
        .emp-info-lbl { font-size:0.58rem; letter-spacing:0.15em; text-transform:uppercase; color:rgba(180,155,100,0.35); margin-bottom:0.18rem; }
        .emp-info-val { font-size:0.75rem; color:rgba(220,200,160,0.7); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

        .emp-empty { text-align:center; padding:4rem 2rem; }
        .emp-empty-title { font-family:'Cormorant Garamond',serif; font-size:1.1rem; color:rgba(237,224,200,0.4); margin-bottom:0.5rem; }
        .emp-empty-sub { font-size:0.72rem; color:rgba(180,155,100,0.3); letter-spacing:0.05em; }

        .emp-spin { display:inline-block; width:20px; height:20px; border-radius:50%; border:1.5px solid rgba(180,155,100,0.15); border-top-color:rgba(180,155,100,0.6); animation:emp-rot 0.65s linear infinite; }
        @keyframes emp-rot { to { transform:rotate(360deg); } }

        /* ── Modals ── */
        .emp-overlay {
          position:fixed; inset:0; z-index:100;
          background:rgba(0,0,0,0.75); backdrop-filter:blur(4px);
          display:flex; align-items:center; justify-content:center; padding:1.5rem;
        }
        .emp-modal {
          width:100%; max-width:540px; max-height:90vh; overflow-y:auto;
          background:linear-gradient(160deg,#0d2116 0%,#081510 100%);
          border:1px solid rgba(180,155,100,0.15); border-radius:1px;
          padding:2rem; animation:emp-rise 0.25s ease both;
          scrollbar-width:thin; scrollbar-color:rgba(180,155,100,0.15) transparent;
        }
        @keyframes emp-rise { from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:none;} }

        .emp-modal-hdr { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:1.75rem; gap:1rem; }
        .emp-modal-title { font-family:'Cormorant Garamond',serif; font-size:1.25rem; font-weight:300; color:#ede0c8; }
        .emp-modal-sub   { font-size:0.65rem; color:rgba(180,155,100,0.4); margin-top:0.2rem; }
        .emp-modal-close { background:none; border:1px solid rgba(180,155,100,0.12); border-radius:1px; padding:0.35rem; color:rgba(180,155,100,0.4); cursor:pointer; transition:all 0.18s; display:flex; flex-shrink:0; }
        .emp-modal-close:hover { border-color:rgba(180,155,100,0.35); color:rgba(180,155,100,0.85); }

        .emp-form-grid { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
        .emp-form-full { grid-column:1/-1; }
        .emp-form-div  { height:1px; background:linear-gradient(90deg,transparent,rgba(180,155,100,0.08),transparent); margin:0.25rem 0; grid-column:1/-1; }
        .emp-section-title { font-size:0.58rem; letter-spacing:0.2em; text-transform:uppercase; color:rgba(180,155,100,0.35); grid-column:1/-1; padding-top:0.25rem; }

        .emp-field { display:flex; flex-direction:column; gap:0.4rem; }
        .emp-field-lbl { font-size:0.6rem; letter-spacing:0.18em; text-transform:uppercase; color:rgba(220,200,160,0.5); }
        .emp-field-input, .emp-field-select {
          background:rgba(255,255,255,0.03); border:1px solid rgba(180,155,100,0.12); border-radius:1px;
          padding:0.65rem 0.85rem; color:#e8dcc8; font-family:'DM Sans',sans-serif; font-size:0.82rem;
          outline:none; transition:border-color 0.2s; width:100%;
        }
        .emp-field-input::placeholder { color:rgba(180,155,100,0.2); }
        .emp-field-input:focus,.emp-field-select:focus { border-color:rgba(180,155,100,0.35); background:rgba(255,255,255,0.05); }
        .emp-field-select option { background:#0d1f15; }

        /* Shop checkboxes */
        .emp-shop-list { display:flex; flex-direction:column; gap:0.5rem; }
        .emp-shop-row {
          display:flex; align-items:center; gap:0.6rem;
          padding:0.55rem 0.85rem; border:1px solid rgba(180,155,100,0.1); border-radius:1px;
          cursor:pointer; transition:all 0.18s; background:rgba(255,255,255,0.02);
        }
        .emp-shop-row:hover { border-color:rgba(180,155,100,0.25); }
        .emp-shop-row.on { border-color:rgba(180,155,100,0.3); background:rgba(180,155,100,0.05); }
        .emp-chk-box {
          width:14px; height:14px; border-radius:2px; border:1px solid rgba(180,155,100,0.25);
          background:transparent; flex-shrink:0; transition:all 0.18s;
          display:flex; align-items:center; justify-content:center;
        }
        .emp-shop-row.on .emp-chk-box { background:rgba(27,67,50,0.8); border-color:rgba(180,155,100,0.5); }
        .emp-shop-name { font-size:0.8rem; color:rgba(220,200,160,0.75); }
        .emp-shop-city { font-size:0.65rem; color:rgba(180,155,100,0.4); margin-left:auto; }

        /* Permissions table */
        .emp-perm-tbl { width:100%; border-collapse:collapse; }
        .emp-perm-tbl th { font-size:0.58rem; letter-spacing:0.15em; text-transform:uppercase; color:rgba(180,155,100,0.4); padding:0.3rem 0.5rem; text-align:center; font-weight:400; }
        .emp-perm-tbl th:first-child { text-align:left; }
        .emp-perm-tbl td { padding:0.35rem 0.5rem; border-top:1px solid rgba(180,155,100,0.05); }
        .emp-perm-mod { font-size:0.72rem; color:rgba(220,200,160,0.6); text-transform:capitalize; }
        .emp-perm-tog {
          width:18px; height:18px; border-radius:2px; cursor:pointer;
          border:1px solid rgba(180,155,100,0.2); background:transparent;
          display:flex; align-items:center; justify-content:center; margin:0 auto;
          transition:all 0.18s;
        }
        .emp-perm-tog.on { background:rgba(27,67,50,0.9); border-color:rgba(80,200,130,0.4); }
        .emp-perm-tog svg { display:none; }
        .emp-perm-tog.on svg { display:block; }

        .emp-form-actions { display:flex; align-items:center; justify-content:flex-end; gap:0.75rem; margin-top:1.5rem; }
        .emp-cancel-btn {
          background:none; border:1px solid rgba(180,155,100,0.12); border-radius:1px;
          padding:0.6rem 1.1rem; color:rgba(180,155,100,0.5); cursor:pointer;
          font-family:'DM Sans',sans-serif; font-size:0.72rem; letter-spacing:0.12em; text-transform:uppercase; transition:all 0.18s;
        }
        .emp-cancel-btn:hover { border-color:rgba(180,155,100,0.3); color:rgba(180,155,100,0.85); }
        .emp-save-btn {
          display:flex; align-items:center; gap:0.5rem;
          background:linear-gradient(135deg,#1b4332,#2d6a4f);
          border:1px solid rgba(180,155,100,0.25); border-radius:1px;
          padding:0.6rem 1.25rem; color:#ede0c8; cursor:pointer;
          font-family:'DM Sans',sans-serif; font-size:0.72rem; font-weight:500; letter-spacing:0.15em; text-transform:uppercase; transition:all 0.2s;
        }
        .emp-save-btn:hover:not(:disabled) { border-color:rgba(180,155,100,0.5); box-shadow:0 4px 16px rgba(27,67,50,0.4); }
        .emp-save-btn:disabled { opacity:0.45; cursor:not-allowed; }
        .emp-promote-btn {
          display:flex; align-items:center; gap:0.5rem;
          background:linear-gradient(135deg,#0f2d4a,#1a4a6e);
          border:1px solid rgba(100,180,240,0.25); border-radius:1px;
          padding:0.6rem 1.25rem; color:#c8e0f4; cursor:pointer;
          font-family:'DM Sans',sans-serif; font-size:0.72rem; font-weight:500; letter-spacing:0.15em; text-transform:uppercase; transition:all 0.2s;
        }
        .emp-promote-btn:hover:not(:disabled) { border-color:rgba(100,180,240,0.5); box-shadow:0 4px 16px rgba(26,74,110,0.4); }
        .emp-promote-btn:disabled { opacity:0.45; cursor:not-allowed; }

        .emp-msg { padding:0.65rem 0.85rem; border-radius:1px; font-size:0.75rem; margin-bottom:1rem; border:1px solid; }
        .emp-msg.ok  { color:rgba(80,200,130,0.85); border-color:rgba(80,200,130,0.2); background:rgba(80,200,130,0.06); }
        .emp-msg.err { color:#e07070; border-color:rgba(220,80,80,0.2); background:rgba(220,80,80,0.06); }
        .emp-info-banner {
          background:rgba(100,160,240,0.05); border:1px solid rgba(100,160,240,0.15); border-radius:1px;
          padding:0.75rem 1rem; font-size:0.73rem; color:rgba(180,210,240,0.65);
          margin-bottom:1.25rem; grid-column:1/-1; line-height:1.5;
        }
      `}</style>

      {/* ── Add/Edit Modal ──────────────────────────────── */}
      {modal !== 'none' && (
        <div className="emp-overlay" onClick={e=>e.target===e.currentTarget&&closeModal()}>
          <div className="emp-modal">
            <div className="emp-modal-hdr">
              <div>
                <div className="emp-modal-title">{modal==='add'?'Add Employee':'Edit Employee'}</div>
                {modal==='edit'&&<div className="emp-modal-sub">{editTarget?.fullName}</div>}
              </div>
              <button className="emp-modal-close" onClick={closeModal}><CloseIco/></button>
            </div>
            {formMsg && <div className={`emp-msg ${formMsg.type}`}>{formMsg.text}</div>}
            <div className="emp-form-grid">
              <div className="emp-section-title">Personal Information</div>
              <div className="emp-field emp-form-full">
                <label className="emp-field-lbl">Full Name *</label>
                <input className="emp-field-input" placeholder="e.g. Karim Bensaid" value={form.fullName} onChange={e=>setForm(p=>({...p,fullName:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Email</label>
                <input className="emp-field-input" type="email" placeholder="email@example.com" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Phone</label>
                <input className="emp-field-input" placeholder="055 000 0000" value={form.phone} onChange={e=>setForm(p=>({...p,phone:e.target.value}))}/>
              </div>
              <div className="emp-field emp-form-full">
                <label className="emp-field-lbl">Address</label>
                <input className="emp-field-input" placeholder="Street, City" value={form.address} onChange={e=>setForm(p=>({...p,address:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Birth Date</label>
                <input className="emp-field-input" type="date" value={form.birthDate} onChange={e=>setForm(p=>({...p,birthDate:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Join Date *</label>
                <input className="emp-field-input" type="date" value={form.joinDate} onChange={e=>setForm(p=>({...p,joinDate:e.target.value}))}/>
              </div>
              <div className="emp-form-div"/>
              <div className="emp-section-title">Work Information</div>
              <div className="emp-field">
                <label className="emp-field-lbl">Matricule *</label>
                <input className="emp-field-input" placeholder="EMP-001" value={form.matricule} onChange={e=>setForm(p=>({...p,matricule:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Profile</label>
                <select className="emp-field-select" value={form.profile} onChange={e=>setForm(p=>({...p,profile:e.target.value as any}))}>
                  <option value="STUDENT">Student</option>
                  <option value="GRADUATED">Graduated</option>
                  <option value="RECEPTIONIST">Receptionist</option>
                </select>
              </div>
              {modal==='add' && (
                <>
                  <div className="emp-field">
                    <label className="emp-field-lbl">Department *</label>
                    <select className="emp-field-select" value={modalDeptId} onChange={e=>handleModalDeptChange(e.target.value)}>
                      {modalDepts.length===0
                        ? <option value="">No departments</option>
                        : modalDepts.map(d=><option key={d._id} value={d._id}>{d.name}</option>)
                      }
                    </select>
                  </div>
                  <div className="emp-field">
                    <label className="emp-field-lbl">Role *</label>
                    <select className="emp-field-select" value={modalRoleId} onChange={e=>setModalRoleId(e.target.value)} disabled={loadingRoles||modalRoles.length===0}>
                      {loadingRoles
                        ? <option>Loading…</option>
                        : modalRoles.length===0
                          ? <option value="">No roles for this department</option>
                          : modalRoles.map(r=><option key={r._id} value={r._id}>{r.label || r.name}</option>)
                      }
                    </select>
                  </div>
                </>
              )}
              <div className="emp-field emp-form-full">
                <label className="emp-field-lbl">Status</label>
                <select className="emp-field-select" value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value as any}))}>
                  <option value="ACTIVE">Active</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="HOLIDAY">Holiday</option>
                  <option value="OUT">Out of Company</option>
                </select>
              </div>
            </div>
            <div className="emp-form-actions">
              <button className="emp-cancel-btn" onClick={closeModal}>Cancel</button>
              <button className="emp-save-btn" onClick={handleSave} disabled={saving}>
                {saving?<span className="emp-spin" style={{width:13,height:13}}/>:<SaveIco/>}
                {saving?'Saving…':'Save Employee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Promote Modal ──────────────────────────────── */}
      {promoteTarget && (
        <div className="emp-overlay" onClick={e=>e.target===e.currentTarget&&closePromote()}>
          <div className="emp-modal">
            <div className="emp-modal-hdr">
              <div>
                <div className="emp-modal-title">Promote to System User</div>
                <div className="emp-modal-sub">{promoteTarget.fullName} · {promoteTarget.matricule}</div>
              </div>
              <button className="emp-modal-close" onClick={closePromote}><CloseIco/></button>
            </div>
            {promoteMsg && <div className={`emp-msg ${promoteMsg.type}`}>{promoteMsg.text}</div>}
            <div className="emp-form-grid">
              <div className="emp-info-banner">
                This will create a login account for this employee. They will be able to sign into the platform with the permissions you configure below.
              </div>
              <div className="emp-section-title">Login Credentials</div>
              <div className="emp-field emp-form-full">
                <label className="emp-field-lbl">Email Address *</label>
                <input className="emp-field-input" type="email" placeholder="user@leprintemps.com"
                  value={pForm.email} onChange={e=>setPForm(p=>({...p,email:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Password * (min. 6 chars)</label>
                <input className="emp-field-input" type="password" placeholder="••••••••"
                  value={pForm.password} onChange={e=>setPForm(p=>({...p,password:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Confirm Password *</label>
                <input className="emp-field-input" type="password" placeholder="••••••••"
                  value={pForm.confirmPassword} onChange={e=>setPForm(p=>({...p,confirmPassword:e.target.value}))}/>
              </div>
              <div className="emp-form-div"/>
              <div className="emp-section-title">Shop Access — leave all unchecked for full access (Boss)</div>
              <div className="emp-field emp-form-full">
                <div className="emp-shop-list">
                  {shops.map(shop=>(
                    <div key={shop._id} className={`emp-shop-row ${pForm.shopIds.includes(shop._id)?'on':''}`} onClick={()=>toggleShop(shop._id)}>
                      <div className="emp-chk-box">{pForm.shopIds.includes(shop._id)&&<CheckIco/>}</div>
                      <span className="emp-shop-name">{shop.name}</span>
                      <span className="emp-shop-city">{shop.city}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="emp-form-div"/>
              <div className="emp-section-title">Permissions</div>
              <div className="emp-field emp-form-full">
                <table className="emp-perm-tbl">
                  <thead>
                    <tr>
                      <th>Module</th>
                      {ACTIONS.map(a=><th key={a}>{a}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {MODULES.map(mod=>(
                      <tr key={mod}>
                        <td><span className="emp-perm-mod">{mod}</span></td>
                        {ACTIONS.map(action=>(
                          <td key={action}>
                            <div className={`emp-perm-tog ${pForm.permissions[mod][action]?'on':''}`} onClick={()=>togglePerm(mod,action)}>
                              <CheckIco/>
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="emp-form-actions">
              <button className="emp-cancel-btn" onClick={closePromote}>Cancel</button>
              <button className="emp-promote-btn" onClick={handlePromote} disabled={promoteSaving}>
                {promoteSaving?<span className="emp-spin" style={{width:13,height:13}}/>:<PromoteIco/>}
                {promoteSaving?'Creating account…':'Create User Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page ──────────────────────────────────────── */}
      <div className="emp-root">
        <div className="emp-topbar">
          <div>
            <div className="emp-page-title">Employees</div>
            <div className="emp-page-sub">
              {selectedShop?`${selectedShop.name}${selectedDept?` · ${selectedDept.name}`:''}` :'Select a shop and department'}
            </div>
          </div>
          {canCreate&&selectedShop&&selectedDept&&(
            <button className="emp-add-btn" onClick={openAdd}><PlusIco/> Add Employee</button>
          )}
        </div>

        <div className="emp-inner">
          <div className="emp-stats">
            <div className="emp-stat"><div className="emp-stat-num">{stats.total}</div><div className="emp-stat-lbl">Total</div></div>
            <div className="emp-stat"><div className="emp-stat-num">{stats.active}</div><div className="emp-stat-lbl">Active</div></div>
            <div className="emp-stat"><div className="emp-stat-num">{stats.sick}</div><div className="emp-stat-lbl">Sick Leave</div></div>
            <div className="emp-stat"><div className="emp-stat-num">{stats.holiday}</div><div className="emp-stat-lbl">Holiday</div></div>
          </div>

          <div className="emp-filters">
            {loadingShops?<span className="emp-spin"/>:(
              <select className="emp-select" value={selectedShop?._id||''} onChange={e=>setSelectedShop(shops.find(s=>s._id===e.target.value)||null)}>
                {shops.map(s=><option key={s._id} value={s._id}>{s.name} — {s.city}</option>)}
              </select>
            )}
            <select className="emp-select" value={selectedDept?._id||''} onChange={e=>setSelectedDept(depts.find(d=>d._id===e.target.value)||null)} disabled={depts.length===0}>
              {depts.length===0?<option>No departments</option>:depts.map(d=><option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
            <div className="emp-search-wrap">
              <span className="emp-search-ico"><SearchIco/></span>
              <input className="emp-search" placeholder="Search by name, matricule or email…" value={search} onChange={e=>setSearch(e.target.value)}/>
            </div>
          </div>

          <div className="emp-div"/>

          {!selectedShop||!selectedDept?(
            <div className="emp-empty">
              <div className="emp-empty-title">Select a shop and department</div>
              <div className="emp-empty-sub">Use the filters above to load employees</div>
            </div>
          ):loading?(
            <div className="emp-empty">
              <span className="emp-spin" style={{width:24,height:24}}/>
              <div className="emp-empty-sub" style={{marginTop:'1rem'}}>Loading employees…</div>
            </div>
          ):filtered.length===0?(
            <div className="emp-empty">
              <div className="emp-empty-title">{search?'No results found':'No employees found'}</div>
              <div className="emp-empty-sub">{search?`No employees matching "${search}"`:'No active employees in this department'}</div>
            </div>
          ):(
            byRole.map(({role,emps})=>(
              <div key={role._id} className="emp-role-grp">
                <div className="emp-role-hdr">
                  <span className="emp-role-lbl">{role.label||role.name}</span>
                  <span className="emp-role-cnt">{emps.length}</span>
                  <div className="emp-role-line"/>
                </div>
                <div className="emp-grid">
                  {emps.map(emp=>(
                    <div key={emp._id} className={`emp-card ${emp.status==='OUT'?'off':''}`}>
                      <div className="emp-card-top">
                        <div className="emp-card-left">
                          <div className="emp-avatar">{getInitials(emp.fullName)}</div>
                          <div style={{minWidth:0}}>
                            <div className="emp-name">{emp.fullName}</div>
                            <div className="emp-mat">{emp.matricule}</div>
                          </div>
                        </div>
                        <div className="emp-card-actions">
                          {isBoss&&(
                            emp.hasUserAccount
                              ? <button className="emp-icon-btn has-user" title="Edit user account" onClick={()=>openUserEdit(emp)}><UserIco/></button>
                              : <button className="emp-icon-btn promote" onClick={()=>openPromote(emp)} title="Promote to system user"><PromoteIco/></button>
                          )}
                          {canEdit&&<button className="emp-icon-btn" onClick={()=>openEdit(emp)} title="Edit"><EditIco/></button>}
                        </div>
                      </div>
                      <div className="emp-card-badges">
                        <span className={`emp-badge ${STATUS_COLORS[emp.status]}`}>{STATUS_LABELS[emp.status]}</span>
                        <span className="emp-profile-badge">{PROFILE_LABELS[emp.profile]}</span>
                        {emp.hasUserAccount&&<span className="emp-badge emp-badge-user">System User</span>}
                      </div>
                      <div className="emp-info-grid">
                        <div><div className="emp-info-lbl">Email</div><div className="emp-info-val">{emp.email||'—'}</div></div>
                        <div><div className="emp-info-lbl">Phone</div><div className="emp-info-val">{emp.phone||'—'}</div></div>
                        <div><div className="emp-info-lbl">Join Date</div><div className="emp-info-val">{fmtDate(emp.joinDate)}</div></div>
                        <div><div className="emp-info-lbl">Birth Date</div><div className="emp-info-val">{emp.birthDate?fmtDate(emp.birthDate):'—'}</div></div>
                        {emp.address&&<div style={{gridColumn:'1/-1'}}><div className="emp-info-lbl">Address</div><div className="emp-info-val">{emp.address}</div></div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      {/* ── Edit User Modal ─────────────────────────────── */}
      {userEditTarget && (
        <div className="emp-overlay" onClick={e=>e.target===e.currentTarget&&closeUserEdit()}>
          <div className="emp-modal">
            <div className="emp-modal-hdr">
              <div>
                <div className="emp-modal-title">Edit User Account</div>
                <div className="emp-modal-sub">{userEditTarget.fullName} · {userEditTarget.matricule}</div>
              </div>
              <button className="emp-modal-close" onClick={closeUserEdit}><CloseIco/></button>
            </div>
            {userMsg && <div className={`emp-msg ${userMsg.type}`}>{userMsg.text}</div>}
            <div className="emp-form-grid">
              <div className="emp-info-banner" style={{background:'rgba(90,140,210,0.06)',borderColor:'rgba(90,140,210,0.18)',color:'rgba(140,180,230,0.8)'}}>
                Update login credentials or access rights. Leave the password fields empty to keep the current password.
              </div>

              <div className="emp-section-title">Login Credentials</div>
              <div className="emp-field emp-form-full">
                <label className="emp-field-lbl">Email Address *</label>
                <input className="emp-field-input" type="email" placeholder="user@leprintemps.com"
                  value={uForm.email} onChange={e=>setUForm(p=>({...p,email:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">New Password <span style={{opacity:0.5,fontWeight:400}}>(leave empty to keep current)</span></label>
                <input className="emp-field-input" type="password" placeholder="••••••••"
                  value={uForm.newPassword} onChange={e=>setUForm(p=>({...p,newPassword:e.target.value}))}/>
              </div>
              <div className="emp-field">
                <label className="emp-field-lbl">Confirm New Password</label>
                <input className="emp-field-input" type="password" placeholder="••••••••"
                  value={uForm.confirmPassword} onChange={e=>setUForm(p=>({...p,confirmPassword:e.target.value}))}/>
              </div>

              <div className="emp-form-div"/>
              <div className="emp-section-title">Shop Access — leave all unchecked for full access (Boss)</div>
              <div className="emp-field emp-form-full">
                <div className="emp-shop-list">
                  {shops.map(shop=>(
                    <div key={shop._id} className={`emp-shop-row ${uForm.shopIds.includes(shop._id)?'on':''}`} onClick={()=>toggleShopU(shop._id)}>
                      <div className="emp-chk-box">{uForm.shopIds.includes(shop._id)&&<CheckIco/>}</div>
                      <span className="emp-shop-name">{shop.name}</span>
                      <span className="emp-shop-city">{shop.city}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="emp-form-div"/>
              <div className="emp-section-title">Permissions</div>
              <div className="emp-field emp-form-full">
                <table className="emp-perm-tbl">
                  <thead>
                    <tr>
                      <th>Module</th>
                      {ACTIONS.map(a=><th key={a}>{a}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {MODULES.map(mod=>(
                      <tr key={mod}>
                        <td><span className="emp-perm-mod">{mod}</span></td>
                        {ACTIONS.map(action=>(
                          <td key={action}>
                            <div className={`emp-perm-tog ${uForm.permissions[mod][action]?'on':''}`} onClick={()=>togglePermU(mod,action)}>
                              <CheckIco/>
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="emp-form-actions">
              <button className="emp-cancel-btn" onClick={closeUserEdit}>Cancel</button>
              <button className="emp-promote-btn" onClick={handleUserUpdate} disabled={userSaving}
                style={{background:'linear-gradient(135deg,rgba(50,100,180,0.3),rgba(60,120,200,0.4))',borderColor:'rgba(90,140,210,0.35)'}}>
                {userSaving?<span className="emp-spin" style={{width:13,height:13}}/>:<SaveIco/>}
                {userSaving?'Saving…':'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}