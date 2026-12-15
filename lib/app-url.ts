/**
 * Resolves the public origin used in QR codes, password-reset links, and API
 * documentation.
 *
 * `NEXT_PUBLIC_APP_URL` wins when it is set (for a custom domain), otherwise
 * Render's built-in `RENDER_EXTERNAL_URL` is used so a fresh deployment works
 * without any extra configuration.
 */
export function getAppUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const renderUrl = process.env.RENDER_EXTERNAL_URL?.trim();
  if (renderUrl) return renderUrl.replace(/\/+$/, "");

  return "http://localhost:3000";
}
