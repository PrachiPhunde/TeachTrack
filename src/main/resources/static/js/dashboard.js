// dashboard.js
// Main glue for faculty_teaching_tracker.html

// ---- DASHBOARD SUMMARY (top 4 cards) ----

function updateDashboardStats() {
  const subjects = appState.subjects || [];
  const topics = appState.topics || [];

  const totalSubjects = subjects.length;
  const totalTopics = topics.length;
  const completedTopics = topics.filter((t) => t.completed).length;
  const percent =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const elSub = document.getElementById("totalSubjects");
  const elTopics = document.getElementById("totalTopics");
  const elCompleted = document.getElementById("completedTopics");
  const elOverall = document.getElementById("overallProgress");

  if (elSub) elSub.textContent = totalSubjects;
  if (elTopics) elTopics.textContent = totalTopics;
  if (elCompleted) elCompleted.textContent = completedTopics;
  if (elOverall) elOverall.textContent = percent + "%";

  renderOverallProgressTracker(percent, completedTopics, totalTopics);
}

function renderOverallProgressTracker(percent, completed, total) {
  const fill = document.getElementById("overallProgressFill");
  const value = document.getElementById("overallProgressValue");
  const clampedPercent = Number.isFinite(percent) ? percent : 0;
  const totalLabel = total || 0;
  const completedLabel = completed || 0;

  if (fill) {
    fill.style.width = `${clampedPercent}%`;
    fill.textContent = `${completedLabel}/${totalLabel} • ${clampedPercent}%`;
  }
  if (value) {
    value.textContent = `${clampedPercent}%`;
  }
}

// ---- DASHBOARD: Subject Progress Overview (right card) ----

function renderDashboardSubjectOverview() {
  const container = document.getElementById("subjectProgressOverview");
  if (!container) return;

  const subjects = appState.subjects || [];
  const topics = appState.topics || [];

  if (subjects.length === 0) {
    container.innerHTML = "<p>Add subjects to see progress</p>";
    return;
  }

  const html = subjects
    .map((s) => {
      const subjectTopics = topics.filter(
        (t) => t.subject && t.subject.id === s.id
      );
      const completed = subjectTopics.filter((t) => t.completed).length;
      const total = subjectTopics.length;
      const percent = total ? Math.round((completed / total) * 100) : 0;

      return `
        <div class="subject-progress-row">
          <div class="subject-progress-head">
            <span>${s.name} <small>(${s.className})</small></span>
            <span>${completed}/${total} • ${percent}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${percent}%">${percent}%</div>
          </div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = html;
}

// ---- DASHBOARD: Recent Activity (left card) ----
// For now, we infer simple "activity" from topics & assessments

function renderDashboardRecentActivity() {
  const container = document.getElementById("recentActivity");
  if (!container) return;

  const topics = appState.topics || [];
  const assessments = appState.assessments || [];

  const items = [];

  topics.forEach((t) => {
    if (t.completedAt) {
      items.push({
        when: new Date(t.completedAt),
        text: `Topic completed: ${t.name} (Unit ${t.unitNumber || "-"})`
      });
    } else {
      items.push({
        when: new Date(t.createdAt || Date.now()),
        text: `Topic added: ${t.name} (Unit ${t.unitNumber || "-"})`
      });
    }
  });

  assessments.forEach((a) => {
    items.push({
      when: new Date(a.date || a.createdAt || Date.now()),
      text: `Assessment scheduled: ${a.type} for ${
        a.subject ? a.subject.name : "Unknown subject"
      }`
    });
  });

  if (!items.length) {
    container.innerHTML = "<p>No recent activity</p>";
    return;
  }

  items.sort((a, b) => b.when - a.when);
  const top5 = items.slice(0, 5);

  const html = `<ul style="list-style:none;padding-left:0;margin:0;">
    ${top5
      .map(
        (i) => `
      <li style="margin-bottom:6px;font-size:0.9em;">
        <strong>${i.when.toLocaleString(undefined, { hour12: true })}</strong><br/>
        <span>${i.text}</span>
      </li>
    `
      )
      .join("")}
  </ul>`;

  container.innerHTML = html;
}

// ---- REPORTS TAB: Activity log (optional) ----

function renderActivityLog() {
  const container = document.getElementById("activityLog");
  if (!container) return;

  const logs = appState.activityLog || [];

  if (!logs.length) {
    container.innerHTML = "<p>No activity logged yet</p>";
    return;
  }

  container.innerHTML = logs
    .map((l) => {
      const when = l.createdAt
        ? new Date(l.createdAt).toLocaleString(undefined, { hour12: true })
        : "";
      return `<p>[${when}] ${l.message}</p>`;
    })
    .join("");
}

// ---- INIT / EVENT WIRING ----

document.addEventListener("DOMContentLoaded", () => {
  if (!requireAuth(true)) return;

  // initial data load
  reloadAllData();

  // nav switching
  document
    .querySelectorAll(".nav-btn[data-section]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const section = btn.dataset.section;
        setActiveSection(section);
      });
    });

  // add subject/topic/assessment buttons
  const addSubjectBtn = document.getElementById("addSubjectBtn");
  if (addSubjectBtn)
    addSubjectBtn.addEventListener("click", handleAddSubject);

  const addTopicBtn = document.getElementById("addTopicBtn");
  if (addTopicBtn) addTopicBtn.addEventListener("click", handleAddTopic);

  const addAssessmentBtn = document.getElementById("addAssessmentBtn");
  if (addAssessmentBtn)
    addAssessmentBtn.addEventListener("click", handleAddAssessment);

  // progress filters
  const subjFilter = document.getElementById("progressSubjectFilter");
  const typeFilter = document.getElementById("progressTypeFilter");
  const statusFilter = document.getElementById("progressStatusFilter");

  [subjFilter, typeFilter, statusFilter].forEach((el) => {
    if (el) el.addEventListener("change", renderProgressContent);
  });

  // export buttons (Reports tab)
  document.addEventListener("click", (e) => {
    const exportBtn = e.target.closest("[data-export]");
    if (exportBtn) {
      const type = exportBtn.getAttribute("data-export");
      handleExport(type);
    }

    const delSubBtn = e.target.closest("[data-subject-delete]");
    if (delSubBtn) {
      const id = parseInt(
        delSubBtn.getAttribute("data-subject-delete"),
        10
      );
      handleDeleteSubject(id);
    }

    const completeTopicBtn = e.target.closest("[data-topic-complete]");
    if (completeTopicBtn) {
      const id = parseInt(
        completeTopicBtn.getAttribute("data-topic-complete"),
        10
      );
      handleCompleteTopic(id);
    }

    const delAssessmentBtn = e.target.closest("[data-assessment-delete]");
    if (delAssessmentBtn) {
      const id = parseInt(
        delAssessmentBtn.getAttribute("data-assessment-delete"),
        10
      );
      handleDeleteAssessment(id);
    }
  });

  // logout button
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearCurrentUser();
      window.location.href = "login.html";
    });
  }
});
