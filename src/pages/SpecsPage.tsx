import { useEffect, useState } from "react";
import { useAppState, setState } from "../store";
import { navigate, replace } from "../navigation";
import {
  startRecommendJob,
  type ExcelSpecsResponse,
  type Priority,
  type SpecItem,
} from "../api/client";
import erroricon from "/error.png";
import back from "/left.png";

type Choice = "mandatory" | "important" | null;

const initialChoicesFromExcel = (
  excel: ExcelSpecsResponse
): Record<number, Choice> => {
  const choices: Record<number, Choice> = {};
  excel.specs.forEach((spec, idx) => {
    if (spec.priority === "mandatory") choices[idx] = "mandatory";
    else if (spec.priority === "important") choices[idx] = "important";
  });
  return choices;
};

export default function SpecsPage() {
  const { excelData } = useAppState();
  const [choices, setChoices] = useState<Record<number, Choice>>(() =>
    excelData ? initialChoicesFromExcel(excelData) : {}
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!excelData) {
      replace("/upload");
    }
  }, [excelData]);

  // Если excelData приехала позже (например, после редиректа) — заполним выбор
  // из присланного priority. Делаем это ровно один раз на смену excelData.
  useEffect(() => {
    if (excelData) {
      setChoices(initialChoicesFromExcel(excelData));
    }
  }, [excelData]);

  if (!excelData) return null;

  const toggle = (idx: number, next: Choice) => {
    setChoices((prev) => {
      const current = prev[idx] ?? null;
      const updated = { ...prev };
      if (current === next) {
        delete updated[idx];
      } else if (next === null) {
        delete updated[idx];
      } else {
        updated[idx] = next;
      }
      return updated;
    });
  };

  const handleSubmit = async () => {
    setError("");
    try {
      setLoading(true);
      const specs: SpecItem[] = excelData.specs.map((spec, idx) => {
        const choice = choices[idx];
        let priority: Priority = "optional";
        if (choice === "mandatory") priority = "mandatory";
        else if (choice === "important") priority = "important";
        return {
          characteristic: spec.characteristic,
          value: spec.value,
          unit_of_measurement: spec.unit_of_measurement,
          priority,
        };
      });

      const job = await startRecommendJob({
        product: excelData.product,
        specs,
      });

      setState({ jobId: job.job_id, result: null });
      navigate("/result");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Не удалось отправить запрос."
      );
    } finally {
      setLoading(false);
    }
  };

  const mandatoryCount = Object.values(choices).filter((c) => c === "mandatory")
    .length;
  const importantCount = Object.values(choices).filter((c) => c === "important")
    .length;

  return (
    <div className="app-body app-body--wide">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "10px",
        }}
      >
        <button
          className="back-button"
          style={{ background: "transparent", border: "0", padding: 0 }}
          onClick={() => {
            setState({ excelData: null });
            navigate("/upload");
          }}
          disabled={loading}
          aria-label="Назад"
        >
          <img src={back} alt="" />
        </button>
        <h3 style={{ color: "#cfcfcf", margin: 0 }}>
          {excelData.product || "Характеристики"}
          <div className="subtitle">
            Отметьте характеристики как «обязательное» или «важное». Можно ни
            одну.
          </div>
        </h3>
      </div>

      <div
        style={{
          color: "rgba(255,255,255,0.65)",
          fontSize: "13px",
          marginBottom: "16px",
        }}
      >
        Выбрано: <b style={{ color: "#ffd4d4" }}>{mandatoryCount}</b>{" "}
        обязательных, <b style={{ color: "#ffeaa7" }}>{importantCount}</b>{" "}
        важных, остальные — optional.
      </div>

      <div>
        {excelData.specs.map((spec, idx) => {
          const choice = choices[idx] ?? null;
          const cardClass =
            choice === "mandatory"
              ? "spec-card spec-card--mandatory"
              : choice === "important"
              ? "spec-card spec-card--important"
              : "spec-card";

          return (
            <div key={`${spec.characteristic}-${idx}`} className={cardClass}>
              <div className="spec-card__main">
                <span className="spec-card__name">{spec.characteristic}</span>
                {(spec.value || spec.unit_of_measurement) && (
                  <span className="spec-card__value">
                    {spec.value || "—"}
                    {spec.unit_of_measurement && (
                      <span className="spec-card__value-unit">
                        {spec.unit_of_measurement}
                      </span>
                    )}
                  </span>
                )}
              </div>
              <div className="priority-toggle">
                <button
                  type="button"
                  className={`priority-button priority-button--mandatory ${
                    choice === "mandatory" ? "priority-button--active" : ""
                  }`}
                  onClick={() => toggle(idx, "mandatory")}
                  disabled={loading}
                >
                  Обязательное
                </button>
                <button
                  type="button"
                  className={`priority-button priority-button--important ${
                    choice === "important" ? "priority-button--active" : ""
                  }`}
                  onClick={() => toggle(idx, "important")}
                  disabled={loading}
                >
                  Важное
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: "24px", display: "flex", gap: "12px" }}>
        {loading ? (
          <button
            className="submit-button-disabled"
            disabled
            style={{ width: "220px" }}
          >
            <span className="spinner" /> Отправляем…
          </button>
        ) : (
          <button
            className="submit-button"
            onClick={handleSubmit}
            style={{ width: "220px" }}
          >
            Отправить на анализ
          </button>
        )}
      </div>

      {error && (
        <div className="error" style={{ marginTop: "12px" }}>
          <img src={erroricon} alt="" />
          {error}
        </div>
      )}
    </div>
  );
}
