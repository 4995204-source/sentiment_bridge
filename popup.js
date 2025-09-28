let comments = [];

let pieChart, barChart;

// === Sentiment Analysis with DeepAI + Hinglish overrides ===

async function analyzeWithDeepAI(text) {

  const response = await fetch("https://api.deepai.org/api/sentiment-analysis", {
    method: "POST",
    headers: { "api-key": "db6a2748-3374-40bf-bf5c-784c803bf53d" },
    body: new URLSearchParams({ text })
  });
  const result = await response.json();

  let sentiment = "Neutral";

  if (result.output && result.output[0]) {
    const label = result.output[0].toLowerCase();
    if (label.includes("positive")) sentiment = "Satisfied";
    else if (label.includes("negative")) sentiment = "Non-Satisfied";
  }

  const lower = text.toLowerCase();

  const positiveKeywords = [
    "best","amazing","thank you","love","great","awesome","legendary","beautiful","fantastic",
    "incredible","steal the show","goat","fire","epic","masterpiece","insane","brilliant",
    "god tier","well done","wonderful","w","peak","based","lit","banger","cool","nice","dope",
    "outstanding","perfect","iconic","next level","unreal","crazy good","respect","adore",
    "favorite","magnificent","superb","excellent","phenomenal","top notch","chef's kiss",
    "genius","clutch","win","unstoppable","epic win","inspirational","true hero","amazing job",
    "nailed it","mast","acha","bahut acha","badiya","shandar","jabardast","pyara","pasand",
    "mast hai","worth it","value for money","superb hai","mast cheez","dhamaka"
  ];

  const negativeKeywords = [
    
    "trash","worst","hate","boring","bad","stupid","annoying","awful","shit","mid",
    "overrated","fell off","lame","weak","garbage","pathetic","horrible","terrible","dumb",
    "fake","useless","pointless","nonsense","cringe","buggy","broken","disappointing",
    "poor","low effort","lazy","meh","not good","waste","flop","fail","nasty","ugly",
    "unfair","problematic","bakwas","ghatiya","bekar","bura","kharab","faltu","paisa barbaad",
    "time waste","ghatiya product","nikamma","cheap quality","thik nahi","acha nahi laga"
  ];

  const neutralKeywords = [
    "theek hai","chalta hai","thik thak","kuch khaas nahi","normal","average","okay","fine","nothing special"
  ];

  const hasPositive = positiveKeywords.some(k => lower.includes(k));
  const hasNegative = negativeKeywords.some(k => lower.includes(k));
  const hasNeutral = neutralKeywords.some(k => lower.includes(k));

  if (hasPositive && !hasNegative) sentiment = "Satisfied";
  else if (hasNegative && !hasPositive) sentiment = "Non-Satisfied";
  else if (hasPositive && hasNegative) {
    const positiveCount = positiveKeywords.reduce((count,kw) => count + (lower.includes(kw) ? 1 : 0),0);
    const negativeCount = negativeKeywords.reduce((count,kw) => count + (lower.includes(kw) ? 1 : 0),0);
    sentiment = positiveCount >= negativeCount ? "Satisfied" : "Non-Satisfied";
  } else if (hasNeutral) {
    sentiment = "Neutral";
  }

  return { text, sentiment, score: "", summary: summarizeText(text) };
}

// === Local Summarizer ===

function summarizeText(text) {

  if (!text) return "";

  const sentences = text.match(/[^\.!\?]+[\.!\?]*/g) || [text];

  const stopwords = new Set(["the","is","in","and","of","to","for","a","on","with","this","that","it"]);

  const words = text.toLowerCase().split(/\W+/).filter(w => w && !stopwords.has(w));

  const freq = {};

  words.forEach(w => { freq[w] = (freq[w]||0)+1; });

  const scored = sentences.map(s => {

    const tokens = s.toLowerCase().split(/\W+/);

    let score = 0;

    tokens.forEach(t => { if (freq[t]) score += freq[t]; });

    return { sentence: s.trim(), score };

  });

  scored.sort((a,b)=>b.score-a.score);

  const top = scored.slice(0,2).map(s=>s.sentence);

  let summary = top.join(" ");

  if (summary.length > 120) summary = summary.slice(0,120)+"...";

  return summary || text.slice(0,80)+"...";

}

// === Analyze with progress ===

