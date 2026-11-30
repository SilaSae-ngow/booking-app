// สร้าง docs/features.html จาก docs/FEATURES.md (ต้นฉบับมีที่เดียว คือ FEATURES.md)
// ใช้: npm run docs   แล้วเปิด docs/features.html ในเบราว์เซอร์
// ไฟล์ในตารางเป็นลิงก์ vscode://file/... คลิกแล้วเปิดใน VS Code (ต้องเปิดเอกสารบนเครื่องนี้)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(resolve(root, "docs/FEATURES.md"), "utf8").replace(/\r\n/g, "\n");
const rootUrl = root.replace(/\\/g, "/");

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ลิงก์แบบ ../path เปิดไฟล์ใน VS Code, ลิงก์ http(s) เปิดตามปกติ
function href(url) {
  if (/^https?:/.test(url)) return url;
  const abs = resolve(root, "docs", decodeURI(url)).replace(/\\/g, "/");
  return `vscode://file/${abs}`;
}

function inline(raw) {
  const codes = [];
  let s = escapeHtml(raw).replace(/`([^`]+)`/g, (_, c) => {
    codes.push(`<code>${c}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  // ข้อความลิงก์มี [id] ซ้อนได้หนึ่งชั้น เช่น [app/property/[id]/page.tsx](...)
  s = s.replace(/\[((?:[^[\]]|\[[^\]]*\])+)\]\(([^)]+)\)/g, (_, text, url) => {
    return `<a href="${href(url)}">${text}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9฀-๿]+/g, "-").replace(/^-|-$/g, "");

const lines = source.split("\n");
const out = [];
const toc = [];
let i = 0;
let sectionOpen = false;

function openSection(id) {
  if (sectionOpen) out.push("</section>");
  out.push(`<section id="${id}">`);
  sectionOpen = true;
}

while (i < lines.length) {
  const line = lines[i];

  if (line.startsWith("```")) {
    const code = [];
    i++;
    while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
    i++;
    out.push(`<pre class="diagram">${escapeHtml(code.join("\n"))}</pre>`);
    continue;
  }

  const h = /^(#{1,3}) (.+)$/.exec(line);
  if (h) {
    const level = h[1].length;
    const text = h[2];
    const id = slug(text) || `s${i}`;
    if (level === 1) {
      out.push(`<h1>${inline(text)}</h1>`);
    } else if (level === 2) {
      toc.push({ id, text });
      openSection(id);
      out.push(`<h2>${inline(text)}</h2>`);
    } else {
      out.push(`<h3 id="${id}">${inline(text)}</h3>`);
    }
    i++;
    continue;
  }

  if (/^---+$/.test(line.trim())) {
    i++;
    continue;
  }

  if (line.startsWith("|")) {
    const rows = [];
    while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
    const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const head = cells(rows[0]);
    const body = rows.slice(2).map(cells);
    out.push(
      `<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body
        .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`,
    );
    continue;
  }

  if (/^(- |\d+\. )/.test(line)) {
    const ordered = /^\d+\. /.test(line);
    const items = [];
    while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) {
      items.push(lines[i].replace(/^(- |\d+\. )/, ""));
      i++;
    }
    const tag = ordered ? "ol" : "ul";
    out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</${tag}>`);
    continue;
  }

  if (line.trim() === "") {
    i++;
    continue;
  }

  // ย่อหน้า: รวมบรรทัดต่อเนื่องที่ไม่ใช่โครงสร้างอื่น
  const para = [];
  while (
    i < lines.length &&
    lines[i].trim() !== "" &&
    !/^(#{1,3} |```|\||- |\d+\. |---)/.test(lines[i])
  ) {
    para.push(lines[i++]);
  }
  out.push(`<p>${para.map(inline).join("<br>")}</p>`);
}
if (sectionOpen) out.push("</section>");

