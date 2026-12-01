import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const output = "out";
const root = join(output, "apps");
if (!existsSync(root)) throw new Error("Build the static site before validating product routes.");
const slugs = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const failures = [];
for (const slug of slugs) {
  for (const [legacy, es, en] of [["privacy", "privacidad", "privacy"], ["terms", "terminos", "terms"]]) {
    const routes = [`apps/${slug}/${legacy}`, `es/casos/${slug}/${es}`, `en/case-studies/${slug}/${en}`];
    for (const route of routes) {
      const file = join(output, route, "index.html");
      if (!existsSync(file)) failures.push(`Missing ${route}`);
    }
    const redirectFile = join(output, routes[0], "index.html");
    if (existsSync(redirectFile)) {
      const html = readFileSync(redirectFile, "utf8");
      if (!html.includes(`/es/casos/${slug}/${es}/`) || !html.includes(`/en/case-studies/${slug}/${en}/`)) failures.push(`Incorrect redirect targets for ${routes[0]}`);
    }
  }
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Validated privacy and terms routes for ${slugs.length} product slugs, including their legacy URLs.`);
}
