import express from "express";
import fetch from "node-fetch";

const app = express();

function rewriteUrls(html, base) {
  return html
    .replace(/href="\/(.*?)"/g, `href="${base}/$1"`)
    .replace(/src="\/(.*?)"/g, `src="${base}/$1"`)
    .replace(/url\(\/(.*?)\)/g, `url(${base}/$1)`);
}

app.use(async (req, res) => {
  const target = req.url.slice(1);

  if (!target.startsWith("http")) {
    return res.status(400).send("Invalid target URL");
  }

  try {
    const response = await fetch(target, {
      method: req.method,
      headers: {
        ...req.headers,
        host: new URL(target).host
      }
    });

    let body = await response.text();

    // Rewrite all relative URLs
    const base = target.split("/").slice(0, 3).join("/");
    body = rewriteUrls(body, `${req.protocol}://${req.get("host")}/${base}`);

    // Remove iframe-blocking headers
    res.removeHeader("X-Frame-Options");
    res.removeHeader("Content-Security-Policy");

    // Allow iframe embedding
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Allow-Methods", "*");

    // Forward cookies
    const cookies = response.headers.get("set-cookie");
    if (cookies) res.setHeader("set-cookie", cookies);

    res.status(response.status).send(body);
  } catch (err) {
    res.status(500).send("Proxy error: " + err.toString());
  }
});

app.listen(10000, () => {
  console.log("Full Sparx proxy running on Render");
});
