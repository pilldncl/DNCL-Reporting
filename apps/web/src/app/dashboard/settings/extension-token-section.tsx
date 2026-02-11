"use client";

export function ExtensionTokenSection() {
  return (
    <section className="rounded-lg border border-gray-200 bg-amber-50/50 p-4 dark:border-gray-800 dark:bg-amber-950/20">
      <h2 className="mb-2 text-lg font-medium">Extension API token</h2>
      <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
        To use the browser extension, you need an API token. The token is the same value as <code className="rounded bg-gray-200 px-1 dark:bg-gray-700">EXTENSION_API_KEY</code> set in your Supabase Edge Function secrets.
      </p>
      <ol className="list-decimal space-y-1 pl-4 text-sm text-gray-600 dark:text-gray-400">
        <li>In Supabase Dashboard → Project Settings → Edge Functions, set secret <code className="rounded bg-gray-200 px-1 dark:bg-gray-700">EXTENSION_API_KEY</code> (and <code className="rounded bg-gray-200 px-1 dark:bg-gray-700">EXTENSION_ADMIN_UID</code> to your admin user ID).</li>
        <li>Copy that token value and paste it into the extension Options page (chrome.storage.local).</li>
        <li>Keep the token secret. If leaked, rotate it in Supabase and re-paste in the extension.</li>
      </ol>
    </section>
  );
}
