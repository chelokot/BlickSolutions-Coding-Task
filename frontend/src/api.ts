import type { ShoppingItem } from "./types";

const defaultApiBaseUrl = "http://localhost:3001";

const normalizeBaseUrl = (value: string): string => {
  if (value.endsWith("/")) {
    return value.slice(0, -1);
  }
  return value;
};

const readApiBaseUrl = (): string => {
  const envValue = import.meta.env.VITE_API_URL;
  if (typeof envValue !== "string") {
    return defaultApiBaseUrl;
  }

  const trimmed = envValue.trim();
  if (trimmed.length === 0) {
    return defaultApiBaseUrl;
  }

  return normalizeBaseUrl(trimmed);
};

const apiBaseUrl = readApiBaseUrl();

const hasMessage = (value: unknown): value is { message: string } => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("message" in value)) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return typeof record.message === "string";
};

const readErrorMessage = async (response: Response): Promise<string> => {
  const contentType = response.headers.get("content-type");
  if (typeof contentType === "string" && contentType.includes("application/json")) {
    const data: unknown = await response.json();
    if (hasMessage(data)) {
      return data.message;
    }
  }

  const text = await response.text();
  if (text.length > 0) {
    return text;
  }

  if (response.statusText.length > 0) {
    return response.statusText;
  }

  return `Request failed with ${response.status}`;
};

type ApiRequestOptions = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
};

const buildRequestInit = (options: ApiRequestOptions): RequestInit => {
  const requestInit: RequestInit = {
    method: options.method,
    signal: options.signal,
  };

  if (typeof options.body !== "undefined") {
    requestInit.body = JSON.stringify(options.body);
    requestInit.headers = { "Content-Type": "application/json" };
  }

  return requestInit;
};

const requestJson = async <ResponseType>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<ResponseType> => {
  const response = await fetch(`${apiBaseUrl}${path}`, buildRequestInit(options));

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(message);
  }

  return (await response.json()) as ResponseType;
};

const requestVoid = async (
  path: string,
  options: ApiRequestOptions = {}
): Promise<void> => {
  const response = await fetch(`${apiBaseUrl}${path}`, buildRequestInit(options));

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(message);
  }
};

export const fetchItems = (signal?: AbortSignal): Promise<ShoppingItem[]> =>
  requestJson("/items", { signal });

export const createItem = (name: string): Promise<ShoppingItem> =>
  requestJson("/items", {
    method: "POST",
    body: { name },
  });

export const updateItem = (id: string, bought: boolean): Promise<ShoppingItem> =>
  requestJson(`/items/${id}`, {
    method: "PUT",
    body: { bought },
  });

export const deleteItem = (id: string): Promise<void> =>
  requestVoid(`/items/${id}`, {
    method: "DELETE",
  });