async function addTextAsComments(text) {

  if (!text || !text.trim()) return;

  comments = [];

  const reviews = text.split(/\n+/).map(r=>r.trim()).filter(Boolean);

  const total = reviews.length;

  for (let i=0;i<reviews.length;i++) {

    const c = await analyzeWithDeepAI(reviews[i]);

    comments.push(c);

    const percent = Math.round(((i+1)/total)*100);

    document.getElementById("progressInfo").innerText = `Progress: ${percent}%`;

    document.getElementById("progressBar").style.width = `${percent}%`;

  }

  setScanInfo("✅ Scan complete.");

  updateDashboard();

  chrome.storage.local.set({comments});

}

// === Messaging and UI Handling ===

function requestPageText() {

  chrome.tabs.query({active:true,currentWindow:true},tabs=>{

    if (!tabs || !tabs[0]) return;

    setScanInfo("⏳ Scanning...");

    document.getElementById("progressInfo").innerText = "Progress: 0%";

    document.getElementById("progressBar").style.width = "0%";

    chrome.tabs.sendMessage(tabs[0].id,{type:"GET_PAGE_TEXT"},async (res)=>{

      if (!res || !res.text) {

        setScanInfo("❌ No comments found.");

        return;

      }

      await addTextAsComments(res.text);

    });

  });

}

// === Dashboard / Charts / Table Updates ===

function updateDashboard() {

  const sat = comments.filter(c => c.sentiment === "Satisfied").length;

  const nonsat = comments.filter(c => c.sentiment === "Non-Satisfied").length;

  const neutral = comments.filter(c => c.sentiment === "Neutral").length;

  document.getElementById("totalComments").innerText = sat + nonsat + neutral;

  document.getElementById("satisfiedCount").innerText = sat;

  document.getElementById("nonsatisfiedCount").innerText = nonsat;

  document.getElementById("neutralCount").innerText = neutral;

  updateCharts(sat, nonsat, neutral);

  updateTable();

}

function updateCharts(sat, nonsat, neutral) {

  try {

    const ctxPie = document.getElementById("pieChart").getContext("2d");

    const ctxBar = document.getElementById("barChart").getContext("2d");

    const data = {

      labels: ["Satisfied", "Non-Satisfied", "Neutral"],

      datasets: [{ data: [sat, nonsat, neutral], backgroundColor: ["#4caf50", "#f44336", "#9e9e9e"] }]

    };

    if (pieChart) pieChart.destroy();

    pieChart = new Chart(ctxPie, {

      type: "pie",

      data,

      options: { responsive: true, plugins: { legend: { position: "bottom" } } }

    });

    if (barChart) barChart.destroy();

    barChart = new Chart(ctxBar, {

      type: "bar",

      data,

      options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, precision: 0 } } }

    });

  } catch (e) {

    console.error("Chart error:", e);

  }

}

function updateTable() {

  const tbody = document.querySelector("#commentsTable tbody");

  tbody.innerHTML = "";

  comments.forEach(c => {

    const row = document.createElement("tr");

    row.innerHTML = `<td>${escapeHtml(c.text)}</td><td>${c.sentiment}</td><td>${c.score}</td><td>${escapeHtml(c.summary)}</td>`;

    tbody.appendChild(row);

  });

}

function escapeHtml(str){

  return str ? str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;") : "";

}

function downloadCSV() {

  if (comments.length === 0){

    alert("No data to download.");

    return;

  }

  let csv = "Comment,Sentiment,Score,Summary\n";

  comments.forEach(c => {

    csv += `"${c.text.replace(/"/g,'""')}",${c.sentiment},${c.score},"${c.summary.replace(/"/g,'""')}"\n`;

  });

  const blob = new Blob([csv], { type: "text/csv" });

  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");

  a.href = url;

  a.download = "feedback_report.csv";

  a.click();

  window.URL.revokeObjectURL(url);

}

function setScanInfo(msg){

  document.getElementById("scanInfo").innerText = msg;

}

document.addEventListener("DOMContentLoaded", () => {

  document.getElementById("scanBtn").addEventListener("click", requestPageText);

  document.getElementById("downloadBtn").addEventListener("click", downloadCSV);

  document.getElementById("reportBtn").addEventListener("click", () => {

    chrome.storage.local.set({comments}, () => {

      const url = chrome.runtime.getURL("report.html");

      chrome.tabs.create({url});

      window.close();

    });

  });

  updateCharts(0, 0, 0);

  setScanInfo("Ready to scan.");

});
