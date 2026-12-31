import fs from "node:fs/promises";
import path from "node:path";
import { loadEnv } from "vite";
import assert from "node:assert/strict";
import { structuredData } from "../src/lib/search-schema.mjs";

const root = process.cwd();
const distDir = path.join(root, "dist");
const fileEnv = loadEnv(process.env.NODE_ENV || "production", root, "");
const siteUrl = (
  process.env.VITE_SITE_URL ||
  fileEnv.VITE_SITE_URL ||
  "https://devtoolbox-hub.pages.dev"
).replace(/\/+$/, "");

const source = await fs.readFile(path.join(root, "src/data/tools.ts"), "utf8");
const toolPattern =
  /\{\s*id:\s*"((?:\\.|[^"\\])*)",\s*name:\s*"((?:\\.|[^"\\])*)",\s*description:\s*"((?:\\.|[^"\\])*)",[\s\S]*?category:\s*"((?:\\.|[^"\\])*)"/g;

const decode = (value) => JSON.parse(`"${value}"`);
const tools = [...source.matchAll(toolPattern)].map((match) => ({
  id: decode(match[1]),
  name: decode(match[2]),
  description: decode(match[3]),
  category: decode(match[4]),
}));

if (tools.length === 0) {
  throw new Error("SEO generation could not find any tools in src/data/tools.ts");
}

const escapeHtml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const replaceMeta = (html, attribute, key, value) =>
  html.replace(
    new RegExp(`<meta ${attribute}="${key}" content="[^"]*"\\s*\\/?>`),
    () => `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`
  );

const pages = [
  ["/", "Home"], ["/agents", "Agent Hub"], ["/tools", "All developer tools"], ["/resources", "Developer resources"], ["/skills", "Agent skills"], ["/security", "Security tools"], ["/usage", "Usage and privacy"],
];
const linkList = (links) => `<ul>${links.map(([href, label]) => `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`).join("")}</ul>`;
function fallback(route, title, description) {
  const tool = tools.find((item) => route === `/tool/${item.id}`);
  const related = tool
    ? tools.filter((item) => item.category === tool.category && item.id !== tool.id).slice(0, 5)
    : route === "/tools" ? tools : [];
  return `<noscript><main style="max-width:48rem;margin:3rem auto;padding:0 1rem;font-family:system-ui;color:CanvasText;background:Canvas">
  <h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>
  <p>Interactive tools require JavaScript. Browser tools process data locally; the optional MCP server runs on your machine.</p>
  ${route === "/resources" ? '<h2>Free APIs</h2><p><a href="/resources/free-apis/social">Monid Free Social API</a> — catalogue and local workbench.</p>' : ""}
  ${related.length ? `<h2>${tool ? "Related tools" : "Tool directory"}</h2>${linkList(related.map((item) => [`/tool/${item.id}`, item.name]))}` : ""}
  <nav aria-label="AIToolbox pages"><h2>Explore AIToolbox</h2>${linkList(pages.filter(([href]) => href !== route))}</nav>
  </main></noscript>`;
}

function withMetadata(html, { title, description, url }) {
  const route = url.slice(siteUrl.length) || "/";
  const jsonLd = structuredData(siteUrl, route, title, description);
  let output = html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      () => `<script type="application/ld+json">${JSON.stringify(jsonLd, null, 2).replace(/</g, "\\u003c")}</script>`
    );

  output = replaceMeta(output, "name", "description", description);
  output = replaceMeta(output, "property", "og:title", title);
  output = replaceMeta(output, "property", "og:description", description);
  output = replaceMeta(output, "property", "og:url", url);
  output = replaceMeta(output, "property", "og:image", `${siteUrl}/og-image.png`);
  output = replaceMeta(output, "name", "twitter:title", title);
  output = replaceMeta(output, "name", "twitter:description", description);
  output = replaceMeta(output, "name", "twitter:image", `${siteUrl}/og-image.png`);
  output = output.replace(/<noscript>[\s\S]*?<\/noscript>/, () => fallback(route, title, description));
  assert(output.includes(`<h1>${escapeHtml(title)}</h1>`), `Missing route fallback: ${route}`);
  assert(output.includes(`href="${url}"`), `Missing canonical: ${route}`);
  const schemaMatch = output.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert(schemaMatch, `Missing structured data: ${route}`);
  assert.deepEqual(JSON.parse(schemaMatch[1]), jsonLd, `Structured data mismatch: ${route}`);
  return output;
}

const baseHtml = await fs.readFile(path.join(distDir, "index.html"), "utf8");

const homeTitle = "AIToolbox — Local Developer Tools & AI Agent Utilities";
const homeDescription = `${tools.length} browser-based developer tools and a local MCP workbench for AI agents. Format, validate, convert and inspect data without a hosted upload endpoint.`;
const homeHtml = withMetadata(baseHtml, {
  title: homeTitle,
  description: homeDescription,
  url: `${siteUrl}/`,
});
await fs.writeFile(path.join(distDir, "index.html"), homeHtml);

async function writeStaticRoute(route, html) {
  const routeDir = path.join(distDir, route);
  await fs.mkdir(routeDir, { recursive: true });
  await fs.writeFile(path.join(routeDir, "index.html"), html);
  // Extensionless hosts that map /route -> route.html also get a copy.
  await fs.writeFile(path.join(distDir, `${route}.html`), html);
}

const agentTitle = "Agent Hub — Local MCP Tools & Resources — AIToolbox";
const agentDescription = "Connect an AI agent to deterministic tools and discover the AIToolbox browser, resource, skill and security catalogs through a local Model Context Protocol server.";
await writeStaticRoute("agents", withMetadata(homeHtml, {
  title: agentTitle, description: agentDescription, url: `${siteUrl}/agents`,
}));

const toolsTitle = `All ${tools.length} Developer Tools — AIToolbox`;
const toolsDescription = `Browse all ${tools.length} browser-based developer tools by category. Formatters, encoders, generators, converters and more — every tool runs locally in your browser.`;
await writeStaticRoute(
  "tools",
  withMetadata(homeHtml, {
    title: toolsTitle,
    description: toolsDescription,
    url: `${siteUrl}/tools`,
  })
);

const resourcesTitle = "Developer Resources — AIToolbox";
const resourcesDescription =
  "A curated directory of best-in-class external developer tools: GitHub repo tools, IDEs, AI development platforms, personal AI agents, free APIs, design, performance, security, deployment and docs.";
await writeStaticRoute(
  "resources",
  withMetadata(homeHtml, {
    title: resourcesTitle,
    description: resourcesDescription,
    url: `${siteUrl}/resources`,
  })
);

const skillsTitle = "Agent Skills — AIToolbox";
const skillsDescription =
  "Popular agent skills from official publishers only, with exact GitHub URLs and install commands: security, agent workflow, design, testing, backend, cloud, AI and MCP skills.";
await writeStaticRoute(
  "skills",
  withMetadata(homeHtml, {
    title: skillsTitle,
    description: skillsDescription,
    url: `${siteUrl}/skills`,
  })
);

const securityTitle = "Security Tools — AIToolbox";
const securityDescription =
  "Secure your repo in two minutes with gh secure, plus 20 official security tools: secret scanning, code scanning, dependencies, containers, web testing and AI agent security.";
await writeStaticRoute(
  "security",
  withMetadata(homeHtml, {
    title: securityTitle,
    description: securityDescription,
    url: `${siteUrl}/security`,
  })
);

const socialTitle = "Social Data — Reddit, TikTok, YouTube — AIToolbox";
const socialDescription =
  "Explore Reddit, TikTok and YouTube request examples, comments, transcripts and creator profiles. The hosted page is a catalogue; use the optional local MCP runner for live requests.";
await writeStaticRoute(
  "resources/free-apis/social",
  withMetadata(homeHtml, {
    title: socialTitle,
    description: socialDescription,
    url: `${siteUrl}/resources/free-apis/social`,
  })
);

// Preserve old links on extensionless hosts and static local preview too.
const redirectHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, follow"><link rel="canonical" href="${siteUrl}/resources/free-apis/social"><meta http-equiv="refresh" content="0;url=/resources/free-apis/social"><title>Social data moved — AIToolbox</title></head><body><p>Social data has moved to <a href="/resources/free-apis/social">Resources → Free APIs</a>.</p></body></html>`;
await writeStaticRoute("social", redirectHtml);

const usageTitle = "How to Use AIToolbox — Shortcuts, Privacy and Tips";
const usageDescription = `Find tools, work with inputs and outputs, keep favorites, learn keyboard shortcuts and understand what stays in your browser across ${tools.length} developer tools.`;
await writeStaticRoute(
  "usage",
  withMetadata(homeHtml, {
    title: usageTitle,
    description: usageDescription,
    url: `${siteUrl}/usage`,
  })
);

await fs.mkdir(path.join(distDir, "tool"), { recursive: true });

for (const tool of tools) {
  const url = `${siteUrl}/tool/${tool.id}`;
  const title = `${tool.name} — AIToolbox`;
  const description = `${tool.description}. Free browser-based developer tool that runs locally without uploads.`;
  const html = withMetadata(homeHtml, { title, description, url });
  const toolDir = path.join(distDir, "tool", tool.id);
  await fs.mkdir(toolDir, { recursive: true });
  await fs.writeFile(path.join(toolDir, "index.html"), html);
  // Also write the extensionless variant for hosts that map /tool/id -> id.html.
  await fs.writeFile(path.join(distDir, "tool", `${tool.id}.html`), html);
}

const urls = [
  `<url><loc>${siteUrl}/</loc></url>`,
  `<url><loc>${siteUrl}/agents</loc></url>`,
  `<url><loc>${siteUrl}/tools</loc></url>`,
  `<url><loc>${siteUrl}/skills</loc></url>`,
  `<url><loc>${siteUrl}/resources/free-apis/social</loc></url>`,
  `<url><loc>${siteUrl}/security</loc></url>`,
  `<url><loc>${siteUrl}/resources</loc></url>`,
  `<url><loc>${siteUrl}/usage</loc></url>`,
  ...tools.map(
    (tool) =>
      `<url><loc>${siteUrl}/tool/${tool.id}</loc></url>`
  ),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
  "\n"
)}\n</urlset>\n`;
await fs.writeFile(path.join(distDir, "sitemap.xml"), sitemap);

const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
await fs.writeFile(path.join(distDir, "robots.txt"), robots);

// SPA hosts that use 404.html (GitHub Pages, Netlify) get a working 404 page.
const notFoundHtml = withMetadata(homeHtml, {
  title: "Page not found — AIToolbox",
  description: `The page you requested does not exist. Browse ${tools.length} free browser-based developer tools.`,
  url: `${siteUrl}/404`,
});
// 404 responses must not compete with real catalogue pages in search.
await fs.writeFile(path.join(distDir, "404.html"), replaceMeta(notFoundHtml, "name", "robots", "noindex, follow"));

// Validate initial HTML instead of relying on client rendering to expose ownership.
if (!homeHtml.includes('name="google-site-verification" content="30SPYX33KBFz1CXcRVEOkPZF4xBklB8NU90uIYIrVEM"')) {
  throw new Error("Missing Google Search Console ownership metadata");
}

console.log(
  `SEO: generated metadata for ${tools.length} tools, /agents, /tools, /resources, /skills, /security, /resources/free-apis/social, /usage, sitemap.xml, robots.txt and 404.html`
);
