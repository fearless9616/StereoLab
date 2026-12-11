/**
 * Safe client-side JSON API helper.
 * Prevents raw "Failed to execute 'json' on 'Response': Unexpected end of JSON input"
 * errors when proxies, static hosts, or gateway timeouts return empty or non-JSON bodies.
 */

export function parseApiJsonResponse<T>(
  status: number,
  ok: boolean,
  rawText: string,
  actionLabel: string,
): T {
  const trimmed = rawText.trim();

  if (!trimmed) {
    if (status === 404 || status === 405) {
      throw new Error(
        `${actionLabel} requires the StereoLab 3D backend server (received empty HTTP ${status}). Make sure you are using the full-stack server URL rather than a static-only host.`,
      );
    }
    if (status === 413) {
      throw new Error(
        'The uploaded photo exceeded the server size limit (HTTP 413). Try cropping closer or choosing a smaller image.',
      );
    }
    if (status === 502 || status === 503 || status === 504) {
      throw new Error(
        `The AI server timed out or is temporarily busy (HTTP ${status}). Please tap Retry.`,
      );
    }
    throw new Error(
      `${actionLabel} received an empty response from the server (HTTP ${status}). Please try again.`,
    );
  }

  // Detect HTML error pages returned by reverse proxies / static SPA fallbacks
  if (/^<(?:!doctype|html)\b/i.test(trimmed)) {
    if (status === 404 || status === 405 || status === 200) {
      throw new Error(
        `${actionLabel} reached a static page instead of the backend API (HTTP ${status}). Run StereoLab 3D with its Node/Express server enabled.`,
      );
    }
    throw new Error(
      `${actionLabel} encountered a server gateway error (HTTP ${status}). Please tap Retry.`,
    );
  }

  let parsed: any;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(
      `${actionLabel} received an unreadable server response (HTTP ${status}). Please try again.`,
    );
  }

  if (!ok) {
    const serverMsg =
      typeof parsed?.error === 'string' && parsed.error.trim()
        ? parsed.error.trim()
        : `${actionLabel} failed (HTTP ${status}).`;
    throw new Error(serverMsg);
  }

  return parsed as T;
}

export async function postJsonApi<T>(
  url: string,
  payload: unknown,
  actionLabel: string,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      `Could not reach the server for ${actionLabel}. Check your network connection and try again.`,
    );
  }

  const rawText = await res.text();
  return parseApiJsonResponse<T>(res.status, res.ok, rawText, actionLabel);
}
