import type { InferredLayer } from "../domain/types.js";

const IGNORE_PATHS = [
  "node_modules/",
  "dist/",
  "build/",
  "coverage/",
  ".git/",
  ".env",
  "package-lock.json",
  "pnpm-lock.yaml",
];

const SCAN_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".ejs", ".html", ".css", ".prisma"];

export type CleanCodeWarning = {
  file: string;
  line: number;
  type: string;
  snippet: string;
};

export function shouldScanFile(path: string): boolean {
  if (IGNORE_PATHS.some((p) => path.includes(p))) return false;
  return SCAN_EXTENSIONS.some((ext) => path.endsWith(ext));
}

export function scanFileContent(path: string, content: string): CleanCodeWarning[] {
  const warnings: CleanCodeWarning[] = [];
  const lines = content.split("\n");

  let commentBlockStart = -1;
  let commentBlockLength = 0;

  lines.forEach((line, i) => {
    const lineNum = i + 1;
    const trimmed = line.trim();

    if (/console\.log\s*\(/.test(line)) {
      warnings.push({ file: path, line: lineNum, type: "console.log", snippet: trimmed.slice(0, 100) });
    }
    if (/console\.debug\s*\(/.test(line)) {
      warnings.push({ file: path, line: lineNum, type: "console.debug", snippet: trimmed.slice(0, 100) });
    }
    if (/\bdebugger\s*;/.test(line)) {
      warnings.push({ file: path, line: lineNum, type: "debugger", snippet: trimmed.slice(0, 100) });
    }
    if (/TODO\s+delete/i.test(line)) {
      warnings.push({ file: path, line: lineNum, type: "TODO delete", snippet: trimmed.slice(0, 100) });
    }
    if (/\btemporary\b/i.test(line) || /\btemp\s+fix\b/i.test(line)) {
      warnings.push({ file: path, line: lineNum, type: "temporary code", snippet: trimmed.slice(0, 100) });
    }
    if (/\bdead\s+code\b/i.test(line)) {
      warnings.push({ file: path, line: lineNum, type: "dead code", snippet: trimmed.slice(0, 100) });
    }

    // track commented-out code blocks
    if (/^\s*\/\//.test(line) || /^\s*\/\*/.test(line) || /^\s*\*/.test(line)) {
      if (commentBlockStart === -1) commentBlockStart = lineNum;
      commentBlockLength++;
    } else {
      if (commentBlockLength >= 8) {
        warnings.push({
          file: path,
          line: commentBlockStart,
          type: "large-commented-block",
          snippet: `${commentBlockLength} consecutive comment lines starting at line ${commentBlockStart}`,
        });
      }
      commentBlockStart = -1;
      commentBlockLength = 0;
    }
  });

  if (commentBlockLength >= 8) {
    warnings.push({
      file: path,
      line: commentBlockStart,
      type: "large-commented-block",
      snippet: `${commentBlockLength} consecutive comment lines starting at line ${commentBlockStart}`,
    });
  }

  return warnings;
}

export function inferLayer(filePath: string): InferredLayer {
  const p = filePath.toLowerCase();
  if (p.includes("node_modules")) return "unknown";
  if (
    p.includes("/views/") ||
    p.includes("/templates/") ||
    p.includes("/client/") ||
    p.includes("/components/") ||
    p.includes(".tsx") ||
    p.includes(".jsx") ||
    p.includes(".ejs") ||
    p.includes(".html")
  )
    return "ui";
  if (p.includes("/routes/")) return "route";
  if (p.includes("/controllers/")) return "controller";
  if (p.includes("/services/")) return "service";
  if (p.includes("/repositories/")) return "repository";
  if (p.includes("/models/") || p.includes("/prisma/") || p.includes("schema.prisma")) return "model";
  if (p.includes("/tests/") || p.includes(".test.") || p.includes(".spec.")) return "test";
  if (p.includes("/docs/") || p.endsWith(".md")) return "docs";
  if (
    p.includes(".json") ||
    p.includes(".yaml") ||
    p.includes(".yml") ||
    p.includes(".env") ||
    p.includes("config")
  )
    return "config";
  return "unknown";
}
