import api from './api';

export const getDashboardStats = async (
  filter: { doctorId?: string; month?: number; year?: number } = {},
  userFilter: { gender?: string } = {}
) => {
  // filter: { doctorId?: string, month?: number, year?: number }
  // userFilter: { gender?: string }
  const params = new URLSearchParams();
  if (filter.doctorId) params.append('doctorId', filter.doctorId);
  if (typeof filter.month === 'number') params.append('month', filter.month.toString()); // Send as-is, backend handles conversion
  if (typeof filter.year === 'number') params.append('year', filter.year.toString());
  if (userFilter.gender) params.append('gender', userFilter.gender);

  const qs = params.toString();
  const url = '/admin/dashboard/stats' + (qs ? `?${qs}` : '');
  const response = await api.get(url);
  return response.data;
};

export const getRecentUsers = async () => {
  const response = await api.get('/admin/dashboard/recent-users');
  return response.data;
};

export const getAllDoctors = async () => {
  const response = await api.get('/users/doctors');
  return response.data.doctors;
};

export const getReportData = async (range: string = 'all') => {
  const response = await api.get(`/admin/reports/data?range=${range}`);
  return response.data;
};