const html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>คู่มือ feature ของระบบจองที่พัก</title>
<style>
  :root { --bg:#fff; --fg:#1b1f24; --muted:#59636e; --line:#d8dee4; --soft:#f6f8fa; --accent:#0969da; --code:#eff1f3; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#0d1117; --fg:#e6edf3; --muted:#9198a1; --line:#30363d; --soft:#161b22; --accent:#4493f8; --code:#1f252d; }
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; scroll-padding-top: 1rem; }
  body { margin:0; background:var(--bg); color:var(--fg); line-height:1.7;
    font-family: "Segoe UI", "Noto Sans Thai", Tahoma, system-ui, sans-serif; }
  .layout { display:grid; grid-template-columns: 290px minmax(0,1fr); min-height:100vh; }
  nav { position:sticky; top:0; height:100vh; overflow:auto; padding:1rem; border-right:1px solid var(--line); background:var(--soft); }
  nav h2 { font-size:.8rem; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); margin:.2rem 0 .6rem; }
  nav input { width:100%; padding:.5rem .6rem; border:1px solid var(--line); border-radius:6px; background:var(--bg); color:var(--fg); margin-bottom:.8rem; font:inherit; }
  nav a { display:block; padding:.3rem .6rem; border-radius:6px; color:var(--fg); text-decoration:none; font-size:.92rem; }
  nav a:hover { background:var(--code); }
  nav a.active { background:var(--accent); color:#fff; }
  nav a.hidden { display:none; }
  main { padding:2rem clamp(1rem,4vw,3.5rem) 5rem; max-width:62rem; }
  h1 { margin-top:0; font-size:1.9rem; }
  section { padding-bottom:1.2rem; border-bottom:1px solid var(--line); margin-bottom:1.6rem; }
  section.hidden { display:none; }
  h2 { font-size:1.4rem; margin:1.4rem 0 .6rem; }
  h3 { font-size:1.08rem; margin:1.2rem 0 .4rem; }
  a { color:var(--accent); }
  code { background:var(--code); padding:.1em .38em; border-radius:4px; font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size:.88em; }
  pre.diagram { background:var(--soft); border:1px solid var(--line); border-radius:8px; padding:1rem; overflow:auto; line-height:1.5; font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size:.85rem; }
  .table-wrap { overflow-x:auto; margin:.8rem 0; }
  table { border-collapse:collapse; width:100%; font-size:.93rem; }
  th, td { border:1px solid var(--line); padding:.45rem .7rem; text-align:left; vertical-align:top; }
  th { background:var(--soft); }
  td:first-child { white-space:nowrap; }
  ul, ol { padding-left:1.4rem; }
  li { margin:.2rem 0; }
  .hint { color:var(--muted); font-size:.85rem; margin-top:1rem; }
  @media (max-width: 860px) {
    .layout { grid-template-columns: 1fr; }
    nav { position:static; height:auto; border-right:0; border-bottom:1px solid var(--line); }
  }
</style>
</head>
<body>
<div class="layout">
  <nav>
    <h2>สารบัญ</h2>
    <input id="q" type="search" placeholder="ค้นหา เช่น booking.ts, รูป, ค่าปรับ" aria-label="ค้นหา">
    ${toc.map((t) => `<a href="#${t.id}" data-text="${escapeHtml(t.text.toLowerCase())}">${escapeHtml(t.text)}</a>`).join("\n    ")}
    <p class="hint">คลิกชื่อไฟล์ในตารางเพื่อเปิดใน VS Code<br>(ใช้ได้เมื่อเปิดหน้านี้บนเครื่องที่มีโปรเจกต์)</p>
  </nav>
  <main>
${out.join("\n")}
  </main>
</div>
<script>
  const links = [...document.querySelectorAll("nav a")];
  const sections = [...document.querySelectorAll("main section")];

  // ไฮไลต์หัวข้อที่กำลังอ่าน
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      }
    }
  }, { rootMargin: "0px 0px -70% 0px" });
  sections.forEach((s) => io.observe(s));

  // ค้นหา: ซ่อนหัวข้อที่ไม่มีคำค้นทั้งในสารบัญและเนื้อหา
  document.getElementById("q").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    sections.forEach((s, i) => {
      const hit = !q || s.textContent.toLowerCase().includes(q);
      s.classList.toggle("hidden", !hit);
      if (links[i]) links[i].classList.toggle("hidden", !hit);
    });
  });
</script>
</body>
</html>
`;

writeFileSync(resolve(root, "docs/features.html"), html);
console.log(`สร้าง docs/features.html แล้ว (${toc.length} หัวข้อ, ${rootUrl})`);
