const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const port = Number(process.env.PORT || 8080);
const apiUrl = process.env.API_URL || "http://localhost:3001";
const publicDir = path.join(__dirname, "public");
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
    try {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const upstream = await fetch(`${apiUrl}${url.pathname.slice(4) || "/"}${url.search}`, {
        method: request.method,
        headers: { "content-type": request.headers["content-type"] || "application/json" },
        body: request.method === "GET" || request.method === "HEAD"
          ? undefined
          : Buffer.concat(chunks)
      });
      response.writeHead(upstream.status, {
        "content-type": upstream.headers.get("content-type") || "application/json"
      });
      response.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (error) {
      console.error("API proxy failed:", error);
      response.writeHead(502, { "content-type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ error: "The API service is unavailable." }));
    }
    return;
  }

  const relativePath = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const filePath = path.resolve(publicDir, relativePath);
  if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    response.writeHead(200, {
      "content-type": contentTypes[path.extname(filePath)] || "application/octet-stream"
    });
    response.end(content);
  });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`My Tasks web app listening on port ${port}`);
});
