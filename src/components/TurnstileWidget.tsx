import { useEffect, useId, useState, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId: string) => void;
      remove?: (widgetId: string) => void;
    };
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Verification is only available in a browser."));
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-codeforge-turnstile="true"]');
    const script = existing ?? document.createElement("script");
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (error) {
        scriptPromise = null;
        reject(error);
      } else if (window.turnstile) {
        resolve();
      } else {
        scriptPromise = null;
        reject(new Error("Cloudflare verification loaded without its API."));
      }
    };
    const timeout = window.setTimeout(() => finish(new Error("Cloudflare verification took too long to load.")), 15000);
    script.addEventListener("load", () => finish(), { once: true });
    script.addEventListener("error", () => finish(new Error("Cloudflare verification could not be loaded. Check network or content-blocking settings.")), { once: true });
    if (!existing) {
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.dataset.codeforgeTurnstile = "true";
      document.head.appendChild(script);
    } else if (window.turnstile) {
      finish();
    }
  });
  return scriptPromise;
}

export function TurnstileWidget({
  action = "default",
  invisible = false,
  onToken,
}: {
  action?: string;
  invisible?: boolean;
  onToken: (token: string) => void;
}) {
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

  useEffect(() => {
    if (!siteKey) {
      setStatus("error");
      setErrorMessage("Human verification is not configured. Please contact the site administrator.");
      onToken("");
      return;
    }
    if (!containerRef.current) return;

    let widgetId: string | undefined;
    let cancelled = false;
    setStatus("loading");
    setErrorMessage("");
    onToken("");

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: "dark",
          action,
          ...(invisible ? { size: "invisible" } : {}),
          callback: (token: string) => {
            if (cancelled) return;
            setStatus("ready");
            setErrorMessage("");
            onToken(token);
          },
          "expired-callback": () => {
            if (cancelled) return;
            onToken("");
            setStatus("ready");
          },
          "error-callback": () => {
            if (cancelled) return;
            onToken("");
            setStatus("error");
            setErrorMessage("Cloudflare could not complete verification. Retry or check whether a browser extension or network filter is blocking it.");
          },
        });
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        onToken("");
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : "Unable to load Cloudflare verification.");
      });

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile?.remove) window.turnstile.remove(widgetId);
    };
  }, [siteKey, action, invisible, onToken, retryCount]);

  return (
    <div className="flex min-w-0 flex-col items-center gap-2" aria-live="polite">
      <div ref={containerRef} id={`turnstile-${id}`} className="flex min-h-[65px] max-w-full justify-center" />
      {status === "loading" && (
        <p className="text-center text-xs text-muted-foreground">Loading Cloudflare human verification…</p>
      )}
      {status === "error" && (
        <div className="flex max-w-full flex-col items-center gap-2 text-center">
          <p role="alert" className="text-xs text-red-300">{errorMessage}</p>
          {siteKey && (
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="rounded-lg border border-border/70 px-3 py-1.5 text-xs text-foreground transition hover:border-electric/50 hover:text-electric"
            >
              Retry verification
            </button>
          )}
        </div>
      )}
    </div>
  );
}
