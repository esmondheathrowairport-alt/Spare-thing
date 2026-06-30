import express from "express";
import fetch from "node-fetch";

const app = express();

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
      },
      body: req.method !== "GET" ? req.body : undefined
    });

    let body = await response.text();

    res.removeHeader("X-Frame-Options");
    res.removeHeader("Content-Security-Policy");

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Allow-Methods", "*");

    const cookies = response.headers.get("set-cookie");
    if (cookies) res.setHeader("set-cookie", cookies);

    res.status(response.status).send(body);
  } catch (err) {
    res.status(500).send("Proxy error: " + err.toString());
  }
});

app.listen(10000, () => {
  console.log("Reverse proxy running on Render");
});
