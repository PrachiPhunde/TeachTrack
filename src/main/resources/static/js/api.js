// api.js
// Single place for ALL backend calls

const API_BASE = "/api";

async function apiRequest(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }

  const contentType = res.headers.get("Content-Type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return res.text();
}

/* ========== AUTH ========== */

async function apiLogin(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

async function apiRegister(name, email, password, role) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, role })
  });
}

async function apiGetUserById(id) {
  return apiRequest(`/auth/me/${id}`);
}

/* ========== SUBJECTS ========== */

async function apiGetSubjects(userId) {
  return apiRequest(`/subjects?userId=${userId}`);
}

async function apiCreateSubject(userId, payload) {
  return apiRequest(`/subjects?userId=${userId}`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function apiDeleteSubject(userId, subjectId) {
  return apiRequest(`/subjects/${subjectId}?userId=${userId}`, {
    method: "DELETE"
  });
}

/* ========== TOPICS ========== */

async function apiGetTopics(userId) {
  return apiRequest(`/topics?userId=${userId}`);
}

async function apiGetTopicsForSubject(userId, subjectId) {
  return apiRequest(`/topics/subject/${subjectId}?userId=${userId}`);
}

async function apiCreateTopic(userId, subjectId, payload) {
  return apiRequest(`/topics/subject/${subjectId}?userId=${userId}`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function apiCompleteTopic(userId, topicId) {
  return apiRequest(`/topics/complete/${topicId}?userId=${userId}`, {
    method: "POST"
  });
}

async function apiDeleteTopic(userId, topicId) {
  return apiRequest(`/topics/${topicId}?userId=${userId}`, {
    method: "DELETE"
  });
}

/* ========== ASSESSMENTS ========== */

async function apiGetAssessments(userId) {
  return apiRequest(`/assessments?userId=${userId}`);
}

async function apiGetAssessmentsForSubject(userId, subjectId) {
  return apiRequest(`/assessments/subject/${subjectId}?userId=${userId}`);
}

async function apiCreateAssessment(userId, subjectId, payload) {
  return apiRequest(`/assessments/subject/${subjectId}?userId=${userId}`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function apiDeleteAssessment(userId, id) {
  return apiRequest(`/assessments/${id}?userId=${userId}`, {
    method: "DELETE"
  });
}

/* ========== REPORTS / LOGS (optional backend) ========== */

// if/when you add ReportsController + ActivityLog, these will work:

async function apiGetActivityLog(userId) {
  return apiRequest(`/reports/activity?userId=${userId}`);
}

async function apiGetSummary(userId) {
  return apiRequest(`/reports/summary?userId=${userId}`);
}

async function apiGetSubjectProgress(userId) {
  return apiRequest(`/reports/subject-progress?userId=${userId}`);
}

async function apiGetLogs(userId) {
  return apiRequest(`/reports/logs?userId=${userId}`);
}

async function apiExportTeachingReport(userId, subjectId) {
  const params = new URLSearchParams({ userId });
  if (subjectId) params.append("subjectId", subjectId);
  return apiRequest(`/reports/export/teaching?${params.toString()}`);
}

async function apiExportAssessmentReport(userId, subjectId, from, to) {
  const params = new URLSearchParams({ userId });
  if (subjectId) params.append("subjectId", subjectId);
  if (from) params.append("from", from);
  if (to) params.append("to", to);
  return apiRequest(`/reports/export/assessments?${params.toString()}`);
}
