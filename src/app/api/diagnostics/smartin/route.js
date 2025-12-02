import { NextResponse } from "next/server";
import dns from "dns";
import http from "http";

export async function GET(request) {
  try {
    const results = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      tests: {},
    };

    // Get SmartIn API configuration
    const smartinHost = process.env.SMARTIN_API_URL
      ? new URL(process.env.SMARTIN_API_URL).hostname
      : "ngcloud.zapto.org";

    const smartinPort = process.env.SMARTIN_API_URL
      ? parseInt(new URL(process.env.SMARTIN_API_URL).port) || 80
      : 2027;

    results.configuration = {
      smartinHost,
      smartinPort,
      fullBaseUrl: process.env.SMARTIN_API_BASE_URL || "Not configured",
      apiUrl: process.env.SMARTIN_API_URL || "Not configured",
      apiPath: process.env.SMARTIN_API_PATH || "Not configured",
    };

    // Test 1: DNS Resolution
    try {
      results.tests.dnsResolution = await new Promise((resolve, reject) => {
        dns.lookup(smartinHost, (err, address, family) => {
          if (err) {
            resolve({
              status: "failed",
              error: err.message,
            });
          } else {
            resolve({
              status: "success",
              address,
              ipVersion: family === 4 ? "IPv4" : "IPv6",
            });
          }
        });
      });
    } catch (error) {
      results.tests.dnsResolution = {
        status: "error",
        error: error.message,
      };
    }

    // Test 2: TCP Connection
    try {
      results.tests.tcpConnection = await new Promise((resolve, reject) => {
        const socket = new http.Agent();
        const req = http.request({
          hostname: smartinHost,
          port: smartinPort,
          path: "/",
          method: "HEAD",
          agent: socket,
          timeout: 5000,
        });

        req.on("response", (res) => {
          resolve({
            status: "success",
            statusCode: res.statusCode,
            headers: res.headers,
          });
          req.abort();
        });

        req.on("error", (err) => {
          resolve({
            status: "failed",
            error: err.message,
            code: err.code,
          });
        });

        req.on("timeout", () => {
          req.destroy();
          resolve({
            status: "failed",
            error: "Connection timed out after 5 seconds",
          });
        });

        req.end();
      });
    } catch (error) {
      results.tests.tcpConnection = {
        status: "error",
        error: error.message,
      };
    }

    // Test 3: Report SmartIn API environment variables
    results.envVars = {
      SMARTIN_API_URL: process.env.SMARTIN_API_URL || "Not set",
      SMARTIN_API_BASE_URL: process.env.SMARTIN_API_BASE_URL || "Not set",
      SMARTIN_API_PATH: process.env.SMARTIN_API_PATH || "Not set",
      SMARTIN_API_TIMEOUT: process.env.SMARTIN_API_TIMEOUT || "Not set",
      SMARTIN_LOGIN: process.env.SMARTIN_LOGIN ? "Set (hidden)" : "Not set",
      SMARTIN_PASSWORD: process.env.SMARTIN_PASSWORD
        ? "Set (hidden)"
        : "Not set",
    };

    return NextResponse.json(results);
  } catch (error) {
    return NextResponse.json(
      { status: "error", message: error.message },
      { status: 500 }
    );
  }
}
