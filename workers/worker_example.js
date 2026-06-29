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
      <html>
      <body style="margin:0; background:#050505; color:#d1d5db; display:flex; justify-content:center; align-items:center; height:100vh; font-family:sans-serif;">
        <div style="text-align:center; padding:2rem; border:1px solid #E77243; border-radius:8px;">
          <h1 style="color:#fff; letter-spacing:2px;">EDGE GATEWAY</h1>
          <p>Infrastructure Operational - Runtime</p>
          <small style="color:#666;">Please desain & upload 'gateway.html' to your R2 bucket for customization.</small>
        </div>
      </body>
      </html>`;

    try {
      // Attempt to retrieve the requested file from R2
      const object = await env.MY_BUCKET.get(targetKey);

      // Security: If file is not found (probing/scraping attempt), serve gateway.html
      if (object === null) {
        const fallback = await env.MY_BUCKET.get('gateway.html');
        return new Response(fallback ? fallback.body : brandingHTML, {
          headers: { "content-type": "text/html; charset=utf-8" }
        });
      }

      // If file exists, prepare the response
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      
      // Force content-type for the gateway HTML file
      if (targetKey === "gateway.html") {
        headers.set("content-type", "text/html; charset=utf-8");
      }

      // Add Cache-Control for performance
      headers.set("Cache-Control", "public, max-age=3600");

      return new Response(object.body, { headers });
    } catch (e) {
      // Handle system errors gracefully
      return new Response("Error System", { status: 500 });
    }
  },
};