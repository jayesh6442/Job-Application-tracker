const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

function getToken() {
  if (typeof window !== "undefined") {
    return localStorage.getItem("accessToken");
  }
  return null;
}

async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.headers) {
    const extraHeaders = options.headers as Record<string, string>;
    Object.keys(extraHeaders).forEach((key) => {
      headers[key] = extraHeaders[key];
    });
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Request failed");
  }

  return response.json();
}

// Applications API
export const applicationsApi = {
  getAll: (params?: { status?: string; page?: number; limit?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append("status", params.status);
    if (params?.page) queryParams.append("page", params.page.toString());
    if (params?.limit) queryParams.append("limit", params.limit.toString());

    return fetchWithAuth(`/api/applications?${queryParams.toString()}`);
  },

  getById: (id: string) => fetchWithAuth(`/api/applications/${id}`),

  create: (data: {
    company: string;
    position: string;
    location?: string;
    status?: string;
    url?: string;
    salary?: string;
    notes?: string;
  }) =>
    fetchWithAuth("/api/applications", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: Partial<{
      company: string;
      position: string;
      location: string;
      status: string;
      url: string;
      salary: string;
      notes: string;
    }>,
  ) =>
    fetchWithAuth(`/api/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchWithAuth(`/api/applications/${id}`, { method: "DELETE" }),

  getStats: () => fetchWithAuth("/api/applications/stats"),
};

// Interviews API
export const interviewsApi = {
  getUpcoming: (days?: number) => {
    const params = days ? `?days=${days}` : "";
    return fetchWithAuth(`/api/interviews/upcoming${params}`);
  },

  getByApplication: (applicationId: string) =>
    fetchWithAuth(`/api/applications/${applicationId}/interviews`),

  create: (
    applicationId: string,
    data: {
      type: string;
      scheduledAt: string;
      duration?: number;
      location?: string;
      notes?: string;
      interviewerName?: string;
    },
  ) =>
    fetchWithAuth(`/api/applications/${applicationId}/interviews`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: Partial<{
      type: string;
      scheduledAt: string;
      duration: number;
      location: string;
      notes: string;
      status: string;
    }>,
  ) =>
    fetchWithAuth(`/api/interviews/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchWithAuth(`/api/interviews/${id}`, { method: "DELETE" }),
};

// Contacts API
export const contactsApi = {
  getByApplication: (applicationId: string) =>
    fetchWithAuth(`/api/applications/${applicationId}/contacts`),

  create: (
    applicationId: string,
    data: {
      name: string;
      role?: string;
      email?: string;
      phone?: string;
      notes?: string;
    },
  ) =>
    fetchWithAuth(`/api/applications/${applicationId}/contacts`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (
    applicationId: string,
    contactId: string,
    data: Partial<{
      name: string;
      role: string;
      email: string;
      phone: string;
      notes: string;
    }>,
  ) =>
    fetchWithAuth(`/api/applications/${applicationId}/contacts/${contactId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (applicationId: string, contactId: string) =>
    fetchWithAuth(`/api/applications/${applicationId}/contacts/${contactId}`, {
      method: "DELETE",
    }),
};

// Reminders API
export const remindersApi = {
  getAll: (params?: { applicationId?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.applicationId)
      queryParams.append("applicationId", params.applicationId);
    return fetchWithAuth(`/api/reminders?${queryParams.toString()}`);
  },

  create: (
    applicationId: string,
    data: {
      reminderDate: string;
      message: string;
    },
  ) =>
    fetchWithAuth(`/api/applications/${applicationId}/reminders`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: Partial<{
      reminderDate: string;
      message: string;
      isSent: boolean;
    }>,
  ) =>
    fetchWithAuth(`/api/reminders/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchWithAuth(`/api/reminders/${id}`, { method: "DELETE" }),
};

// Analytics API
export const analyticsApi = {
  getStats: () => fetchWithAuth("/api/analytics/stats"),
  getResponseRate: () => fetchWithAuth("/api/analytics/response-rate"),
  getFunnel: () => fetchWithAuth("/api/analytics/funnel"),
  getTimeline: (params?: { months?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.months) queryParams.append("months", params.months.toString());
    return fetchWithAuth(`/api/analytics/timeline?${queryParams.toString()}`);
  },
};

// Email Accounts API
export const emailAccountsApi = {
  create: () => fetchWithAuth("/api/email-accounts", { method: "POST" }),
  getMyAccount: () => fetchWithAuth("/api/email-accounts/me"),
  updateStatus: (isActive: boolean) =>
    fetchWithAuth("/api/email-accounts/status", {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  delete: () => fetchWithAuth("/api/email-accounts", { method: "DELETE" }),
  getParsedEmails: (params?: { status?: string; limit?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append("status", params.status);
    if (params?.limit) queryParams.append("limit", params.limit.toString());
    return fetchWithAuth(
      `/api/email-accounts/parsed-emails?${queryParams.toString()}`,
    );
  },
  processParsedEmail: (
    id: string,
    action: "create" | "ignore",
    applicationData?: any,
  ) =>
    fetchWithAuth(`/api/email-accounts/parsed-emails/${id}/process`, {
      method: "POST",
      body: JSON.stringify({ action, applicationData }),
    }),
};
