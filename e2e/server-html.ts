import { expect, type APIRequestContext } from "@playwright/test";

export async function serverHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.ok()).toBe(true);
  // Strip serialized React payloads and HTML comments before checking markup.
  return (await response.text()).replace(
    /<script\b[^>]*>[\s\S]*?<\/script\s*>|<!--[\s\S]*?-->/gi,
    "",
  );
}
