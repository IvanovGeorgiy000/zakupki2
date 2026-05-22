import { Link } from "../router";

export default function NotFoundPage() {
  return (
    <div className="app-body">
      <div className="page-card">
        <h2 className="page-title">404 — страница не найдена</h2>
        <p className="page-text">Такого раздела нет, вернитесь на главную.</p>
        <div className="page-actions">
          <Link to="/upload" className="submit-button">
            На главную
          </Link>
        </div>
      </div>
    </div>
  );
}
