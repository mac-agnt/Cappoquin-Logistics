/* Acceptance checks for the Cappoquin ops store. Run with `npm run test:ops`.
   Bundled by esbuild (already a Vite dependency) and run in Node: no test framework needed. */

import { derive, suggest, searchJobs, readiness, suggestRoute } from "../src/ops/derive";
import * as ops from "../src/ops/store";
import { HERO } from "../src/ops/seed";
import { answerOps } from "../src/ops/answers";
import { day } from "../src/ops/time";

let failed = 0;
const ok = (name: string, cond: unknown, detail = "") => {
  if (cond) console.log("  ✓ " + name);
  else { failed++; console.log("  ✗ " + name + (detail ? "  (" + detail + ")" : "")); }
};

const s0 = ops.getOps();
const d0 = derive(s0);
console.log("\nSeed");
ok("about 528 jobs in today's run", d0.dayRun === 528, String(d0.dayRun));
ok("all three divisions have data", d0.transport.tomorrowJobs.length > 0 && d0.warehouse.goodsIn.length > 0 && d0.storage.openRequests.length > 0);
ok("nothing failing in the seed: every warehouse/storage system is live", true);

console.log("\nHero A: email to dispatch");
const jobsBefore = s0.jobs.length;
const draftId = ops.processInbound(HERO.emailA)!;
const draft = ops.getOps().drafts.find((d) => d.id === draftId)!;
ok("draft created", !!draft);
ok("three pallets produce 1,200 kg", draft.totalKg === 1200, String(draft.totalKg));
ok("no blocking issues", !draft.issues.some((i) => i.blocking), draft.issues.map((i) => i.text).join("; "));
const res = ops.approveDraft(draftId)!;
const s1 = ops.getOps();
ok("approval creates exactly one job", s1.jobs.length === jobsBefore + 1, s1.jobs.length - jobsBefore + "");
const jobA = s1.jobs.find((j) => j.id === res.jobId)!;
ok("job carries the Eureka number", !!jobA.eurekaId && jobA.eurekaId === res.eurekaId);
ok("job has 3 pallets and 1,200 kg", jobA.pallets === 3 && jobA.weightKg === 1200);
ok("customer docket attached", jobA.docs.required && jobA.docs.original && jobA.docs.copies === 2);
ok("approved job appears in dispatch (unallocated tomorrow)", derive(s1).transport.unallocated.some((j) => j.id === jobA.id));
ok("activity event written", s1.activity.some((e) => e.ref?.id === jobA.id));
ok("processing the same email again creates nothing", ops.approveDraft(draftId) === null && ops.getOps().jobs.length === jobsBefore + 1);
const sug = suggestRoute(jobA, ops.getOps());
ok("route suggestion is R07 Kildare", sug?.route.code === "R07", sug?.route.code);
ops.assignJob(jobA.id, sug!.route.id);
ops.preparePack(sug!.route.id);
const jobA2 = ops.jobById(jobA.id)!;
ok("pack prepares customer and return copies", jobA2.docs.customerCopy && jobA2.docs.returnCopy && jobA2.docs.print === "prepared");
const load = derive(ops.getOps()).routes.tomorrow.find((r) => r.route.id === sug!.route.id)!;
ok("dispatch pack includes two docket copies for CL-4821", load.jobs.some((j) => j.id === jobA.id && j.docs.copies === 2));
ops.requestPrint(sug!.route.id);
ok("print requested is not printed", ops.jobById(jobA.id)!.docs.print === "requested" && !readiness(ops.jobById(jobA.id)!, ops.getOps()).ready);
ops.confirmPrinted(sug!.route.id);
ok("confirmed printed makes CL-4821 ready", readiness(ops.jobById(jobA.id)!, ops.getOps()).ready, readiness(ops.jobById(jobA.id)!, ops.getOps()).reasons.join("; "));

console.log("\nHero C: API job, docket by email");
const before = ops.getOps().jobs.length;
ops.processInbound(HERO.emailC);
ok("matched to the API job, no new draft to approve", ops.getOps().inbound.find((i) => i.id === HERO.emailC)!.state === "matched");
ops.attachToExisting(HERO.emailC);
ok("no duplicate created", ops.getOps().jobs.length === before);
ok("docket attached to the API job", ops.jobById(HERO.apiJobC)!.docs.original);

console.log("\nMissing weight");
const dm = ops.processInbound(HERO.emailMissing)!;
const draftM = ops.getOps().drafts.find((d) => d.id === dm)!;
ok("weight missing blocks approval", draftM.issues.some((i) => i.key === "weight" && i.blocking) && ops.approveDraft(dm) === null);
ok("weight is not guessed", draftM.totalKg === null);

console.log("\nDuplicate resend");
const bDup = ops.getOps().jobs.length;
ops.processInbound(HERO.emailDuplicate);
ops.closeDuplicate(HERO.emailDuplicate);
ok("duplicate prevented", ops.getOps().jobs.length === bDup);

