import { describe, expect, test } from "vitest";
import {
  chapters,
  empty,
  fresh,
  parseData,
  passed,
  summary,
  valid,
} from "./model";
import { grade, format } from "./units";
import {
  experiments,
  firstOrder,
  freeRLC,
  transfer,
  validSettings,
} from "./physics";

const courses = import.meta.glob<string>("./content/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});
test("20 chapitres complets, 3 séries distinctes et 4 problèmes par chapitre", () => {
  expect(chapters.length).toBe(20);
  expect(Object.keys(courses)).toHaveLength(20);
  for (const [i, c] of chapters.entries()) {
    const text = courses["./content/" + String(i + 1).padStart(2, "0") + ".md"];
    expect(text.match(/^## /gm)).toHaveLength(4);
    expect(c.lesson.length).toBeGreaterThan(200);
    expect(experiments[c.lab]).toBeDefined();
    expect(validSettings(c.lab, c.experiment.values), c.title).toBe(true);
    expect(c.questions).toHaveLength(15);
    expect(new Set(c.questions.map((q) => q.prompt)).size).toBe(15);
    for (const offset of [0, 5, 10]) {
      const group = c.questions.slice(offset, offset + 5);
      expect(new Set(group.map((q) => q.skill)).size).toBe(c.skills.length);
      expect(new Set(group.map((q) => q.answer)).size).toBe(3);
      for (const q of group) {
        expect(new Set(q.explanations).size).toBe(3);
        expect(new Set(q.options).size).toBe(3);
        expect(q.options[q.answer]).toBeTruthy();
        expect(c.skills[q.skill]).toBeTruthy();
      }
    }
    expect(new Set(c.exercises.map((e) => e.task)).size).toBe(4);
    for (const ex of c.exercises) {
      expect(ex.parts).toHaveLength(3);
      expect(ex.hints).toHaveLength(2);
      for (const p of ex.parts) {
        expect(p.method).toBeTruthy();
        expect(grade(format(p.expected) + " " + p.unit, p).ok).toBe(true);
        expect(grade(String(-p.expected - 0.12345), p).ok).toBe(false);
      }
    }
  }
});
test("unités et arrondis", () => {
  const part = { label: "I", expected: 0.025, unit: "A", method: "" };
  for (const s of ["25 mA", "25mA", "25000 µA", "25000 μA", "2,5e-2", "0.0251"])
    expect(grade(s, part).ok).toBe(true);
  for (const s of [
    "",
    "25 mV",
    "0,025 W",
    "2.5e",
    "-",
    "Infinity",
    "1/40",
    "25 mA extra",
    "3e500",
  ])
    expect(grade(s, part).valid).toBe(false);
  for (const s of ["25 MA", "25", "0.026", "−25 mA"])
    expect(grade(s, part).ok).toBe(false);
  expect(grade("50 cm²", { ...part, expected: 0.005, unit: "m²" }).ok).toBe(
    true,
  );
  expect(grade("1 kohm", { ...part, expected: 1000, unit: "Ω" }).ok).toBe(true);
});
test("tentatives, seuil de 4 sur 5, sauvegarde et conservation de la réussite", () => {
  const d = empty();
  for (const [i, c] of chapters.entries()) {
    const p = fresh();
    d.last = i + 1;
    d.chapters[i + 1] = p;
    for (const j of [0, 1]) {
      const answers = c.questions
        .slice(5 + 5 * j, 10 + 5 * j)
        .map((q) => q.answer);
      answers[0] = (answers[0] + 1) % 3;
      const a = {
        answers,
        passed: 3,
        values: c.exercises[2 + j].parts.map((p) => String(p.expected)),
        date: 1,
        revealed: false,
      };
      expect(passed(c, a, j)).toBe(true);
      expect(passed(c, { ...a, passed: 2 }, j)).toBe(false);
      expect(passed(c, { ...a, revealed: true }, j)).toBe(false);
      const wrong = [...answers];
      wrong[1] = (wrong[1] + 1) % 3;
      expect(passed(c, { ...a, answers: wrong }, j)).toBe(false);
      p.attempts.push({ ...a, revealed: j === 1 });
    }
    expect(valid(d, i + 1)).toBe(true);
  }
  expect(summary(d).percent).toBe(100);
  expect(parseData(JSON.stringify(d))).toEqual(d);
  for (const change of [
    { app: "python4tsi" },
    { version: 2 },
    { last: 21 },
    { settings: { xx: [0] } },
    { drafts: { "1-4": ["1"] } },
    { chapters: { 1: { ...fresh(), step: 5 } } },
  ])
    expect(() => parseData(JSON.stringify({ ...d, ...change }))).toThrow();
});
describe("Laboratoire", () => {
  test("constantes de temps, amortissements et accord", () => {
    expect(firstOrder(0, 1, 1, 1)).toBeCloseTo(0.63212056, 7);
    expect(firstOrder(4, 0, 2, 2)).toBeCloseTo(4 / Math.E, 8);
    expect(freeRLC(Math.PI, 1, 0)).toBeCloseTo(-1, 8);
    expect(freeRLC(1, 1, 1)).toBeCloseTo(2 / Math.E, 8);
    expect(freeRLC(1, 1, 2)).toBeCloseTo(0.8222634, 6);
    expect(transfer("lp", 1).phase).toBeCloseTo(-45);
    expect(transfer("hp", 1).gain).toBeCloseTo(Math.SQRT1_2);
    expect(transfer("bp", 1, 15).gain).toBeCloseTo(1);
    expect(transfer("lp2", 1, 15).gain).toBeCloseTo(15);
    expect(experiments.series.compute(6, 100, 200).metrics[2][1]).toBe(4);
    expect(experiments.parallel.compute(6, 100, 100).metrics[0][1]).toBe(50);
    expect(experiments.flux.compute(100, 50, 50, 50).metrics[1][1]).toBeCloseTo(
      2.5 * Math.PI,
    );
    expect(experiments.motor.compute(12, 2, 0.1, 80).metrics[2][1]).toBeCloseTo(
      0.2,
    );
  });
  test("courbes finies aux extrêmes de chaque montage", () => {
    expect(Object.keys(experiments)).toHaveLength(16);
    for (const [key, e] of Object.entries(experiments)) {
      for (let k = 0; k < 2 ** e.controls.length; k++) {
        const v = e.controls.map((c, i) => c[k & (1 << i) ? 1 : 2]);
        expect(validSettings(key, v)).toBe(true);
        const { metrics, plots } = e.compute(...v);
        expect(metrics.every((m) => Number.isFinite(m[1]))).toBe(true);
        for (const p of plots)
          for (const curve of p.curves)
            for (const x of [p.min ?? 0, p.max / 2, p.max])
              expect(Number.isFinite(curve(x))).toBe(true);
      }
    }
  });
});
