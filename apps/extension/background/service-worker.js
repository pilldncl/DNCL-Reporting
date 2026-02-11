const QUEUE_KEY = "work_entry_queue";

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "QUEUE_ENTRY" && msg.payload) {
    chrome.storage.local.get([QUEUE_KEY], (out) => {
      const queue = Array.isArray(out[QUEUE_KEY]) ? out[QUEUE_KEY] : [];
      queue.push({ payload: msg.payload, at: Date.now() });
      chrome.storage.local.set({ [QUEUE_KEY]: queue }, () => sendResponse({ ok: true }));
    });
    return true;
  }
  sendResponse({});
});

async function flushQueue() {
  const out = await chrome.storage.local.get([QUEUE_KEY, "apiKey", "edgeUrl"]);
  const queue = Array.isArray(out[QUEUE_KEY]) ? out[QUEUE_KEY] : [];
  const apiKey = out.apiKey;
  const edgeUrl = (out.edgeUrl || "").replace(/\/$/, "");
  if (!queue.length || !apiKey || !edgeUrl) return;
  const remaining = [];
  for (const { payload } of queue) {
    try {
      const res = await fetch(edgeUrl + "/create_work_entry", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
        body: JSON.stringify({ ...payload, source: "extension" }),
      });
      if (!res.ok) remaining.push({ payload, at: Date.now() });
    } catch (_) {
      remaining.push({ payload, at: Date.now() });
    }
  }
  await chrome.storage.local.set({ [QUEUE_KEY]: remaining });
}

chrome.runtime.onStartup.addListener(flushQueue);
chrome.runtime.onInstalled.addListener(flushQueue);
setInterval(flushQueue, 60000);
