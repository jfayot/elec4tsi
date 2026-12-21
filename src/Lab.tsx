import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, RotateCcw } from "lucide-react";
import { experiments, type Plot } from "./physics";
import { chapters, url, num } from "./model";
import { useStore } from "./state";
import { format } from "./units";

function Diagram({ mode, values: v }: { mode: string; values: number[] }) {
  const isParallel = mode === "parallel",
    isSource = mode === "source",
    isSeries = mode === "series",
    isMotor = mode === "motor",
    isRL = mode === "rl";
  const rlc = ["bp", "lp2", "rlc"].includes(mode),
    hp = mode === "hp",
    ac = ["hp", "lp", "lp2", "bp", "spectrum"].includes(mode);
  const top = isSource
    ? "r"
    : isSeries
      ? "R₁"
      : hp
        ? "C"
        : mode === "bp"
          ? "C"
          : "R";
  const end = isRL
    ? "L"
    : isSource || hp || mode === "bp"
      ? "R"
      : isSeries || isParallel
        ? "R₂"
        : isMotor
          ? "E′"
          : "C";
  if (mode === "transformer")
    return (
      <svg
        className="diagram"
        viewBox="0 0 360 142"
        role="img"
        aria-label="Enroulements primaire et secondaire de même orientation"
      >
        <path
          fill="none"
          d="M75 26H156v5 q27 10 0 20 q27 10 0 20 q27 10 0 20 q27 10 0 20 v5H75 M285 26H204v5 q-27 10 0 20 q-27 10 0 20 q-27 10 0 20 q-27 10 0 20 v5H285 M176 26V116M184 26V116"
        />
        <circle cx="142" cy="36" r="2" />
        <circle cx="218" cy="36" r="2" />
        <text x="109" y="16">
          N₁ = {v[1]}
        </text>
        <text x="251" y="16">
          N₂ = {v[2]}
        </text>
        <text x="106" y="76">
          {v[0]} V
        </text>
        <text x="254" y="76">
          {format((v[0] * v[2]) / v[1])} V
        </text>
        <path
          d="M60 116V26l-5 10m5-10 5 10M300 116V26l-5 10m5-10 5 10"
          fill="none"
          stroke="#dc7c36"
        />
      </svg>
    );
  if (mode === "flux")
    return (
      <svg
        className="diagram"
        viewBox="0 0 360 152"
        role="img"
        aria-label="Spire dans un champ uniforme, normale inclinée par rapport au champ"
      >
        {[44, 76, 108].map((y) => (
          <path
            key={y}
            d={`M30 ${y}h300l-9 -5m9 5-9 5`}
            fill="none"
            stroke="#79a395"
          />
        ))}
        <ellipse
          cx="153"
          cy="76"
          rx="26"
          ry="76"
          transform="rotate(-45 153 76)"
          fill="#f3c57244"
          stroke="#b86926"
          strokeWidth="4"
        />
        <path
          d="M153 76l61 -61 -3 12m3-12 -12 3M187 76q0 -16 -10 -24"
          fill="none"
        />
        <text x="193" y="62">
          θ
        </text>
        <text x="231" y="20">
          n
        </text>
        <text x="290" y="34">
          B
        </text>
        <text x="74" y="140">
          {v[3]} spire{v[3] === 1 ? "" : "s"}
        </text>
      </svg>
    );
  if (["scope", "sample"].includes(mode)) return null;
  function element(kind: string, x: number, y: number, vertical = false) {
    return (
      <g transform={`translate(${x} ${y})`}>
        <g transform={vertical ? "rotate(90)" : ""} fill="#fff">
          <rect
            x="-25"
            y="-2"
            width="50"
            height="4"
            stroke="none"
            fill="#f6faf8"
          />
          {kind === "C" ? (
            <path d="M-25 0H-5M-5 -16V16M5 -16V16M5 0H25" />
          ) : kind === "L" ? (
            <path
              fill="none"
              d="M-25 0h5q5 -23 10 0q5 -23 10 0q5 -23 10 0q5 -23 10 0h5"
            />
          ) : kind === "E′" ? (
            <>
              <path d="M-25 0H25" />
              <circle r="16" />
            </>
          ) : (
            <rect x="-25" y="-8" width="50" height="16" />
          )}
        </g>
        <text x={vertical ? 27 : 0} y={vertical ? 4 : -16}>
          {kind}
        </text>
      </g>
    );
  }
  const free = mode === "rlc";
  return (
    <svg
      className="diagram"
      viewBox="0 0 360 148"
      role="img"
      aria-label={experiments[mode].name}
    >
      <path d="M60 81V34H278V126H60V81" fill="none" />
      {!free && (
        <>
          <circle cx="60" cy="80" r="19" fill="white" />
          <text x="60" y="85">
            {ac ? "∿" : "+"}
          </text>
          <text x="27" y="85">
            {ac ? "uₑ" : v[0] + " V"}
          </text>
        </>
      )}
      {isParallel ? (
        <>
          <path d="M170 34V126" />
          {element("R₁", 170, 80, true)}
        </>
      ) : (
        element(top, rlc ? 146 : 174, 34)
      )}
      {rlc && element("L", 222, 34)}
      {element(end, 278, 80, true)}
      <path d="M86 34h25l-8 -5m8 5-8 5" fill="none" />
      <text x="99" y="23">
        i
      </text>
      <path d="M333 122V38l-4 9m4-9 4 9" stroke="#dc7c36" fill="none" />
      <text x="318" y="58">
        {ac ? "uₛ" : "u"}
      </text>
    </svg>
  );
}
export function Chart({ plot: p }: { plot: Plot }) {
  const n = p.dots ? 4 : 500;
  const xs = Array.from({ length: n + 1 }, (_, i) =>
    p.log ? p.min! * (p.max / p.min!) ** (i / n) : p.max * (i / n),
  );
  const ys = p.curves.map((c) => xs.map(c)),
    all = ys.flat(),
    min = Math.min(0, ...all),
    max = Math.max(0, ...all);
  const X = (i: number) => 54 + (352 * i) / n,
    Y = (y: number) => 162 - ((y - min) * 126) / (max - min || 1);
  const [pos, setPos] = useState(0.5);
  const cursor = Math.round(pos * n);
  const colors = ["#69ead1", "#ffc36a"];
  const tick = (v: number) =>
    Number(v.toPrecision(3)).toString().replace(".", ",");
  return (
    <div className="graph">
      <svg
        viewBox="0 0 432 218"
        role="img"
        aria-label={p.y + " en fonction de " + p.x}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setPos(
            Math.min(
              1,
              Math.max(
                0,
                (((e.clientX - box.left) * 432) / box.width - 54) / 352,
              ),
            ),
          );
        }}
      >
        <text x="9" y="18">
          {p.y}
        </text>
        <text x="406" y="205" textAnchor="end">
          {p.x}
        </text>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path
              stroke="#446160"
              d={`M54 ${36 + i * 31.5}H406M${54 + i * 88} 36V162`}
            />
            <text x="48" textAnchor="end" y={40 + i * 31.5}>
              {tick(max - ((max - min) * i) / 4)}
            </text>
            <text x={54 + i * 88} y="181" textAnchor="middle">
              {tick(xs[(i * n) / 4])}
            </text>
          </g>
        ))}
        <path d={`M54 ${Y(0)}H406`} stroke="#9aafab" />
        {ys.map((arr, j) =>
          p.dots ? (
            arr.map((y, i) => (
              <path
                key={i}
                stroke={colors[j]}
                strokeWidth="6"
                d={`M${X(i) + j * 8 - 4} 162V${Y(y)}`}
              />
            ))
          ) : (
            <polyline
              key={j}
              stroke={colors[j]}
              strokeWidth="2.4"
              points={arr.map((y, i) => X(i) + "," + Y(y)).join(" ")}
              fill="none"
            />
          ),
        )}
        <path d={`M${X(cursor)} 30V166`} stroke="white" strokeDasharray="3 4" />
      </svg>
      <input
        aria-label={"Curseur " + p.x}
        type="range"
        min="0"
        max={n}
        value={cursor}
        onChange={(e) => setPos(+e.target.value / n)}
      />
      <div>
        {p.x} · {format(xs[cursor])}{" "}
        {ys.map((arr, j) => (
          <span key={j} style={{ color: colors[j] }}>
            {p.labels[j]} · {format(arr[cursor])}
          </span>
        ))}
      </div>
    </div>
  );
}
export default function Lab({ chapter }: { chapter?: number }) {
  const { data, set } = useStore();
  const [selected, select] = useState(chapter ? chapters[chapter - 1].lab : "");
  const key = chapter ? selected : data.lab,
    exp = experiments[key],
    defaults = exp.controls.map((c) => c[4]),
    values = data.settings[key] ?? defaults;
  const { metrics, plots } = exp.compute(...values);
  function change(v: number[]) {
    set((d) => ({ ...d, settings: { ...d.settings, [key]: v } }));
  }
  return (
    <>
      {!chapter && <h1>Laboratoire</h1>}
      <section className={"card pad bench " + (chapter ? "" : "standalone")}>
        <div className="stack">
          <h2>
            <Activity /> {chapter ? "Laboratoire" : "Montage"}
          </h2>
          <select
            aria-label="Expérience"
            value={key}
            onChange={(e) => {
              const k = e.target.value;
              if (chapter) select(k);
              else set((d) => ({ ...d, lab: k }));
            }}
          >
            {Object.entries(experiments).map(([k, e]) => (
              <option key={k} value={k}>
                {e.name}
              </option>
            ))}
          </select>
          <Diagram mode={key} values={values} />
          <div>
            {exp.controls.map(([name, min, max, step, , unit], i) => (
              <label className="control" key={name}>
                <span className="between">
                  {name}
                  <b>
                    {format(values[i])} {unit}
                  </b>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={values[i]}
                  onChange={(e) =>
                    change(
                      values.map((v, j) => (i === j ? +e.target.value : v)),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <button className="inline" onClick={() => change(defaults)}>
            <RotateCcw size={15} />
            Réinitialiser le montage
          </button>
          <p className="tip">{exp.tip}</p>
        </div>
        <div className="stack">
          <div className="readings">
            {metrics.map(([k, x, u]) => (
              <div key={k}>
                {k}
                <b>
                  {format(x)} {u}
                </b>
              </div>
            ))}
          </div>
          {plots.map((p) => (
            <Chart key={key + p.y} plot={p} />
          ))}
          {!chapter &&
            chapters.map(
              (c, i) =>
                c.lab === key && (
                  <Link className="inline" key={i} to={url(i + 1)}>
                    {num(i + 1)} · {c.title} →
                  </Link>
                ),
            )}
        </div>
      </section>
    </>
  );
}
