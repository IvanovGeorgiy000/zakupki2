// В dev фронт ходит через Vite-прокси (см. vite.config.ts) — это убирает CORS.
// В прод-сборке запросы летят напрямую на backend.
export const API_BASE = import.meta.env.DEV ? "/api" : "https://api.custom.g-309.ru";

export type Priority = "mandatory" | "important" | "optional" | "unimportant";

export type SpecItem = {
  characteristic: string;
  priority: Priority;
  value: string;
  unit_of_measurement: string;
};

export type ExcelSpecsResponse = {
  product: string;
  specs: SpecItem[];
};

export type RecommendValue = {
  is_present: boolean;
  value: string;
  unit_of_measurement: string;
};

export type RecommendCharacteristic = {
  characteristic: string;
  type?: string;
  is_required?: boolean;
  values: RecommendValue[];
  confidence?: number;
};

export type RecommendCandidate = {
  name: string;
  description?: string;
  price: number | null;
  currency?: string;
  price_status?: string;
  link?: string;
  reasoning?: string;
  characteristics: RecommendCharacteristic[];
};

export type RecommendResult = {
  product: string;
  result: RecommendCandidate[];
  raw_result?: string;
};

export type JobCreatedResponse = {
  job_id: string;
  status: string;
  status_url: string;
  result_url: string;
};

export type JobStatusResponse = {
  job_id: string;
  status: string;
  product: string;
  created_at: string;
  updated_at: string;
  error?: string | null;
};

export type JobResultResponse = {
  job_id: string;
  status: string;
  result?: RecommendResult | null;
  error?: string | null;
};

const isRecord = (item: unknown): item is Record<string, unknown> =>
  Boolean(item && typeof item === "object" && !Array.isArray(item));

const extractErrorMessage = async (res: Response): Promise<string> => {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const payload = await res.json().catch(() => null);
    if (isRecord(payload)) {
      const detail = payload.detail;
      if (Array.isArray(detail)) {
        const joined = detail
          .map((entry) => {
            if (!isRecord(entry)) return "";
            const loc = Array.isArray(entry.loc) ? entry.loc.join(".") : "";
            const msg = typeof entry.msg === "string" ? entry.msg : "";
            return loc ? `${loc}: ${msg}`.trim() : msg;
          })
          .filter(Boolean)
          .join("; ");
        if (joined) return joined;
      }
      if (typeof detail === "string") return detail;
      if (typeof payload.message === "string") return payload.message;
    }
  } else {
    const text = await res.text().catch(() => "");
    if (text) return text;
  }
  return `Ошибка запроса: ${res.status}`;
};

export async function uploadExcel(file: File): Promise<ExcelSpecsResponse> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_BASE}/excel-to-json`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) throw new Error(await extractErrorMessage(res));
  return (await res.json()) as ExcelSpecsResponse;
}

export async function startRecommendJob(payload: {
  product: string;
  specs: SpecItem[];
}): Promise<JobCreatedResponse> {
  const res = await fetch(`${API_BASE}/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(await extractErrorMessage(res));
  return (await res.json()) as JobCreatedResponse;
}

export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  const res = await fetch(`${API_BASE}/jobs/${jobId}/status`);
  if (!res.ok) throw new Error(await extractErrorMessage(res));
  return (await res.json()) as JobStatusResponse;
}

export async function getJobResult(jobId: string): Promise<JobResultResponse> {
  const res = await fetch(`${API_BASE}/jobs/${jobId}/result`);
  if (!res.ok) throw new Error(await extractErrorMessage(res));
  return (await res.json()) as JobResultResponse;
}

export const isDoneStatus = (status: string) =>
  ["done", "completed", "success", "succeeded", "finished"].includes(status.toLowerCase());

export const isErrorStatus = (status: string) =>
  ["failed", "error", "canceled", "cancelled"].includes(status.toLowerCase());
