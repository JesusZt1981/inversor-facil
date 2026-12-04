import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root=process.cwd();
const html=readFileSync(join(root,"index.html"),"utf8");
const analysis=readFileSync(join(root,"assets/analysis.js"),"utf8");

let inlineCount=0;
for(const match of html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)){
  const attrs=match[1]||"",code=match[2]||"";
  if(!code.trim()||/type\\s*=\\s*["'](?:application\\/(?:ld\\+)?json|text\\/template)["']/i.test(attrs))continue;
  inlineCount++;
  const check=spawnSync(process.execPath,["--check"],{input:code,encoding:"utf8"});
  assert.equal(check.status,0,"Inline script "+inlineCount+" has a syntax error:\\n"+check.stderr);
}
assert.ok(inlineCount>0,"No inline scripts were checked");

for(const file of readdirSync(join(root,"assets")).filter(x=>x.endsWith(".js"))){
  const check=spawnSync(process.execPath,["--check",join(root,"assets",file)],{encoding:"utf8"});
  assert.equal(check.status,0,file+" has a syntax error:\\n"+check.stderr);
}

assert.ok(html.includes("/api/market-search"),"Frontend must use authenticated provider search");
assert.ok(html.includes("/api/catalog-assets"),"Frontend must publish assets through the verified backend");
assert.ok(html.includes("hasVerifiedQuote"),"Shared catalog must distinguish verified quotes from demo prices");
assert.ok(!html.includes("price:price||1"),"Never replace a missing quote with a fabricated $1 price");
assert.ok(analysis.includes("quoteFresh&&historyFresh"),"Analysis freshness requires both quote and history");
assert.ok(analysis.includes("Historial insuficiente"),"New listings must disclose insufficient history");
console.log("PASS: "+inlineCount+" inline scripts, external JS syntax and catalog/analysis contracts.");
