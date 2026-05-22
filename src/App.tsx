import { useEffect, type ReactNode } from "react";
import "./App.css";
import UploadPage from "./pages/UploadPage";
import SpecsPage from "./pages/SpecsPage";
import ResultPage from "./pages/ResultPage";
import NotFoundPage from "./pages/NotFoundPage";
import { getNavigationLocked, replace, usePathname } from "./navigation";
import { Link } from "./router";
import { setState } from "./store";

const normalizePathname = (pathname: string) => {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.replace(/\/+$/, "");
  return pathname;
};

function Redirect({ to }: { to: string }) {
  useEffect(() => {
    replace(to);
  }, [to]);

  return null;
}

function App() {
  const pathname = normalizePathname(usePathname());
  let content: ReactNode;

  if (pathname === "/") {
    content = <Redirect to="/upload" />;
  } else if (pathname === "/upload") {
    content = <UploadPage />;
  } else if (pathname === "/specs") {
    content = <SpecsPage />;
  } else if (pathname === "/result") {
    content = <ResultPage />;
  } else {
    content = <NotFoundPage />;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <Link
            to="/upload"
            className="app-brand"
            aria-label="На главную"
            onClick={(event) => {
              if (getNavigationLocked()) {
                event.preventDefault();
                return;
              }
              setState({ excelData: null, result: null, jobId: null });
            }}
          >
            <img
              className="app-brand__logo"
              src="/mireaGerb.png"
              alt=""
              aria-hidden="true"
            />
            <span className="app-brand__name">ССДАЧ</span>
          </Link>
        </div>
      </header>

      <main className="app-content">{content}</main>
    </div>
  );
}

export default App;
