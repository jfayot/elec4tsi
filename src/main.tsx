import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  useLocation,
} from "react-router-dom";
import { get, set as save } from "idb-keyval";
import {
  Settings,
  GraduationCap,
  Map,
  ChartNoAxesColumn,
  Activity,
  X,
  Download,
  Upload,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { Store, useStore } from "./state";
import { empty, parseData, type Data } from "./model";
import { Home, Stats } from "./Home";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./styles.css";
const Course = lazy(() => import("./Course"));
const Laboratoire = lazy(() => import("./Lab"));
function Preferences() {
  const { data, set } = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, msg] = useState("");
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    a.download = "elec4tsi-progression.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function replace(value: Data) {
    if (
      !confirm(
        "Remplacer toute la progression et les brouillons de ce navigateur ?",
      )
    )
      return;
    set(value);
    location.hash = "/";
    dialog.current?.close();
  }
  return (
    <>
      <button
        className="gear"
        title="Paramètres"
        aria-label="Paramètres"
        onClick={() => {
          msg("");
          dialog.current?.showModal();
        }}
      >
        <Settings size={21} />
      </button>
      <dialog ref={dialog}>
        <div className="between">
          <h2>Mes données</h2>
          <button aria-label="Fermer" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          Votre progression et vos réglages sont enregistrés dans ce navigateur.
          Exportez-les pour les retrouver sur un autre appareil.
        </p>
        <button className="outline" onClick={download}>
          <Download />
          Exporter ma progression
        </button>
        <label className="outline">
          <Upload />
          Importer un fichier JSON
          <input
            className="sr-only"
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                replace(parseData(await f.text()));
              } catch {
                msg("Fichier incompatible. Vos données sont intactes.");
              }
            }}
          />
        </label>
        <button className="outline danger" onClick={() => replace(empty())}>
          <Trash2 />
          Tout réinitialiser
        </button>
        <p role="alert">{error}</p>
      </dialog>
    </>
  );
}
function App({ initial, warning }: { initial: Data; warning: boolean }) {
  const [data, set] = useState(initial);
  const [failed, fail] = useState(warning);
  const [saved, savedData] = useState(initial);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (data !== initial)
      save("elec4tsi:progress", data)
        .then(() => savedData(data))
        .catch(() => fail(true));
  }, [data]);
  return (
    <Store.Provider value={{ data, set }}>
      <header>
        <div className="wrap">
          <Link to="/" className="brand">
            <img src="./logo.svg" alt="" />
            Elec<span>4</span>TSI
          </Link>
          <nav>
            {(
              [
                ["/", "Parcours", Map],
                ["/acquis", "Mes acquis", ChartNoAxesColumn],
                ["/laboratoire", "Laboratoire", Activity],
              ] as const
            ).map(([path, label, Icon]) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  isActive || (path === "/" && pathname.startsWith("/chapitre"))
                    ? "active"
                    : ""
                }
              >
                <Icon />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="tools">
            <span>
              <GraduationCap />
              TSI 1ʳᵉ année
            </span>
            <Preferences />
            <small role="status" className="sr-only">
              {failed
                ? "Sauvegarde indisponible"
                : data === saved
                  ? "Progression enregistrée"
                  : "Enregistrement…"}
            </small>
          </div>
        </div>
      </header>
      {failed && (
        <p role="alert" className="wrap danger">
          Sauvegarde locale indisponible. Exportez vos données dans les
          paramètres.
        </p>
      )}
      <main className="wrap">
        <Suspense fallback={<p>Chargement…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/acquis" element={<Stats />} />
            <Route
              path="/chapitre/:id/:step"
              element={<Course key={pathname} />}
            />
            <Route path="/laboratoire" element={<Laboratoire />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="wrap between">
        <span>Elec4TSI · Électricité en prépa</span>
        <a
          href="https://www.education.gouv.fr/bo/21/Hebdo30/ESRS2111438A.htm"
          target="_blank"
          rel="noreferrer"
        >
          Programme officiel <ArrowUpRight size={15} />
        </a>
      </footer>
    </Store.Provider>
  );
}
async function start() {
  let initial = empty(),
    warning = false;
  try {
    const d = await get("elec4tsi:progress");
    if (d) initial = parseData(JSON.stringify(d));
  } catch {
    warning = true;
  }
  createRoot(document.querySelector("#root")!).render(
    <HashRouter>
      <App initial={initial} warning={warning} />
    </HashRouter>,
  );
}
start();
