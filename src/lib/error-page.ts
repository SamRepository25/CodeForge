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
      .diagnostics { display: grid; gap: 12px; margin: 24px auto 0; padding: 16px; max-width: 100%; border: 1px solid rgba(190,214,184,.12); border-radius: 12px; background: rgba(255,255,255,.025); text-align: left; }
      .diagnostics span { display: block; margin-bottom: 3px; color: #829080; font-size: 10px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
      .diagnostics strong { display: block; overflow-wrap: anywhere; color: #dce8d8; font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
      a { display: inline-flex; justify-content: center; margin-top: 24px; padding: 10px 16px; border: 1px solid rgba(117,237,112,.3); border-radius: 10px; background: rgba(96,255,95,.09); color: #d5f4cc; font-size: 13px; font-weight: 650; text-decoration: none; }
      a:hover { background: rgba(96,255,95,.15); }
    </style>
  </head>
  <body>
    <main>
      <div class="brand">CodeForgeDev</div>
      <div class="code" aria-hidden="true">500</div>
      <h1>500 — Something went wrong</h1>
      <p class="message">An unexpected error occurred. Please try again in a little while.</p>
      <section class="diagnostics" aria-label="Error reference">
        <div><span>Error Code</span><strong>${safeErrorCode}</strong></div>
        <div><span>Request ID</span><strong>${safeRequestId}</strong></div>
      </section>
      <a href="/">Go home</a>
    </main>
  </body>
</html>`;
}

export function renderMaintenancePage({ requestId, errorCode }: { requestId: string; errorCode: string }) {
  const safeRequestId = requestId.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);
  const safeErrorCode = errorCode.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>503 — Maintenance in progress | CodeForge</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#080b08" />
    <meta name="robots" content="noindex, nofollow" />
    <link rel="icon" href="/codeforge-logo.webp?v=1" type="image/webp" />
    <link rel="apple-touch-icon" href="/codeforge-logo.webp?v=1" />
    <style>
      :root {
        color-scheme: dark;
        font: 15px/1.65 "DM Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #080b08;
        color: #e9eee7;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
      }
      * { box-sizing: border-box; }
      body {
        display: grid;
        min-height: 100vh;
        min-height: 100svh;
        place-items: center;
        margin: 0;
        padding: clamp(20px, 5vw, 48px);
        overflow-x: hidden;
        background:
          radial-gradient(ellipse at 16% 18%, rgba(117,237,112,.10), transparent 34%),
          radial-gradient(ellipse at 88% 82%, rgba(96,255,95,.055), transparent 32%),
          #080b08;
      }
      body::before {
        position: fixed;
        inset: 0;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(183,252,120,.045) 1px, transparent 1px),
          linear-gradient(90deg, rgba(183,252,120,.045) 1px, transparent 1px);
        background-size: 44px 44px;
        content: "";
        mask-image: radial-gradient(ellipse at center, #000 12%, transparent 78%);
      }
      .network {
        position: fixed;
        inset: 0;
        pointer-events: none;
        opacity: .55;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='720' height='560' viewBox='0 0 720 560' fill='none'%3E%3Cg stroke='%2375ed70' stroke-opacity='.19' stroke-width='1'%3E%3Cpath d='M42 82 148 132 238 72 344 148 455 96 570 158 674 92M42 82 68 242 178 286 238 72M148 132 178 286 300 350 344 148M344 148 405 280 570 158 624 330 674 92M455 96 505 28 674 92M68 242 42 420 166 490 300 350 405 280 520 430 624 330M178 286 166 490M300 350 330 520 520 430M624 330 674 478 520 430'/%3E%3C/g%3E%3Cg fill='%2375ed70' fill-opacity='.58'%3E%3Ccircle cx='42' cy='82' r='2.4'/%3E%3Ccircle cx='148' cy='132' r='2'/%3E%3Ccircle cx='238' cy='72' r='2.5'/%3E%3Ccircle cx='344' cy='148' r='2.6'/%3E%3Ccircle cx='455' cy='96' r='2'/%3E%3Ccircle cx='570' cy='158' r='2.4'/%3E%3Ccircle cx='674' cy='92' r='2'/%3E%3Ccircle cx='68' cy='242' r='2'/%3E%3Ccircle cx='178' cy='286' r='2.5'/%3E%3Ccircle cx='300' cy='350' r='2'/%3E%3Ccircle cx='405' cy='280' r='2.4'/%3E%3Ccircle cx='624' cy='330' r='2.4'/%3E%3Ccircle cx='42' cy='420' r='2'/%3E%3Ccircle cx='166' cy='490' r='2.2'/%3E%3Ccircle cx='330' cy='520' r='2'/%3E%3Ccircle cx='520' cy='430' r='2.5'/%3E%3Ccircle cx='674' cy='478' r='2'/%3E%3Ccircle cx='505' cy='28' r='2'/%3E%3C/g%3E%3C/svg%3E");
        background-position: center;
        background-size: 720px 560px;
        mask-image: linear-gradient(to bottom, #000, transparent 92%);
      }
      .orbit {
        position: fixed;
        top: 50%;
        left: 50%;
        width: min(78vw, 720px);
        aspect-ratio: 1;
        border: 1px solid rgba(117,237,112,.10);
        border-radius: 50%;
        transform: translate(-50%,-50%);
        pointer-events: none;
      }
      .orbit::after {
        position: absolute;
        inset: 13%;
        border: 1px solid rgba(183,252,120,.08);
        border-radius: inherit;
        content: "";
      }
      main {
        position: relative;
        width: 100%;
        max-width: 700px;
        padding: clamp(34px, 6vw, 58px) clamp(22px, 6vw, 54px) 30px;
        overflow: hidden;
        border: 1px solid rgba(190,214,184,.16);
        border-radius: 18px;
        background: linear-gradient(145deg, rgba(18,25,19,.88), rgba(8,12,9,.94));
        box-shadow: 0 28px 100px rgba(0,0,0,.48);
        text-align: center;
        -webkit-backdrop-filter: blur(22px) saturate(135%);
        backdrop-filter: blur(22px) saturate(135%);
      }
      main::before {
        position: absolute;
        top: 0;
        left: 22%;
        width: 56%;
        height: 1px;
        background: linear-gradient(90deg,transparent,rgba(117,237,112,.85),transparent);
        content: "";
      }
      .brand-mark {
        position: relative;
        display: grid;
        width: 104px;
        height: 104px;
        margin: 0 auto 28px;
        place-items: center;
      }
      .brand-mark::before, .brand-mark::after {
        position: absolute;
        border: 1px solid rgba(117,237,112,.24);
        border-radius: 50%;
        content: "";
      }
      .brand-mark::before {
        inset: 0;
        border-top-color: #75ed70;
        animation: orbit-spin 16s linear infinite;
      }
      .brand-mark::after { inset: 9px; border-color: rgba(183,252,120,.13); }
      .brand-mark img {
        position: relative;
        z-index: 1;
        width: 70px;
        height: 70px;
        border-radius: 16px;
        object-fit: contain;
        box-shadow: 0 0 42px rgba(96,255,95,.13);
      }
      .status {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        margin-bottom: 22px;
        padding: 7px 14px;
        border: 1px solid rgba(117,237,112,.22);
        border-radius: 999px;
        background: rgba(96,255,95,.055);
        color: #b7fc78;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: .19em;
        text-transform: uppercase;
      }
      .status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #75ed70;
        box-shadow: 0 0 13px rgba(117,237,112,.8);
        animation: pulse 2.6s ease-in-out infinite;
      }
      .eyebrow {
        margin: 0 0 12px;
        color: #9aa69a;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: .24em;
        text-transform: uppercase;
      }
      h1 {
        max-width: 580px;
        margin: 0 auto;
        color: #e9eee7;
        font-family: "Space Grotesk", "DM Sans", ui-sans-serif, system-ui, sans-serif;
        font-size: clamp(34px, 6vw, 54px);
        font-weight: 650;
        letter-spacing: -.055em;
        line-height: 1.08;
        text-wrap: balance;
      }
      h1 span { color: #75ed70; }
      .message {
        max-width: 500px;
        margin: 21px auto 0;
        color: rgba(201,213,198,.78);
        font-size: 15px;
        line-height: 1.85;
      }
      .diagnostics {
        display: grid;
        width: min(100%, 460px);
        gap: 14px;
        margin: 28px auto 0;
        padding: 16px 18px;
        border: 1px solid rgba(190,214,184,.14);
        border-radius: 12px;
        background: rgba(255,255,255,.025);
        text-align: left;
      }
      .diagnostic-item { min-width: 0; }
      .diagnostic-label {
        display: block;
        margin: 0 0 6px;
        color: #91a08f;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: .14em;
        line-height: 1.4;
        text-transform: uppercase;
      }
      .diagnostic-value {
        display: block;
        margin: 0;
        color: #dce8d8;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.6;
        letter-spacing: .01em;
        overflow-wrap: anywhere;
        word-break: break-word;
        font-variant-numeric: tabular-nums;
      }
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
      <section class="diagnostics" aria-label="Error reference">
        <div class="diagnostic-item">
          <span class="diagnostic-label">Error Code</span>
          <strong class="diagnostic-value">${safeErrorCode}</strong>
        </div>
        <div class="diagnostic-item">
          <span class="diagnostic-label">Request ID</span>
          <strong class="diagnostic-value">${safeRequestId}</strong>
        </div>
      </section>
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