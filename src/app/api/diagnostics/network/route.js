import { NextResponse } from "next/server";
import dns from "dns";
import net from "net";

export async function GET(request) {
  const targetHost =
    request.nextUrl.searchParams.get("host") || "ngcloud.zapto.org";
  const targetPort = parseInt(
    request.nextUrl.searchParams.get("port") || "2027"
  );

  console.log(`🔍 Testing connection to ${targetHost}:${targetPort}`);

  try {
    const results = {
      timestamp: new Date().toISOString(),
      host: targetHost,
      port: targetPort,
      tests: {},
    };

    // Test 1: DNS lookup
    results.tests.dns = await new Promise((resolve) => {
      const startTime = Date.now();
      dns.lookup(targetHost, (err, address, family) => {
        const duration = Date.now() - startTime;
        if (err) {
          resolve({
            success: false,
            error: err.message,
            duration: `${duration}ms`,
          });
        } else {
          resolve({
            success: true,
            address: address,
            ipVersion: family === 4 ? "IPv4" : "IPv6",
            duration: `${duration}ms`,
          });
        }
      });
    });

    // Test 2: TCP connection
    if (results.tests.dns.success) {
      results.tests.tcp = await new Promise((resolve) => {
        const ipAddress = results.tests.dns.address;
        const startTime = Date.now();
        const socket = new net.Socket();
        let connected = false;

        // Set connection timeout to 10 seconds
        socket.setTimeout(10000);

        socket.on("connect", () => {
          connected = true;
          const duration = Date.now() - startTime;
          socket.destroy();
          resolve({
            success: true,
            message: `Successfully connected to ${ipAddress}:${targetPort}`,
            duration: `${duration}ms`,
          });
        });

        socket.on("timeout", () => {
          socket.destroy();
          resolve({
            success: false,
            error: `Connection timeout after 10 seconds`,
            duration: `10000ms`,
          });
        });

        socket.on("error", (err) => {
          socket.destroy();
          const duration = Date.now() - startTime;
          resolve({
            success: false,
            error: `${err.code}: ${err.message}`,
            duration: `${duration}ms`,
          });
        });

        socket.connect(targetPort, ipAddress);
      });
    }

    // Test 3: Direct IP connection test (if configured)
    const directIP = process.env.SMARTIN_API_DIRECT_IP;
    if (directIP) {
      results.tests.directIP = await new Promise((resolve) => {
        const startTime = Date.now();
        const socket = new net.Socket();

        // Set connection timeout to 10 seconds
        socket.setTimeout(10000);

        socket.on("connect", () => {
          const duration = Date.now() - startTime;
          socket.destroy();
          resolve({
            success: true,
            message: `Successfully connected to direct IP ${directIP}:${targetPort}`,
            duration: `${duration}ms`,
          });
        });

        socket.on("timeout", () => {
          socket.destroy();
          resolve({
            success: false,
            error: `Direct IP connection timeout after 10 seconds`,
            duration: `10000ms`,
          });
        });

        socket.on("error", (err) => {
          socket.destroy();
          const duration = Date.now() - startTime;
          resolve({
            success: false,
            error: `${err.code}: ${err.message}`,
            duration: `${duration}ms`,
          });
        });

        socket.connect(targetPort, directIP);
      });
    }

    // Test 4: Environment information
    results.environment = {
      NODE_ENV: process.env.NODE_ENV || "development",
      SMARTIN_API_URL: process.env.SMARTIN_API_URL ? "[set]" : "[not set]",
      SMARTIN_API_BASE_URL: process.env.SMARTIN_API_BASE_URL
        ? "[set]"
        : "[not set]",
      SMARTIN_API_DIRECT_IP: directIP || "[not set]",
      SMARTIN_API_TIMEOUT: process.env.SMARTIN_API_TIMEOUT || "30000 (default)",
      USE_SMARTIN_CACHE: process.env.USE_SMARTIN_CACHE || "true (default)",
    };

    return NextResponse.json(results);
  } catch (error) {
    console.error("Connection test error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
