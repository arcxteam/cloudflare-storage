/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run "npm run dev" in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run "npm run deploy" to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = url.pathname.slice(1);

    // If accessing root or entering an invalid key, redirect to 'gateway.html'
    const targetKey = (key === "" || key === null) ? "gateway.html" : key;

    // Default Hardcoded Branding (Fallback if gateway.html is not found in R2)
    const brandingHTML = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Edge Gateway | Runtime</title>
        <style>
          :root { --bg: #09090b; --border: #27272a; --text: #fafafa; --muted: #a1a1aa; --accent: #3b82f6; }
          body { margin: 0; background-color: var(--bg); color: var(--text); font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; overflow: hidden; }
          .container { text-align: center; padding: 3rem; background: #000; border: 1px solid var(--border); border-radius: 12px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5); max-width: 90%; width: 400px; position: relative; }
          
          /* Status Badge with Pulsing Dot */
          .badge { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.8rem; background: #121214; border: 1px solid var(--border); border-radius: 9999px; font-size: 0.75rem; font-weight: 500; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 1.5rem; }
          .pulse { display: inline-block; width: 6px; height: 6px; background-color: #10b981; border-radius: 50%; box-shadow: 0 0 8px #10b981; animation: pulse 2s infinite; }
          
          /* Typing Animation for Title */
          .title-wrapper { display: inline-block; }
          h1 { margin: 0 0 0.5rem; font-size: 1.8rem; font-weight: 700; letter-spacing: 0.1em; color: var(--text); overflow: hidden; white-space: nowrap; border-right: 3px solid var(--accent); margin: 0 auto 0.5rem auto; animation: typing 1.5s steps(30, end) forwards, blink 0.8s infinite; }
          
          p { color: var(--muted); margin: 0 0 2rem; font-size: 0.95rem; line-height: 1.5; }
          
          /* Code/Terminal Box */
          .code-box { background: #121214; border: 1px dashed #3f3f46; padding: 1rem; border-radius: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.8rem; color: #d9f755ff; display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
          .code-box b { color: #3b82f6; }

          /* Keyframes */
          @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
          @keyframes typing { from { width: 0 } to { width: 100% } }
          @keyframes blink { from, to { border-color: transparent } 50% { border-color: var(--accent); } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="badge"><span class="pulse"></span> RUNTIME IS ACTIVE</div>
          <div class="title-wrapper">
            <h1>ZERO TRUST, WEB GATEWAY</h1>
          </div>
          <p>Secure Infrastructure and Operational Routing</p>
          <div class="code-box">
            <span>>_ Buidl a design UI/UX and upload <b>gateway.html</b> to private R2-bucket for override this template.</span>
          </div>
        </div>
      </body>
      </html>`;

    try {
      // Attempt to retrieve the requested file from R2
      const object = await env.MY_BUCKET.get(targetKey);

      // If file is not found (probing/scraping/invalid file slug like .pdf, .zip, .jpg)
      if (object === null) {
        const fallback = await env.MY_BUCKET.get('gateway.html');
        
        // Create fresh clean headers and force text/html for ALL formats
        const fallbackHeaders = new Headers();
        fallbackHeaders.set("Content-Type", "text/html; charset=utf-8");
        fallbackHeaders.set("X-Robots-Tag", "noindex, nofollow");
        fallbackHeaders.set("Cache-Control", "no-store, must-revalidate");

        return new Response(fallback ? fallback.body : brandingHTML, {
          status: 200, // Keep 200 to trick and confuse automated scrapers/bots
          headers: fallbackHeaders
        });
      }

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      
      // Force content-type for the gateway HTML file explicitly if accessed directly
      if (targetKey === "gateway.html") {
        headers.set("Content-Type", "text/html; charset=utf-8");
      }

      // Add Cache-Control for existing static assets performance
      headers.set("Cache-Control", "public, max-age=3600");

      return new Response(object.body, { headers });
    } catch (e) {
      // Handle system errors gracefully
      return new Response("Error System", { 
        status: 500,
        headers: { "Content-Type": "text/plain" }
      });
    }
  },
};
