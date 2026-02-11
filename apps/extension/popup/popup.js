const DEFAULT_WORKSPACE_ID = "a0000000-0000-0000-0000-000000000001";

async function getConfig() {
  const out = await chrome.storage.local.get(["apiKey", "edgeUrl"]);
  return { apiKey: out.apiKey || "", edgeUrl: (out.edgeUrl || "").replace(/\/$/, "") };
}

function showMessage(text, type = "info") {
  const el = document.getElementById("message");
  el.textContent = text;
  el.className = "message " + type;
  el.classList.remove("hidden");
}

function hideMessage() {
  document.getElementById("message").classList.add("hidden");
}


document.getElementById("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { apiKey, edgeUrl } = await getConfig();
  if (!apiKey || !edgeUrl) {
    showMessage("Set your API key and Edge URL in Settings.", "error");
    return;
  }

  const noteEl = document.getElementById("note");
  const note = noteEl.value.trim();
  if (!note) {
    showMessage("Enter a note.", "error");
    return;
  }

  const taskTitle = document.getElementById("task_title").value.trim() || undefined;
  const entryType = document.getElementById("entry_type").value;
  const captureUrl = document.getElementById("capture_url").checked;
  const submitBtn = document.getElementById("submit");
  submitBtn.disabled = true;
  hideMessage();

  let metadata = {};
  if (captureUrl) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url && !tab.url.startsWith("chrome://")) {
        metadata = { url: tab.url, title: tab.title || "" };
      }
    } catch (_) {}
  }

  const body = {
    workspace_id: DEFAULT_WORKSPACE_ID,
    note,
    task_title: taskTitle,
    entry_type: entryType,
    source: "extension",
    metadata,
  };

  try {
    const res = await fetch(edgeUrl + "/create_work_entry", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) {
        showMessage("Invalid token. Check Settings.", "error");
      } else {
        showMessage(data.error || "Couldn't sync — retry later.", "error");
      }
      chrome.runtime.sendMessage({ type: "QUEUE_ENTRY", payload: body });
      return;
    }
    showMessage("Saved.", "success");
    noteEl.value = "";
    setTimeout(() => window.close(), 600);
  } catch (err) {
    showMessage("Couldn't sync — retry later.", "error");
    chrome.runtime.sendMessage({ type: "QUEUE_ENTRY", payload: body });
  } finally {
    submitBtn.disabled = false;
  }
});

document.addEventListener("DOMContentLoaded", () => {});
