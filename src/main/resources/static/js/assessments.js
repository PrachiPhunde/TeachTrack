// assessments.js
// Assessments: add, delete, overview, table, export reports

async function handleAddAssessment() {
  const userId = getUserIdOrRedirect();
  if (!userId) return;

  const subjectId = parseInt(
    document.getElementById("assessmentSubject").value,
    10
  );
  const type = document.getElementById("assessmentType").value;
  const date = document.getElementById("assessmentDate").value;
  const marks = parseInt(
    document.getElementById("assessmentMarks").value,
    10
  );
  const topicsCovered = document
    .getElementById("assessmentTopics")
    .value.trim();

  if (!subjectId || !type || !date || !marks) {
    alert("Please fill all required fields.");
    return;
  }

  try {
    await apiCreateAssessment(userId, subjectId, {
      type,
      date,
      totalMarks: marks,
      topicsCovered
    });

    document.getElementById("assessmentDate").value = "";
    document.getElementById("assessmentMarks").value = "";
    document.getElementById("assessmentTopics").value = "";

    await reloadAllData();
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to add assessment");
  }
}

async function handleDeleteAssessment(id) {
  const userId = getUserIdOrRedirect();
  if (!userId) return;
  if (!confirm("Delete this assessment?")) return;

  try {
    await apiDeleteAssessment(userId, id);
    await reloadAllData();
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to delete assessment");
  }
}

// ---- OVERVIEW CARD ----

function renderAssessmentOverview() {
  const container = document.getElementById("assessmentOverview");
  if (!container) return;

  const assessments = appState.assessments || [];

  if (assessments.length === 0) {
    container.innerHTML = "<p>No assessments added yet</p>";
    return;
  }

  const counts = assessments.reduce((acc, a) => {
    const key = a.type || "unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const html = Object.entries(counts)
    .map(
      ([type, count]) => `
    <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee;">
      <span style="text-transform: capitalize;">${type.replace("_", " ")}</span>
      <strong>${count}</strong>
    </div>
  `
    )
    .join("");

  container.innerHTML = html;
}

// ---- TABLE ----

function renderAssessmentTable() {
  const tbody = document.getElementById("assessmentTableBody");
  if (!tbody) return;

  const assessments = appState.assessments || [];
  const subjects = appState.subjects || [];

  if (assessments.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="6" style="text-align:center;color:#666;">No assessments added yet</td></tr>';
    return;
  }

  const html = assessments
    .map((a) => {
      const subject =
        subjects.find((s) => s.id === (a.subject && a.subject.id)) ||
        a.subject;
      return `
      <tr>
        <td>${subject ? subject.name : "Unknown"}</td>
        <td style="text-transform: capitalize;">${a.type.replace(
          "_",
          " "
        )}</td>
        <td>${formatDate(a.date)}</td>
        <td>${a.totalMarks || ""}</td>
        <td>${a.topicsCovered || "Not specified"}</td>
        <td>
          <button class="btn btn-danger" style="padding:5px 10px;font-size:0.8em;"
                  data-assessment-delete="${a.id}">
            Delete
          </button>
        </td>
      </tr>
    `;
    })
    .join("");

  tbody.innerHTML = html;
}

// ---- EXPORT (Reports tab) ----

async function handleExport(type) {
  const userId = getUserIdOrRedirect();
  if (!userId) return;

  const subjectId = document.getElementById("exportSubject").value || null;
  const dateFrom = document.getElementById("exportDateFrom").value;
  const dateTo = document.getElementById("exportDateTo").value;

  let reportText = "";
  const today = new Date().toLocaleDateString();

  if (type === "teaching" || type === "complete") {
    try {
      const teaching = await apiExportTeachingReport(userId, subjectId);
      reportText += teaching + "\n";
    } catch (e) {
      console.error(e);
      alert("Failed to export teaching report");
      return;
    }
  }

  if (type === "assessment" || type === "complete") {
    try {
      let assessmentsText = await apiExportAssessmentReport(
        userId,
        subjectId,
        dateFrom,
        dateTo
      );

      // (optional) client-side date filter – leaving text as-is for now
      if (dateFrom || dateTo) {
        // TODO: if needed, parse and filter; for now we keep backend output
      }

      reportText += assessmentsText + "\n";
    } catch (e) {
      console.error(e);
      alert("Failed to export assessment report");
      return;
    }
  }

  if (!reportText.trim()) {
    alert("Nothing to export");
    return;
  }

  const filename = `${type}_report_${today.replace(/\//g, "-")}.txt`;
  createDownloadFile(filename, reportText);
}
