let pieChart, barChart;

document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get("comments", (data) => {
    const comments = data.comments || [];
    console.log("📊 Loaded comments in report:", comments);

    const sat = comments.filter(c => c.sentiment === "Satisfied");
    const nonsat = comments.filter(c => c.sentiment === "Non-Satisfied");
    const neutral = comments.filter(c => c.sentiment === "Neutral");

    // === Stats Cards ===
    document.getElementById("totalComments").textContent = comments.length;
    document.getElementById("satisfiedCount").textContent = sat.length;
    document.getElementById("nonsatisfiedCount").textContent = nonsat.length;
    document.getElementById("neutralCount").textContent = neutral.length;

    // === Draw charts ===
    updateCharts(sat.length, nonsat.length, neutral.length);

    // === Comments table ===
    const tbody = document.querySelector("#commentsTable tbody");
    tbody.innerHTML = "";
    comments.forEach(c => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${escapeHtml(c.text)}</td>
        <td>${c.sentiment}</td>
        <td>${c.score || "-"}</td>
        <td>${escapeHtml(c.summary || "-")}</td>
      `;
      tbody.appendChild(row);
    });
  });
});

function updateCharts(sat, nonsat, neutral) {
  const labels = ["Satisfied", "Non-Satisfied", "Neutral"];
  const data = [sat, nonsat, neutral];
  const colors = ["#4caf50", "#f44336", "#9e9e9e"];

  console.log("📊 Drawing charts with data:", data);

  const pieCanvas = document.getElementById("pieChart");
  const barCanvas = document.getElementById("barChart");

  if (!pieCanvas || !barCanvas) return;

  if (pieChart) pieChart.destroy();
  if (barChart) barChart.destroy();

  pieChart = new Chart(pieCanvas.getContext("2d"), {
    type: "pie",
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } }
    }
  });

  barChart = new Chart(barCanvas.getContext("2d"), {
    type: "bar",
    data: {
      labels,
      datasets: [{ label: "Comment Count", data, backgroundColor: colors }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, precision: 0 } }
    }
  });
}

function escapeHtml(str) {
  return str
    ? str.replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
    : "";
}