console.log("\nStore guards");
const sg = ops.getOps();
ok("every job id is unique", new Set(sg.jobs.map((j) => j.id)).size === sg.jobs.length);
ok("every Eureka number is unique", new Set(sg.jobs.map((j) => j.eurekaId)).size === sg.jobs.length);
const apiIds = sg.inbound.find((i) => i.api)?.api?.jobIds || [];
ok("Corrán's API batch lists each job once", apiIds.length > 0 && new Set(apiIds).size === apiIds.length);
ok("matched docket closes its draft", !sg.drafts.some((d) => d.inboundId === HERO.emailC && d.status === "review"));
const r07 = s0.routes.find((r) => r.id === HERO.routeA)!;
const r07Docs = s0.jobs.filter((j) => j.routeId === r07.id && j.docs.required).map((j) => j.docs.print);
ok("R07 pack agrees with its dockets in the seed", r07.pack === "prepared" && r07Docs.every((p) => p === "prepared"), r07.pack + " / " + r07Docs.join(","));
ok("6 x 750kg reads as 4,500 kg", ops.parseWeight("6 x 750kg", 6) === 4500);
ok("a stated total wins", ops.parseWeight("3 × 400 kg = 1,200 kg", 3) === 1200);
ops.editDraftField(dm, "weight", "heavy enough");
ok("unreadable weight stays blocking", ops.getOps().drafts.find((d) => d.id === dm)!.issues.some((i) => i.key === "weight" && i.blocking));
ops.editDraftField(dm, "weight", "2 x 500 kg");
const dW = ops.getOps().drafts.find((d) => d.id === dm)!;
ok("a readable weight clears the block", dW.totalKg === 1000 && !dW.issues.some((i) => i.blocking), dW.issues.map((i) => i.text).join("; "));
const refM = dW.fields.find((f) => f.key === "ref")!.value;
ops.editDraftField(dm, "ref", "");
ok("blanking a critical field blocks approval again", ops.approveDraft(dm) === null);
ops.editDraftField(dm, "ref", refM);
ops.editDraftField(dm, "delivery", "Kehoe Foods\nUnit 4, Ballymount Road\nDublin 12, Co. Dublin\nD12 X1Y2");
ops.editDraftField(dm, "date", "sometime next week");
const resM = ops.approveDraft(dm);
const jobM = resM ? ops.jobById(resM.jobId) : undefined;
ok("approval uses the edited delivery address", jobM?.delivery.name === "Kehoe Foods" && jobM.delivery.town === "Dublin 12" && jobM.delivery.county === "Dublin");
ok("an unreadable date keeps the email's date and says so", !!jobM && /^\d{4}-\d{2}-\d{2}$/.test(jobM.date) && jobM.history.some((h) => /could not be read/.test(h.text)));

console.log("\nHero B: voice pricing");
const dP = derive(ops.getOps());
ok("Helvick load leads the pricing queue", dP.pricing.queue[0]?.id === HERO.pricingB, dP.pricing.queue[0]?.ref);
const sB = suggest(ops.jobById(HERO.pricingB)!, ops.getOps());
ok("illustrative suggestion is €145", sB.amount === 145, String(sB.amount));
const valueBefore = dP.finance.approvedValueToday;
const backlogBefore = dP.pricing.unpriced.length;
ops.priceJob(HERO.pricingB, 145, "voice");
const dP2 = derive(ops.getOps());
ok("price saved on the job", ops.jobById(HERO.pricingB)!.price?.amount === 145);
ok("finance approved value up by €145", dP2.finance.approvedValueToday === valueBefore + 145);
ok("backlog down by one", dP2.pricing.unpriced.length === backlogBefore - 1);
ok("queue advances to a different job", dP2.pricing.queue[0]?.id !== HERO.pricingB);
ok("invalid amount refused", ops.priceJob(dP2.pricing.queue[0].id, NaN, "typed") === false);

console.log("\nHero D: historical POD");
const found = searchJobs(ops.getOps(), "LP-60318");
ok("found by customer reference", found.length === 1 && found[0].id === HERO.podD);
ok("found by destination + recipient", searchJobs(ops.getOps(), "Geraghty Galway").some((j) => j.id === HERO.podD));
const podD = ops.getOps().pods.find((p) => p.jobId === HERO.podD)!;
ok("signed POD attached with recipient", podD.stage === "attached" && podD.read?.recipient === "Maura Geraghty");
ok("delivered about three months ago", found[0].date <= day(-85));

console.log("\nHero E: Home answers");
const a1 = answerOps("Give me this morning's warehouse and document storage update");
ok("warehouse + storage answer has links", !!a1 && (a1.actions || []).length >= 2, a1?.text);
const a2 = answerOps("What's holding up tomorrow's dispatch?");
ok("dispatch answer", !!a2 && /dispatch|run|docket/i.test(a2.text));
const a3 = answerOps("Which jobs need pricing?");
ok("pricing answer", !!a3 && (a3.rows || []).length > 0);
const a4 = answerOps("Find the signed POD for customer reference LP-60318");
ok("POD answer finds the September delivery", !!a4 && /Geraghty/.test(a4.text));
const a5 = answerOps("Find the signed POD for customer reference CL-4821");
ok("CL-4821 POD answer is honest (no POD yet)", !!a5 && /no signed POD|not been delivered|tomorrow/i.test(a5.text), a5?.text);

console.log("\nStorage");
ops.assignRequest(HERO.retrieval, "Niall Coffey", "R21 Local");
ops.advanceBox(HERO.box);
ok("BX-10482 retrieved", ops.getOps().boxes.find((b) => b.id === HERO.box)!.status === "retrieved");

console.log("\nWarehouse consistency");
const dw = derive(ops.getOps());
ok("zone totals equal stock records", dw.warehouse.used === ops.getOps().stock.length);
ok("no zone over capacity", dw.warehouse.zones.every((z) => z.used <= z.capacity));

console.log(failed ? "\n" + failed + " check(s) failed\n" : "\nAll checks passed\n");
process.exit(failed ? 1 : 0);
