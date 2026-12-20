import fs from "node:fs";
import vm from "node:vm";

let code = fs.readFileSync(new URL("../film/plan.ts", import.meta.url), "utf8");
code = code
  .replace(/export\s+(interface|type)\s+\w+[\s\S]*?\n\}\n?/g, "")
  .replace(/export\s+type\s+\w+\s*=\s*[^;\n]+;\n?/g, "")
  .replace(/export\s+function\s+wi\s*\(([^)]*)\)\s*:\s*number/g, (_, args) => {
    const cleanArgs = args
      .split(",")
      .map((a) => a.split(":")[0].trim())
      .filter(Boolean)
      .join(", ");
    return `function wi(${cleanArgs})`;
  })
  .replace(/:\s*(WordTime\[\]|Record<[^>]+>|CameraEvent\[\]|Array<\{[^}]+\}>|FaceCue\[\])/g, "")
  .replace(/export\s+/g, "");

const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(
  `${code}\nglobalThis.__PLAN__ = { SCRIPT, WORDS, TIMES, STATIONS, CAMERA, LIGHTS, FACES, NAMED };`,
  sandbox
);
const plan = sandbox.__PLAN__;

const gates = [];
const push = (codeId, status, detail) => gates.push({ code: codeId, status, detail });

const dur = plan.TIMES.at(-1)?.end ?? 0;
push("S01", dur >= 40 && dur <= 78 ? "GEÇTİ" : "KALDI", `sure=${dur}sn (hedef 40-78)`);
push("S02", (plan.TIMES[0]?.start ?? 9) <= 0.1 ? "GEÇTİ" : "KALDI", `ilk_kelime=${plan.TIMES[0]?.start}sn`);
push("S03", plan.CAMERA.every((c) => Boolean(plan.STATIONS[c.to])) ? "GEÇTİ" : "KALDI", "kamera duraklari");
push("S04", plan.CAMERA.every((c) => c.atWord >= 0 && c.atWord < plan.WORDS.length) ? "GEÇTİ" : "KALDI", "kelime siniri");

const fovs = Object.values(plan.STATIONS).map((s) => s.fovDeg);
push("C03", fovs.every((f) => f >= 60 && f <= 80) ? "GEÇTİ" : "UYARI", `fov=${fovs.join(",")}`);

const peaks = plan.FACES.filter((f) => f.emotion === "vurgu_zirve").length;
push("Y03", peaks === 1 ? "GEÇTİ" : "KALDI", `zirve_ifade=${peaks}`);
push("I01", plan.LIGHTS.length >= 4 ? "GEÇTİ" : "KALDI", `isik_durumu=${plan.LIGHTS.length}`);
push("M01", !plan.SCRIPT.includes("—") && !plan.SCRIPT.includes("–") ? "GEÇTİ" : "KALDI", "uzun tire yok");

const ctaRe = /(takip et|abone ol|yorum yaz|beğen)/i;
push("M02", !ctaRe.test(plan.SCRIPT) ? "GEÇTİ" : "KALDI", "cagri yok");

for (const g of gates) {
  console.log(`${g.code}\t${g.status}\t${g.detail}`);
}
if (gates.some((g) => g.status === "KALDI")) {
  process.exitCode = 1;
}
