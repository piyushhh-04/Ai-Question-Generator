const getToken = () => localStorage.getItem('token');

export async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() && { Authorization: `Bearer ${getToken()}` }),
      ...options.headers
    }
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || data?.message || 'Request failed');
  return data ?? {};
}
