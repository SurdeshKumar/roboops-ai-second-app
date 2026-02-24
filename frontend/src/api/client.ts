const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken(): string | null {
  return localStorage.getItem('roboops_token');
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('Network error. Please check your connection.', 0);
  }

  if (res.status === 401) {
    localStorage.removeItem('roboops_token');
    localStorage.removeItem('roboops_user');
    window.location.href = '/login';
    throw new ApiError('Session expired. Please log in again.', 401);
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    let msg: string;
    if (Array.isArray(err.detail)) {
      msg = err.detail
        .map((d: { field?: string; message?: string; msg?: string }) =>
          d.message || d.msg || JSON.stringify(d)
        )
        .join(', ');
    } else {
      msg = err.detail || JSON.stringify(err);
    }
    throw new ApiError(msg, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const authApi = {
  login: (email: string, password: string) =>
    api<{ access_token: string; user: User }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (data: { email: string; password: string; full_name: string; role?: string }) =>
    api<{ access_token: string; user: User }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const robotsApi = {
  list: (params?: { status?: string; zone?: string }) => {
    const q = new URLSearchParams(params as Record<string, string>).toString();
    return api<Robot[]>(`/api/v1/robots${q ? `?${q}` : ''}`);
  },
  get: (id: number) => api<Robot>(`/api/v1/robots/${id}`),
  create: (data: { name: string; robot_id: string; model?: string; zone?: string }) =>
    api<Robot>('/api/v1/robots', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { name?: string; model?: string; status?: string; zone?: string }) =>
    api<Robot>(`/api/v1/robots/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addTelemetry: (robotId: number, data: TelemetryPayload) =>
    api<TelemetryRecord>(`/api/v1/robots/${robotId}/telemetry`, {
      method: 'POST',
      body: JSON.stringify({ ...data, robot_id: robotId }),
    }),
};

export const alertsApi = {
  list: (params?: { acknowledged?: boolean; limit?: number }) => {
    const q = new URLSearchParams(
      params as Record<string, string>
    ).toString();
    return api<Alert[]>(`/api/v1/alerts${q ? `?${q}` : ''}`);
  },
  acknowledge: (alertId: number) =>
    api<{ ok: boolean }>(`/api/v1/alerts/${alertId}/acknowledge`, {
      method: 'POST',
    }),
};

export const dashboardApi = {
  stats: () => api<DashboardStats>('/api/v1/dashboard/stats'),
};

export const predictApi = {
  risk: (data: PredictRiskRequest) =>
    api<PredictRiskResponse>('/api/predict-risk', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ---------- Types ----------
export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: number;
  created_at?: string;
}

export interface Robot {
  id: number;
  name: string;
  robot_id: string;
  model?: string;
  status: string;
  zone?: string;
  created_at?: string;
  risk_score?: number;
  anomaly_score?: number;
  latest_telemetry?: {
    battery_level?: number;
    temperature?: number;
    motor_hours?: number;
    distance_traveled_km?: number;
    error_count_24h?: number;
    recorded_at?: string;
  };
}

export interface TelemetryPayload {
  battery_level?: number;
  temperature?: number;
  motor_hours?: number;
  distance_traveled_km?: number;
  error_count_24h?: number;
}

export interface TelemetryRecord {
  id: number;
  robot_id: number;
  battery_level?: number;
  temperature?: number;
  motor_hours?: number;
  distance_traveled_km?: number;
  error_count_24h?: number;
  recorded_at?: string;
}

export interface Alert {
  id: number;
  robot_id: number;
  robot_name?: string;
  robot_robot_id?: string;
  anomaly_score: number;
  risk_score: number;
  message?: string;
  severity: string;
  acknowledged: boolean;
  created_at?: string;
}

export interface DashboardStats {
  total_robots: number;
  active_robots: number;
  high_risk_count: number;
  alerts_unacknowledged: number;
  fleet_health_score: number;
}

export interface PredictRiskRequest {
  battery_level?: number;
  temperature?: number;
  motor_hours?: number;
  distance_traveled_km?: number;
  error_count_24h?: number;
  robot_id?: string;
}

export interface PredictRiskResponse {
  risk_score: number;
  anomaly_score: number;
  severity: string;
  message: string;
  risk_factors: string[];
}
