function renderStatusPage({
  title,
  heading,
  message,
  requestId,
  errorCode,
}: {
  title: string;
  heading: string;
  message: string;
  requestId: string;
  errorCode: string;
}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { color-scheme: dark; font: 15px/1.6 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #0b0b14; color: #f7f5ff; }
      * { box-sizing: border-box; }
      body { display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      main { width: 100%; max-width: 34rem; text-align: center; }
      .brand { color: #b9a3ff; font-size: .75rem; font-weight: 700; letter-spacing: .22em; text-transform: uppercase; }
      h1 { margin: 1rem 0 .75rem; font-size: clamp(2rem, 8vw, 3rem); line-height: 1.15; }
      p { margin: 0; color: #a6a3b5; }
      a { display: inline-block; margin-top: 1.5rem; padding: .65rem 1rem; border: 1px solid #39324d; border-radius: .75rem; color: #f7f5ff; text-decoration: none; }
      a:hover { background: #191626; }
    </style>
  </head>
  <body>
    <main>
      <div class="brand">CodeForge</div>
      <h1>${heading}</h1>
      <p>${message}</p>
      <section aria-label="Error reference" style="margin:24px auto 0;padding:14px;border:1px solid #39324d;border-radius:12px;text-align:left;max-width:26rem">
        <p style="font-size:10px;letter-spacing:.14em;text-transform:uppercase">Error Code</p>
        <p style="font-family:ui-monospace,monospace;overflow-wrap:anywhere">${errorCode}</p>
        <p style="margin-top:10px;font-size:10px;letter-spacing:.14em;text-transform:uppercase">Request ID</p>
        <p style="font-family:ui-monospace,monospace;overflow-wrap:anywhere">${requestId}</p>
      </section>
      <a href="/">Go to homepage</a>
    </main>
  </body>
</html>`;
}

export function renderErrorPage({
  requestId,
  errorCode,
}: {
  requestId: string;
  errorCode: string;
}) {
  const safeRequestId = requestId.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);
  const safeErrorCode = errorCode.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <meta name="theme-color" content="#080b08" />
    <title>500 — Something went wrong | CodeForgeDev</title>
    <style>
      :root { color-scheme: dark; font: 15px/1.6 "DM Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #080b08; color: #e9eee7; }
      * { box-sizing: border-box; }
      body { display: grid; min-height: 100vh; min-height: 100svh; place-items: center; margin: 0; padding: 24px; background: radial-gradient(ellipse at 50% 15%, rgba(117,237,112,.07), transparent 55%), #080b08; }
      main { width: 100%; max-width: 448px; padding: clamp(30px, 6vw, 40px); border: 1px solid rgba(190,214,184,.15); border-radius: 22px; background: rgba(10,16,11,.82); box-shadow: 0 24px 80px rgba(0,0,0,.32); text-align: center; }
      .brand { color: #b7fc78; font-size: 11px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; }
      .code { margin: 12px 0 0; color: #b7fc78; font-family: "Space Grotesk", "DM Sans", ui-sans-serif, system-ui, sans-serif; font-size: clamp(4.5rem, 16vw, 6rem); font-weight: 700; letter-spacing: -.07em; line-height: 1; }
      h1 { margin: 14px 0 8px; font-size: clamp(1.2rem, 5vw, 1.5rem); line-height: 1.25; letter-spacing: -.03em; }
      .message { margin: 0; color: #a8b2a5; font-size: .9rem; }
      .working {
        display: flex;
        width: fit-content;
        align-items: center;
        gap: 13px;
        margin: 32px auto 0;
        padding: 12px 17px;
        border: 1px solid rgba(190,214,184,.13);
        border-radius: 12px;
        background: rgba(255,255,255,.035);
        text-align: left;
      }
      .working-icon {
        display: grid;
        width: 38px;
        height: 38px;
        flex: 0 0 auto;
        place-items: center;
        border: 1px solid rgba(117,237,112,.16);
        border-radius: 10px;
        background: rgba(96,255,95,.075);
        color: #b7fc78;
      }
      .working-title { color: #e9eee7; font-size: 12px; font-weight: 650; }
      .working-note { margin-top: 2px; color: #9aa69a; font-size: 11px; }
      .status-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        margin-top: 30px;
        padding: 11px 17px;
        border: 1px solid rgba(117,237,112,.48);
        border-radius: 10px;
        background: rgba(96,255,95,.13);
        color: #d5f4cc;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
        transition: border-color .2s ease, background .2s ease, transform .2s ease;
      }
      .status-link:hover {
        border-color: rgba(117,237,112,.75);
        background: rgba(96,255,95,.19);
        transform: translateY(-1px);
      }
      .home-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        margin-top: 30px;
        padding: 11px 17px;
        border: 1px solid rgba(117,237,112,.30);
        border-radius: 10px;
        background: rgba(96,255,95,.09);
        color: #d5f4cc;
        font-size: 13px;
        font-weight: 650;
        text-decoration: none;
        transition: border-color .2s ease, background .2s ease, transform .2s ease;
      }
      .home-link:hover {
        border-color: rgba(117,237,112,.58);
        background: rgba(96,255,95,.14);
        transform: translateY(-1px);
      }
      footer {
        margin-top: 38px;
        padding-top: 20px;
        border-top: 1px solid rgba(190,214,184,.12);
        color: #7f8c7e;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: .18em;
        text-transform: uppercase;
      }
      @keyframes orbit-spin { to { transform: rotate(360deg); } }
      @keyframes pulse { 0%,100% { opacity: .55; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.08); } }
      @media (max-width: 540px) {
        body { padding: 18px; }
        main { border-radius: 15px; }
        .message { font-size: 14px; }
        footer { margin-top: 30px; font-size: 9px; letter-spacing: .13em; }
      }
      @media (prefers-reduced-motion: reduce) {
        .brand-mark::before, .status-dot { animation: none; }
.status-link, .home-link { transition: none; }
      }
    </style>
  </head>
  <body>
    <div class="network" aria-hidden="true"></div>
    <div class="orbit" aria-hidden="true"></div>
    <main>
      <div class="brand-mark"><img src="/codeforge-logo.webp" alt="CodeForge official logo" /></div>
      <div class="status"><span class="status-dot" aria-hidden="true"></span>Maintenance in progress</div>
      <p class="eyebrow">CodeForge / System status</p>
      <h1>We’ll be <span>back shortly.</span></h1>
      <p class="message">We’re making a few improvements behind the scenes. CodeForge is temporarily unavailable while this work is underway. Please check back soon — thanks for your patience.</p>
      <div class="working">
        <div class="working-icon" aria-hidden="true">↻</div>
        <div><div class="working-title">A little maintenance, a better experience</div><div class="working-note">Your work and data remain safe.</div></div>
      </div>
      <a class="status-link" href="/status">View status page <span aria-hidden="true">↗</span></a>
      <footer>CodeForge · Cloud · Systems · Security</footer>
    </main>
  </body>
</html>`;
}


export function renderForbiddenPage({ requestId }: { requestId: string }) {
  return renderStatusPage({
    requestId,
    errorCode: "CFD-AUTH-403",
    title: "403 — Access forbidden | CodeForge",
    heading: "403 — Access forbidden",
    message: "You don't have permission to access this resource. If you believe this is a mistake, contact the site administrator.",
  });
}

export function renderRateLimitPage({ requestId }: { requestId: string }) {
  return renderStatusPage({
    requestId,
    errorCode: "CFD-RATE-429",
    title: "429 — Too many requests | CodeForge",
    heading: "429 — Too many requests",
    message: "You've made too many requests in a short period. Please wait a moment before trying again.",
  });
}