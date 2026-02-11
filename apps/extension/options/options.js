document.getElementById("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const edgeUrl = document.getElementById("edgeUrl").value.trim().replace(/\/$/, "");
  const apiKey = document.getElementById("apiKey").value.trim();
  chrome.storage.local.set({ edgeUrl, apiKey }, () => {
    document.getElementById("saved").style.display = "block";
    setTimeout(() => { document.getElementById("saved").style.display = "none"; }, 3000);
  });
});

chrome.storage.local.get(["edgeUrl", "apiKey"], (out) => {
  if (out.edgeUrl) document.getElementById("edgeUrl").value = out.edgeUrl;
  if (out.apiKey) document.getElementById("apiKey").value = out.apiKey;
});
