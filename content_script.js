// === Extract Amazon product reviews ===
function getAmazonReviews() {
  const reviews = document.querySelectorAll("span[data-hook='review-body']");
  return Array.from(reviews).map(r => r.innerText.trim()).filter(Boolean);
}

// === Extract YouTube comments ===
function getYouTubeComments() {
  const comments = document.querySelectorAll("#content #content-text");
  return Array.from(comments).map(c => c.innerText.trim()).filter(Boolean);
}

// === Extract generic govt scheme / feedback portals ===
function getGovtSchemeComments() {
  const elems = document.querySelectorAll("p, div, span");
  return Array.from(elems)
    .map(e => e.innerText.trim())
    .filter(t => t.length > 10 && /\w/.test(t))
    .filter(t => !/Report|Helpful|Share|Like/i.test(t));
}

// === Generic fallback ===
function getGenericText() {
  return document.body.innerText || "";
}

// === Listener for popup.js ===
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_PAGE_TEXT") {
    let text = "";

    if (window.location.hostname.includes("amazon.")) {
      text = getAmazonReviews().join("\n");
    } else if (window.location.hostname.includes("youtube.com")) {
      text = getYouTubeComments().join("\n");
    } else if (
      window.location.hostname.includes("gov") ||
      window.location.hostname.includes("nic.in") ||
      window.location.hostname.includes("scheme")
    ) {
      text = getGovtSchemeComments().join("\n");
    } else {
      text = getGenericText();
    }

    sendResponse({ text });
  }
});
