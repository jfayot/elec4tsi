export type Part = {
  label: string;
  unit: string;
  expected: number;
  method: string;
  tolerance?: number;
};
const prefixes: Record<string, number> = {
  p: 1e-12,
  n: 1e-9,
  µ: 1e-6,
  u: 1e-6,
  m: 1e-3,
  c: 1e-2,
  k: 1e3,
  M: 1e6,
  G: 1e9,
};
export function grade(raw: string, part: Part) {
  const invalid = (message: string) => ({ valid: false, ok: false, message });
  const m = raw
    .trim()
    .replace("−", "-")
    .replace(",", ".")
    .replace("μ", "µ")
    .replace("m^2", "m²")
    .replace("m2", "m²")
    .replace(/ohms?$/i, "Ω")
    .match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(\S*)$/);
  if (!m || !Number.isFinite(+m[1]))
    return invalid("Saisissez un nombre, par exemple 2,5e-3.");
  let x = Number(m[1]);
  if (m[2] && m[2] !== part.unit) {
    const scale = prefixes[m[2][0]];
    if (
      !scale ||
      m[2].slice(1) !== part.unit ||
      ["", "%", "°", "tr/min"].includes(part.unit)
    )
      return invalid(
        "Unité incompatible. " +
          (part.unit ? "Utilisez " + part.unit + "." : "Réponse sans unité."),
      );
    x *= part.unit === "m²" ? scale ** 2 : scale;
  }
  const ok =
    Math.abs(x - part.expected) <=
    (part.tolerance ?? (Math.abs(part.expected) * 0.005 || 1e-10));
  return {
    valid: true,
    ok,
    message: ok
      ? "Résultat correct."
      : "À revoir. Vérifiez le signe, les conversions et le calcul.",
  };
}
export function format(x: number) {
  return Number(x.toPrecision(5)).toString().replace(".", ",");
}
