import { useEffect, useState } from "react";
import { useAppState, setState, getState } from "../store";
import { navigate, replace } from "../navigation";
import {
  getJobResult,
  getJobStatus,
  isDoneStatus,
  isErrorStatus,
} from "../api/client";
import erroricon from "/error.png";
import back from "/left.png";

const POLL_INTERVAL_MS = 1500;
// Сетевые/HTTP-ошибки (5xx, ERR_NETWORK, и т.п.) не приводят к моментальному
// падению — даём ещё столько попыток подряд, и только после этого показываем
// ошибку пользователю. Не путать с «status: failed» в теле ответа — это
// прикладная ошибка, по ней останавливаемся сразу.
const MAX_CONSECUTIVE_ERRORS = 4;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

const formatPrice = (
  price: number | null | undefined,
  currency?: string | null
) => {
  if (price === null || price === undefined) return null;
  try {
    return new Intl.NumberFormat("ru-RU", {
      style: currency ? "currency" : "decimal",
      currency: currency || "RUB",
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${price}${currency ? " " + currency : ""}`;
  }
};

export default function ResultPage() {
  const { jobId, excelData, result } = useAppState();
  const [status, setStatus] = useState<string>("pending");
  const [error, setError] = useState("");
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    if (!jobId || !excelData) {
      replace("/upload");
    }
  }, [jobId, excelData]);

  // Polling /jobs/{id}/status в цикле, пока не придёт succeeded/error —
  // как в zakupki AnalyzerPage.waitForResult. Зависимость только от jobId,
  // чтобы цикл не прерывался при апдейте store.
  useEffect(() => {
    if (!jobId) return;
    // Если результат уже лежит в сторе (например, вернулись на страницу) —
    // не дёргаем сеть впустую.
    if (getState().result) return;

    let cancelled = false;
    let consecutiveErrors = 0;

    const waitForResult = async () => {
      while (!cancelled) {
        // === fetch status (с ретраем на сетевых/5xx-ошибках) ===
        let statusRes;
        try {
          statusRes = await getJobStatus(jobId);
          consecutiveErrors = 0;
        } catch (err) {
          if (cancelled) return;
          consecutiveErrors += 1;
          console.warn(
            `[recommend] /jobs/${jobId}/status failed`,
            `(${consecutiveErrors}/${MAX_CONSECUTIVE_ERRORS})`,
            err
          );
          if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
            throw err;
          }
          await wait(POLL_INTERVAL_MS);
          continue;
        }

        if (cancelled) return;
        setStatus(statusRes.status);
        console.debug("[recommend] /jobs status →", statusRes.status);

        // === error в самом ответе → не ретраим, сразу показываем ===
        if (isErrorStatus(statusRes.status)) {
          setError(statusRes.error || "Задача завершилась с ошибкой.");
          return;
        }

        // === done → тащим /result, тоже с ретраем ===
        if (isDoneStatus(statusRes.status)) {
          let attempts = 0;
          while (!cancelled) {
            try {
              const resultRes = await getJobResult(jobId);
              if (cancelled) return;
              if (resultRes.result) {
                setState({ result: resultRes.result });
                setCandidateIdx(0);
              } else {
                setError(resultRes.error || "Пустой результат.");
              }
              return;
            } catch (err) {
              if (cancelled) return;
              attempts += 1;
              console.warn(
                `[recommend] /jobs/${jobId}/result failed`,
                `(${attempts}/${MAX_CONSECUTIVE_ERRORS})`,
                err
              );
              if (attempts >= MAX_CONSECUTIVE_ERRORS) throw err;
              await wait(POLL_INTERVAL_MS);
            }
          }
          return;
        }

        await wait(POLL_INTERVAL_MS);
      }
    };

    waitForResult().catch((err) => {
      if (cancelled) return;
      console.error(err);
      setError(errorMessage(err, "Ошибка при опросе задачи."));
    });

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const candidates = result?.result ?? [];
  const candidate = candidates[candidateIdx] ?? null;

  if (!excelData || !jobId) return null;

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
          onClick={() => navigate("/specs")}
          aria-label="Назад"
        >
          <img src={back} alt="" />
        </button>
        <h3 style={{ color: "#cfcfcf", margin: 0 }}>
          {result?.product || excelData.product || "Результат"}
          <div className="subtitle">
            Сравнение исходных характеристик и предложений
          </div>
        </h3>
      </div>

      {!result && !error && (
        <div className="center-loading">
          <span className="spinner" /> Ждём результат… статус: {status}
        </div>
      )}

      {error && (
        <div className="error" style={{ marginTop: "12px" }}>
          <img src={erroricon} alt="" />
          {error}
        </div>
      )}

      {result && candidates.length === 0 && !error && (
        <div className="page-card" style={{ marginTop: "20px" }}>
          <div className="page-text">Подходящих кандидатов не нашлось.</div>
        </div>
      )}

      {result && candidates.length > 0 && (
        <>
          <div className="compare-toolbar">
            <div className="compare-pager">
              <button
                type="button"
                className="compare-pager__arrow"
                onClick={() => setCandidateIdx((i) => Math.max(0, i - 1))}
                disabled={candidateIdx === 0}
                aria-label="Предыдущий кандидат"
              >
                ‹
              </button>
              <span className="compare-pager__counter">
                {candidateIdx + 1} / {candidates.length}
              </span>
              <button
                type="button"
                className="compare-pager__arrow"
                onClick={() =>
                  setCandidateIdx((i) =>
                    Math.min(candidates.length - 1, i + 1)
                  )
                }
                disabled={candidateIdx === candidates.length - 1}
                aria-label="Следующий кандидат"
              >
                ›
              </button>
            </div>
          </div>

          {candidate && (
            <div className="candidate-summary">
              <h4 className="candidate-summary__name">{candidate.name}</h4>
              <div className="candidate-summary__meta">
                <span className="candidate-summary__price">
                  {formatPrice(candidate.price, candidate.currency) ??
                    "Цена не указана"}
                </span>
                {candidate.price_status && (
                  <span>статус: {candidate.price_status}</span>
                )}
                {candidate.link && (
                  <a
                    href={candidate.link}
                    target="_blank"
                    rel="noreferrer"
                    className="candidate-summary__link"
                  >
                    {candidate.link}
                  </a>
                )}
              </div>
              {candidate.reasoning && (
                <div className="candidate-summary__reason">
                  {candidate.reasoning}
                </div>
              )}
            </div>
          )}

          <div className="compare-grid">
            <div className="compare-grid__header">Исходные характеристики</div>
            <div className="compare-grid__header">Характеристики предложения</div>

            <div className="compare-column">
              {excelData.specs.map((spec, idx) => {
                const priority = spec.priority;
                const cls = `compare-cell ${
                  priority === "mandatory" ? "compare-cell--mandatory" : ""
                } ${priority === "important" ? "compare-cell--important" : ""}`;
                return (
                  <div
                    key={`orig-${idx}-${spec.characteristic}`}
                    className={cls}
                  >
                    <div className="compare-cell__name">
                      {spec.characteristic}
                    </div>
                    <div className="compare-cell__value">
                      {spec.value || "—"}
                      {spec.unit_of_measurement && (
                        <span className="compare-cell__unit">
                          {spec.unit_of_measurement}
                        </span>
                      )}
                    </div>
                    {priority === "mandatory" && (
                      <div className="compare-cell__badges">
                        <span className="compare-cell__badge compare-cell__badge--mandatory">
                          обязательное
                        </span>
                      </div>
                    )}
                    {priority === "important" && (
                      <div className="compare-cell__badges">
                        <span className="compare-cell__badge compare-cell__badge--important">
                          важное
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="compare-column">
              {candidate?.characteristics.map((c, idx) => (
                <div
                  key={`cand-${idx}-${c.characteristic}`}
                  className="compare-cell"
                >
                  <div className="compare-cell__name">{c.characteristic}</div>
                  {c.values.length > 0 ? (
                    c.values.map((v, i) => (
                      <span key={i} className="compare-cell__value">
                        {v.value || "—"}
                        {v.unit_of_measurement && (
                          <span className="compare-cell__unit">
                            {v.unit_of_measurement}
                          </span>
                        )}
                      </span>
                    ))
                  ) : (
                    <span className="compare-cell__empty">—</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
