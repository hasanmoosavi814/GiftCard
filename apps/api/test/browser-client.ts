import { randomInt, randomUUID } from "node:crypto";

export const ALLOWED_ORIGIN = "http://localhost:3000";
export const PASSWORD = "correct-horse-battery-1";

export const uniqueEmail = () => `${randomUUID()}@example.test`;

const randomIp = () =>
  `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

type RequestOptions = {
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
};

export class BrowserClient {
  readonly cookies = new Map<string, string>();
  csrfToken = "";
  readonly ip = randomIp();
  private signal?: AbortSignal;

  constructor(private readonly url: string) {}

  withSignal(signal: AbortSignal): BrowserClient {
    const copy = this.clone();
    copy.signal = signal;
    return copy;
  }

  clone(url = this.url): BrowserClient {
    const copy = new BrowserClient(url);
    for (const [name, value] of this.cookies) copy.cookies.set(name, value);
    copy.csrfToken = this.csrfToken;
    return copy;
  }

  get(path: string, headers: Record<string, string> = {}) {
    return this.send("GET", path, { headers });
  }

  post(path: string, body?: unknown, headers: Record<string, string> = {}) {
    return this.send("POST", path, {
      body,
      headers: {
        Origin: ALLOWED_ORIGIN,
        "X-CSRF-Token": this.csrfToken,
        ...headers,
      },
    });
  }

  async fetchCsrfToken() {
    const { json } = await this.get("/auth/csrf");
    this.csrfToken = String(json.csrfToken);
    return this;
  }

  async send(method: string, path: string, options: RequestOptions) {
    const response = await fetch(`${this.url}/api/v1${path}`, {
      method,
      signal: this.signal,
      headers: {
        "X-Forwarded-For": this.ip,
        Cookie: [...this.cookies].map((pair) => pair.join("=")).join("; "),
        "Content-Type": "application/json",
        ...options.headers,
      },
      body:
        options.rawBody ??
        (options.body === undefined ? undefined : JSON.stringify(options.body)),
    });

    const setCookies = response.headers.getSetCookie();
    for (const cookie of setCookies) {
      const [pair] = cookie.split(";");
      const separator = pair.indexOf("=");
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }

    const text = await response.text();
    const json = (text ? JSON.parse(text) : {}) as Record<string, unknown>;
    return {
      status: response.status,
      headers: response.headers,
      setCookies,
      text,
      json,
    };
  }
}

export const registerClient = async (url: string) => {
  const client = await new BrowserClient(url).fetchCsrfToken();
  const { status, json } = await client.post("/auth/register", {
    email: uniqueEmail(),
    password: PASSWORD,
  });
  if (status !== 201) throw new Error(`Registration failed with ${status}.`);

  return { client, userId: String(json.id) };
};
