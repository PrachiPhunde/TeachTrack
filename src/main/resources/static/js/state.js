// state.js
// Global app state and auth helpers

window.appState = {
  user: null,
  subjects: [],
  topics: [],
  assessments: [],
  activityLog: [] // optional, can stay empty
};

const USER_KEY = "teachtrack_user";

// ---- USER / AUTH HELPERS ----

function getCurrentUser() {
  if (appState.user) return appState.user;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw);
    appState.user = user;
    return user;
  } catch (e) {
    console.error("Failed to parse user from storage", e);
    return null;
  }
}

function setCurrentUser(user) {
  appState.user = user || null;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

function clearCurrentUser() {
  appState.user = null;
  localStorage.removeItem(USER_KEY);
}

function requireAuth(redirect = true) {
  const user = getCurrentUser();
  if (!user && redirect) {
    window.location.replace("login.html");
  }
  return !!user;
}

function getUserIdOrRedirect() {
  const user = getCurrentUser();
  if (!user || !user.id) {
    window.location.replace("login.html");
    return null;
  }
  return user.id;
}

// ---- MAIN DATA RELOAD ----
// Pulls everything from backend, updates appState, then re-renders all UI parts.

async function reloadAllData() {
  const userId = getUserIdOrRedirect();
  if (!userId) {
    console.error("No user ID available");
    return;
  }

  console.log("Loading data for user:", userId);

  try {
    const [subjects, topics, assessments, logs] = await Promise.all([
      apiGetSubjects(userId).catch(err => {
        console.error("Error loading subjects:", err);
        return [];
      }),
      apiGetTopics(userId).catch(err => {
        console.error("Error loading topics:", err);
        return [];
      }),
      apiGetAssessments(userId).catch(err => {
        console.error("Error loading assessments:", err);
        return [];
      }),
      apiGetLogs(userId).catch(() => [])
    ]);

    console.log("Loaded data:", {
      subjects: subjects?.length || 0,
      topics: topics?.length || 0,
      assessments: assessments?.length || 0
    });

    appState.subjects = subjects || [];
    appState.topics = topics || [];
    appState.assessments = assessments || [];
    appState.activityLog = logs || [];

    // ---- call renderers from other files ----
    // subjects.js
    if (typeof populateSubjectSelects === "function") {
      populateSubjectSelects();
    }
    if (typeof renderSubjectsOverview === "function") {
      renderSubjectsOverview();
    }

    // topics.js
    if (typeof renderProgressContent === "function") {
      renderProgressContent();
    }

    // assessments.js
    if (typeof renderAssessmentOverview === "function") {
      renderAssessmentOverview();
    }
    if (typeof renderAssessmentTable === "function") {
      renderAssessmentTable();
    }

    // dashboard.js summary
    if (typeof updateDashboardStats === "function") {
      updateDashboardStats();
    }
    if (typeof renderDashboardSubjectOverview === "function") {
      renderDashboardSubjectOverview();
    }
    if (typeof renderDashboardRecentActivity === "function") {
      renderDashboardRecentActivity();
    }

    // reports section activity log (if you later use it)
    if (typeof renderActivityLog === "function") {
      renderActivityLog();
    }
  } catch (err) {
    console.error("Failed to reload data", err);
    alert("Failed to load data. Please check the console for details.");
  }
}
