export function renderUnsubscribePage(
  unsubscribed: boolean,
  email: string,
): string {
  const title = unsubscribed
    ? "You have been unsubscribed"
    : "Subscription not found";
  const message = unsubscribed
    ? `You will no longer receive job alerts at <strong>${escapeHtml(email)}</strong>.`
    : "We could not find an active subscription for that email address.";
  const footnote = unsubscribed
    ? "Changed your mind? You can subscribe again anytime."
    : "If it is already inactive, no further action is needed.";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:48px 20px;text-align:center;">
    <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
      <h1 style="margin:0 0 12px;font-size:22px;color:#18181b;">${escapeHtml(title)}</h1>
      <p style="margin:0 0 8px;color:#52525b;font-size:15px;">${message}</p>
      <p style="margin:0;color:#a1a1aa;font-size:13px;">${escapeHtml(footnote)}</p>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return (value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
