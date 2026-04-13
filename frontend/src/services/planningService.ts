const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const h = (token: string) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
});

export const shopService = {
  async getShops(token: string) {
    const res = await fetch(`${API}/shops`, { headers: h(token), credentials: 'include' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to get shops');
    return data;
  },

  async getDepartmentsByShop(token: string, shopId: string) {
    const res = await fetch(`${API}/departments/shop/${shopId}`, { headers: h(token), credentials: 'include' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to get departments');
    return data;
  },
};

export const planningService = {
  async getEmployeesByShopAndDepartment(token: string, shopId: string, departmentId: string) {
    const res = await fetch(`${API}/employees/shop/${shopId}/department/${departmentId}`, {
      headers: h(token), credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to get employees');
    return data;
  },

  async getPlanningByDate(token: string, shopId: string, departmentId: string, date: string) {
    const res = await fetch(`${API}/planning/${shopId}/${departmentId}/${date}`, {
      headers: h(token), credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to get planning');
    return data;
  },

  async createPlanning(token: string, payload: any) {
    const res = await fetch(`${API}/planning`, {
      method: 'POST', headers: h(token), credentials: 'include',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create planning');
    return data;
  },

  async updatePlanning(token: string, payload: any) {
    const res = await fetch(`${API}/planning`, {
      method: 'PUT', headers: h(token), credentials: 'include',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update planning');
    return data;
  },
};