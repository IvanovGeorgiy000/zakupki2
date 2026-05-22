import { useRef, useState } from "react";
import { uploadExcel } from "../api/client";
import { navigate } from "../navigation";
import { setState } from "../store";
import erroricon from "/error.png";

const isExcelFile = (file: File) => {
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".xlsx") ||
    name.endsWith(".xls") ||
    name.endsWith(".xlsm") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    file.type === "application/vnd.ms-excel"
  );
};

export default function UploadPage() {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragCounter = useRef(0);

  const handleFile = (next: File | null) => {
    if (!next) return;
    if (!isExcelFile(next)) {
      setError("Поддерживаются только Excel-файлы (.xlsx, .xls, .xlsm).");
      return;
    }
    setError("");
    setFile(next);
  };

  const handleConfirm = async () => {
    if (!file) return;
    try {
      setLoading(true);
      setError("");
      const data = await uploadExcel(file);
      setState({ excelData: data, result: null, jobId: null });
      navigate("/specs");
    } catch (err) {
      console.error(err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Не удалось обработать файл.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const onDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (loading) return;
    dragCounter.current += 1;
    if (event.dataTransfer?.items && event.dataTransfer.items.length > 0) {
      setDragActive(true);
    }
  };

  const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const onDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current = Math.max(0, dragCounter.current - 1);
    if (dragCounter.current === 0) setDragActive(false);
  };

  const onDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (loading) return;
    dragCounter.current = 0;
    setDragActive(false);
    const dropped = event.dataTransfer?.files?.[0];
    if (dropped) handleFile(dropped);
  };

  const onPickClick = () => {
    if (loading) return;
    inputRef.current?.click();
  };

  const onZoneClick = () => {
    // Если файл уже выбран — клик по зоне не открывает диалог,
    // чтобы пользователь мог нажать «Подтвердить» без случайного перевыбора.
    if (file || loading) return;
    onPickClick();
  };

  return (
    <div className="app-body">
      <div className="logo" />
      <div className="app-name">
        Система создания документации<br />аппаратной части
      </div>

      <div
        className={`drop-zone ${dragActive ? "drop-zone--active" : ""} ${
          loading ? "drop-zone--disabled" : ""
        }`}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={onZoneClick}
        role={file ? undefined : "button"}
        tabIndex={file ? -1 : 0}
        onKeyDown={(e) => {
          if (file) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onPickClick();
          }
        }}
      >
        {!file ? (
          <>
            <div className="drop-zone__title">Перетащите Excel-файл сюда</div>
            <div className="drop-zone__hint">
              или нажмите, чтобы выбрать файл с компьютера (.xlsx, .xls, .xlsm)
            </div>
            <button
              type="button"
              className="drop-zone__pick"
              onClick={(e) => {
                e.stopPropagation();
                onPickClick();
              }}
              disabled={loading}
            >
              Выбрать файл
            </button>
          </>
        ) : (
          <>
            <div className="drop-zone__title">Файл готов к отправке</div>
            <div className="drop-zone__filename">{file.name}</div>

            {loading ? (
              <div className="center-loading">
                <span className="spinner" /> Обрабатываем файл…
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap",
                  justifyContent: "center",
                }}
              >
                <button
                  type="button"
                  className="submit-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleConfirm();
                  }}
                >
                  Подтвердить
                </button>
                <button
                  type="button"
                  className="back-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReset();
                  }}
                >
                  Выбрать другой
                </button>
              </div>
            )}
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          className="file-input"
          accept=".xlsx,.xls,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          disabled={loading}
        />
      </div>

      {error && (
        <div
          className="error"
          style={{ marginTop: "18px", justifyContent: "center" }}
        >
          <img src={erroricon} alt="" />
          {error}
        </div>
      )}
    </div>
  );
}
