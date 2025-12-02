import { NextResponse } from "next/server";
import https from "https";
import http from "http";
import dns from "dns";

// Simple in-memory cache for API responses to reduce load and improve resilience
const responseCache = new Map();
const cacheTTL = 10 * 60 * 1000; // 10 minutes in milliseconds

function getCacheKey(endpoint, method, body) {
  // For security, don't include authentication in cache key
  return `${endpoint}|${method}|${JSON.stringify(body || {})}`;
}

function getCachedResponse(endpoint, method, body) {
  const key = getCacheKey(endpoint, method, body);
  const cached = responseCache.get(key);

  if (!cached) return null;

  // Check if the cache entry is still valid
  if (Date.now() - cached.timestamp > cacheTTL) {
    responseCache.delete(key);
    return null;
  }

  console.log(`📂 Using cached response for ${endpoint}`);
  return cached.data;
}

function cacheResponse(endpoint, method, body, data) {
  // Only cache successful responses
  if (!data || !data.ok) return;

  // Don't cache authentication responses for security
  if (endpoint.includes("/authenticate")) return;

  const key = getCacheKey(endpoint, method, body);
  responseCache.set(key, {
    timestamp: Date.now(),
    data,
  });
}

export async function POST(request) {
  try {
    const { endpoint, method = "GET", body, token } = await request.json();

    // Check cache first for GET requests to improve reliability and performance
    if (method === "GET" && process.env.USE_SMARTIN_CACHE !== "false") {
      const cachedResponse = getCachedResponse(endpoint, method, body);
      if (cachedResponse) {
        return NextResponse.json(
          typeof cachedResponse.data === "string"
            ? JSON.parse(cachedResponse.data)
            : cachedResponse.data
        );
      }
    }

    const headers = {
      "Content-Type": "application/json",
      APIKey: "SmartInWebApiKey",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // Get SmartIn API URL from environment variables or use default
    // First check for full base URL, then construct from parts if not available
    const smartinFullBaseUrl = process.env.SMARTIN_API_BASE_URL;
    let smartinFullUrl;
    let directIP = process.env.SMARTIN_API_DIRECT_IP;

    if (smartinFullBaseUrl) {
      // Use the full base URL directly from environment
      smartinFullUrl = `${smartinFullBaseUrl}${endpoint}`;
      console.log(`📡 Using fully configured API URL: ${smartinFullBaseUrl}`);
    } else {
      // Construct from parts as fallback
      // Try to use a direct IP address first if configured (to avoid DNS issues)
      const smartinBaseUrl = directIP
        ? `http://${directIP}:2027`
        : process.env.SMARTIN_API_URL || "http://ngcloud.zapto.org:2027";

      const smartinApiPath =
        process.env.SMARTIN_API_PATH || "/SmartInAPI/api/v1";
      smartinFullUrl = `${smartinBaseUrl}${smartinApiPath}${endpoint}`;
      console.log(
        `📡 Constructed API URL from parts: ${smartinBaseUrl}${smartinApiPath} ${
          directIP ? "(Using direct IP)" : ""
        }`
      );
    }

    console.log("🔄 Proxy API call:", smartinFullUrl);

    console.log("📦 Request body:", body);

    // Use Node.js http module to allow GET with body (like Postman)
    const url = new URL(smartinFullUrl);
    const protocol = url.protocol === "https:" ? https : http;

    const requestBody = body ? JSON.stringify(body) : "";

    if (requestBody) {
      headers["Content-Length"] = Buffer.byteLength(requestBody);
    }

    // Add specific options for more reliable connections
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: headers,
      timeout: parseInt(process.env.SMARTIN_API_TIMEOUT || "90000"), // 90 seconds timeout
      // Don't wait indefinitely for DNS lookup
      lookup: (hostname, options, callback) => {
        // Check if we have a direct IP configured and should use it
        if (hostname === url.hostname) {
          const configuredIP = process.env.SMARTIN_API_DIRECT_IP;

          if (configuredIP) {
            // Validate the IP address format using a simple regex
            const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
            const directIp = configuredIP.trim();

            if (ipRegex.test(directIp)) {
              console.log(`🔧 Using direct IP: ${directIp}`);
              return callback(null, directIp, 4);
            } else {
              console.warn(
                `❌ Invalid IP format: "${
                  directIp || "undefined"
                }", falling back to DNS`
              );
              // Continue with standard DNS lookup below
            }
          }
        }

        // Use standard DNS lookup with a timeout
        const dnsTimeout = setTimeout(() => {
          console.error(`DNS lookup for ${hostname} timed out`);
          callback(new Error(`DNS lookup timeout for ${hostname}`), null, null);
        }, 5000);

        dns.lookup(hostname, options, (err, address, family) => {
          clearTimeout(dnsTimeout);
          if (err) {
            console.error(`DNS lookup error for ${hostname}: ${err.message}`);
          } else {
            console.log(`🔍 DNS resolved ${hostname} to ${address}`);
          }
          callback(err, address, family);
        });
      },
    };

    const response = await new Promise((resolve, reject) => {
      const req = protocol.request(options, (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            statusText: res.statusMessage,
            data: data,
            ok: res.statusCode >= 200 && res.statusCode < 300,
          });
        });
      });

      // Use configurable timeout from environment with a more robust implementation
      const timeoutMs = parseInt(process.env.SMARTIN_API_TIMEOUT || "120000");
      console.log(
        `⏱️ Setting request timeout to ${timeoutMs}ms (${
          timeoutMs / 1000
        } seconds)`
      );

      // Set multiple safeguards against hanging connections

      // 1. Socket timeout
      req.setTimeout(timeoutMs, () => {
        console.error(`❌ SmartIn API socket timed out after ${timeoutMs}ms`);
        req.destroy();
        reject(new Error(`Socket timeout after ${timeoutMs / 1000} seconds`));
      });

      // 2. Overall operation timeout as a fallback
      const operationTimeout = setTimeout(() => {
        console.error(
          `❌ SmartIn API operation timed out after ${timeoutMs}ms`
        );
        req.destroy();
        reject(
          new Error(`Operation timeout after ${timeoutMs / 1000} seconds`)
        );
      }, timeoutMs + 5000); // Add 5 seconds buffer to allow socket timeout to happen first

      // Clean up the operation timeout when the request completes or fails
      const cleanupTimeout = () => {
        clearTimeout(operationTimeout);
      };

      req.on("response", () => cleanupTimeout());
      req.on("error", () => cleanupTimeout());

      req.on("error", (error) => {
        console.error(
          `❌ SmartIn API connection error: ${error.message} (${error.code})`
        );
        reject(error);
      });

      // Send body even for GET requests (like Postman does)
      if (requestBody) {
        req.write(requestBody);
      }

      req.end();
    });

    // console.log(
    //   "📡 SmartIn API Response:",
    //   response.status,
    //   response.statusText
    // );

    if (!response.ok) {
      console.error("❌ SmartIn API Error:", response.status, response.data);
      return NextResponse.json(
        { error: `API Error: ${response.status}`, details: response.data },
        { status: response.status }
      );
    }

    // Store in cache if it's a successful response
    if (
      response.ok &&
      method === "GET" &&
      process.env.USE_SMARTIN_CACHE !== "false"
    ) {
      cacheResponse(endpoint, method, body, response);
    }

    // Try to parse JSON, if it fails return text
    try {
      const jsonData = JSON.parse(response.data);
      // console.log("✅ Proxy success:", jsonData);
      return NextResponse.json(jsonData);
    } catch (parseError) {
      console.log("✅ Proxy success (raw):", response.data);
      return NextResponse.json({ rawResponse: response.data });
    }
  } catch (error) {
    console.error("❌ Proxy error:", error);
    return NextResponse.json(
      { error: "Proxy request failed", details: error.message },
      { status: 500 }
    );
  }
}
