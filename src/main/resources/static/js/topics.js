// topics.js
// Topics: add, complete, progress view

async function handleAddTopic() {
  const userId = getUserIdOrRedirect();
  if (!userId) return;

  const subjectId = parseInt(
    document.getElementById("topicSubjectSelect").value,
    10
  );
  const unitNumber = parseInt(
    document.getElementById("unitSelect").value,
    10
  );
  const topicName = document.getElementById("topicName").value.trim();
  const estimatedHours =
    parseInt(document.getElementById("topicHours").value, 10) || 1;

  if (!subjectId || !unitNumber || !topicName) {
    alert("Please fill all required fields.");
    return;
  }

  try {
    await apiCreateTopic(userId, subjectId, {
      name: topicName,
      unitNumber,
      estimatedHours
    });

    document.getElementById("topicName").value = "";
    document.getElementById("topicHours").value = "3";

    await reloadAllData();
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to add topic");
  }
}

async function handleCompleteTopic(topicId) {
  const userId = getUserIdOrRedirect();
  if (!userId) return;
  try {
    await apiCompleteTopic(userId, topicId);
    await reloadAllData();
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to mark topic complete");
  }
}

// ---- PROGRESS SECTION RENDER ----

function renderProgressContent() {
  const container = document.getElementById("progressContent");
  if (!container) return;

  const subjects = appState.subjects || [];
  const topics = appState.topics || [];

  if (subjects.length === 0) {
    container.innerHTML = "<p>No subjects added yet</p>";
    return;
  }

  const subjectFilter = document.getElementById("progressSubjectFilter").value;
  const typeFilter = document.getElementById("progressTypeFilter").value;
  const statusFilter = document.getElementById("progressStatusFilter").value;

  let filteredSubjects = subjects;
  if (subjectFilter)
    filteredSubjects = filteredSubjects.filter((s) => s.id == subjectFilter);
  if (typeFilter)
    filteredSubjects = filteredSubjects.filter((s) => s.type === typeFilter);

  const html = filteredSubjects
    .map((subject) => {
      const subjectTopics = topics.filter(
        (t) => t.subject && t.subject.id === subject.id
      );
      let displayTopics = subjectTopics;

      if (statusFilter === "completed")
        displayTopics = displayTopics.filter((t) => t.completed);
      if (statusFilter === "pending")
        displayTopics = displayTopics.filter((t) => !t.completed);

      const completedCount = subjectTopics.filter((t) => t.completed).length;
      const progress =
        subjectTopics.length > 0
          ? Math.round((completedCount / subjectTopics.length) * 100)
          : 0;

      const topicsByUnit = {};
      for (let i = 1; i <= (subject.totalUnits || 1); i++) {
        topicsByUnit[i] = displayTopics.filter((t) => t.unitNumber === i);
      }

      const unitsHtml = Object.entries(topicsByUnit)
        .map(([unitNum, unitTopics]) => {
          if (unitTopics.length === 0) return "";
          const allUnitTopics = subjectTopics.filter(
            (t) => t.unitNumber == unitNum
          );
          const unitCompleted = allUnitTopics.filter((t) => t.completed).length;
          const unitPercent =
            allUnitTopics.length > 0
              ? Math.round((unitCompleted / allUnitTopics.length) * 100)
              : 0;

          return `
            <div style="margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 8px;">
              <h5 style="margin-bottom: 10px; color: #495057;">
                Unit ${unitNum} (${unitCompleted}/${allUnitTopics.length} • ${unitPercent}%)
              </h5>
              ${unitTopics
                .map(
                  (topic) => `
                <div class="topic-item ${
                  topic.completed ? "completed" : ""
                }">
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
                  <div class="topic-item-actions">
                    <button
                      class="btn btn-primary btn-compact"
                      data-topic-complete="${topic.id}"
                      ${topic.completed ? "disabled" : ""}
                    >
                      ${topic.completed ? "Completed" : "Mark as Completed"}
                    </button>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          `;
        })
        .join("");

      return `
        <div class="card" style="margin-bottom: 25px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">
            <h3>${subject.name} - ${subject.className}</h3>
            <span style="background:${
              subject.type === "theory" ? "#17a2b8" : "#28a745"
            };
                         color:white;padding:5px 10px;border-radius:15px;font-size:0.85em;">
              ${subject.type.toUpperCase()}
            </span>
          </div>
          <div class="progress-bar" style="margin-bottom:20px;">
            <div class="progress-fill" style="width:${progress}%">
              ${progress}% Complete (${completedCount}/${subjectTopics.length} topics)
            </div>
          </div>
          ${
            unitsHtml ||
            '<p style="color:#666;text-align:center;padding:20px;">No topics match current filters</p>'
          }
        </div>
      `;
    })
    .join("");

  container.innerHTML = html;
}
