// subjects.js
// Subject handlers: add, delete, populate selects, render overview

async function handleAddSubject() {
  const userId = getUserIdOrRedirect();
  if (!userId) return;

  const name = document.getElementById("subjectName").value.trim();
  const className = document.getElementById("subjectClass").value.trim();
  const type = document.getElementById("subjectType").value;
  const totalUnits =
    parseInt(document.getElementById("totalUnits").value, 10) || 1;

  if (!name || !className) {
    alert("Please enter all fields");
    return;
  }

  try {
    const newSubject = await apiCreateSubject(userId, {
      name,
      className,
      type,
      totalUnits
    });

    appState.subjects.push(newSubject);

    document.getElementById("subjectName").value = "";
    document.getElementById("subjectClass").value = "";
    document.getElementById("totalUnits").value = 5;

    await reloadAllData();
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to add subject");
  }
}

async function handleDeleteSubject(subjectId) {
  if (!confirm("Delete subject and all topics/assessments?")) return;

  const userId = getUserIdOrRedirect();
  if (!userId) return;

  try {
    await apiDeleteSubject(userId, subjectId);
    await reloadAllData();
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to delete subject");
  }
}

function populateSubjectSelects() {
  const subjects = appState.subjects || [];
  const html = subjects
    .map(
      (s) => `<option value="${s.id}">${s.name} (${s.className})</option>`
    )
    .join("");

  function fill(id, label) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = `<option value="">${label}</option>` + html;
  }

  fill("topicSubjectSelect", "Select Subject");
  fill("assessmentSubject", "Select Subject");
  fill("progressSubjectFilter", "All Subjects");
  fill("exportSubject", "All Subjects");

  const topicSelect = document.getElementById("topicSubjectSelect");
  if (topicSelect) {
    topicSelect.onchange = () => {
      const sub = subjects.find((s) => s.id == topicSelect.value);
      const unitSelect = document.getElementById("unitSelect");
      if (!unitSelect) return;

      if (!sub) {
        unitSelect.innerHTML = `<option value="">Select Unit</option>`;
        return;
      }

      unitSelect.innerHTML =
        `<option value="">Select Unit</option>` +
        Array.from({ length: sub.totalUnits }, (_, i) => {
          return `<option value="${i + 1}">Unit ${i + 1}</option>`;
        }).join("");
    };
  }
}

function renderSubjectsOverview() {
  const container = document.getElementById("subjectsOverview");
  if (!container) return;

  const subjects = appState.subjects || [];
  const topics = appState.topics || [];

  console.log("Rendering subjects overview:", {
    subjectsCount: subjects.length,
    topicsCount: topics.length,
    subjects: subjects,
    topics: topics
  });

  if (!subjects.length) {
    container.innerHTML = "<p>No subjects added yet</p>";
    return;
  }

  const html = subjects
    .map((subject) => {
      const subjectTopics = topics.filter(
        (t) => {
          // Handle both subject object and subjectId field
          if (t.subject && t.subject.id) {
            return String(t.subject.id) === String(subject.id);
          }
          if (t.subjectId) {
            return String(t.subjectId) === String(subject.id);
          }
          return false;
        }
      );
      const completed = subjectTopics.filter((t) => t.completed).length;
      const total = subjectTopics.length;
      const progress = total ? Math.round((completed / total) * 100) : 0;

      // Group topics by unit
      const topicsByUnit = {};
      subjectTopics.forEach((topic) => {
        const unit = topic.unitNumber || 0;
        if (!topicsByUnit[unit]) {
          topicsByUnit[unit] = [];
        }
        topicsByUnit[unit].push(topic);
      });

      // Sort units
      const sortedUnits = Object.keys(topicsByUnit)
        .map(Number)
        .sort((a, b) => a - b);

      const topicsHtml = sortedUnits
        .map((unitNum) => {
          const unitTopics = topicsByUnit[unitNum];
          return `
            <div class="unit-section">
              <h4 class="unit-title">Unit ${unitNum}</h4>
              <div class="topics-list">
                ${unitTopics
                  .map(
                    (topic) => `
                  <div class="topic-item ${topic.completed ? "completed" : ""}">
                    <button
                      class="btn btn-primary btn-compact btn-complete"
                      data-topic-complete="${topic.id}"
                      ${topic.completed ? "disabled" : ""}
                    >
                      ${topic.completed ? "✓ Completed" : "Mark as Completed"}
                    </button>
                    <div class="topic-item-info">
                      <strong>${topic.name}</strong>
                      <div class="topic-meta">
                        ${topic.estimatedHours || 0} hours
                        ${
                          topic.completed && topic.completedAt
                            ? ` • Completed on ${formatDate(topic.completedAt)}`
                            : ""
                        }
                      </div>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="card subject-card" style="margin-bottom: 24px;">
          <div class="subject-header">
            <div>
              <h3>${subject.name} - ${subject.className}</h3>
              <span class="subject-type-badge ${subject.type}">${subject.type.toUpperCase()}</span>
            </div>
            <button class="btn btn-danger" data-subject-delete="${subject.id}">
              Delete Subject
            </button>
          </div>
          <div class="progress-bar" style="margin-bottom: 16px;">
            <div class="progress-fill" style="width:${progress}%;">
              ${completed}/${total} topics • ${progress}%
            </div>
          </div>
          ${total > 0 ? `<div class="topics-container">${topicsHtml}</div>` : '<p class="muted-text">No topics added yet. Add topics using the form above.</p>'}
        </div>`;
    })
    .join("");

  container.innerHTML = html;
}
