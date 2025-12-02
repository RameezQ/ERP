import axios from "axios";

// Get credentials from environment variables or fallback to defaults for development
const Login = process.env.SMARTIN_LOGIN;
const Password = process.env.SMARTIN_PASSWORD;

// Handle different environments - in case direct access is needed
const SMARTIN_API_TIMEOUT = parseInt(
  process.env.SMARTIN_API_TIMEOUT || "90000" // 90 seconds timeout
);

// Get the base URL for server-side requests
const getBaseUrl = () => {
  if (typeof window !== "undefined") {
    return "";
  }
  return (
    process.env.NEXTAUTH_URL ||
    process.env.VERCEL_URL ||
    "http://localhost:3000"
  );
};

async function fetchApi(endpoint, method, token, body) {
  const authToken = token || "";

  try {
    const baseUrl = getBaseUrl();
    const url = `${baseUrl}/api/smartin-proxy`;
    console.log(`➡️ Proxying request to SmartIn API via: ${url}`, authToken);
    // Adding timeout configuration to prevent long-hanging connections
    const response = await axios.post(
      url,
      {
        endpoint,
        method,
        body,
        token: authToken,
      },
      {
        timeout: SMARTIN_API_TIMEOUT, // Use configured timeout value
      }
    );

    return response.data;
  } catch (error) {
    console.error("❌ SmartIn API Error:", error);

    if (error.response) {
      console.error(
        `❌ API Error: ${error.response.status} - ${JSON.stringify(
          error.response.data
        )}`
      );
      throw new Error(
        `API Error: ${error.response.status} ${error.response.statusText}`
      );
    } else if (error.request) {
      // Check specifically for timeout errors
      if (error.code === "ECONNABORTED") {
        console.error("❌ Connection timeout error:", error.message);
        throw new Error(
          `Connection timeout: The request to SmartIn API took too long to respond. Please check if the API server is accessible.`
        );
      } else if (error.code === "ETIMEDOUT") {
        console.error("❌ Connection timeout error:", error.message);
        throw new Error(
          `Network timeout: Could not establish connection to the SmartIn API server. Please check your network or the server status.`
        );
      } else {
        console.log(error.request, error);
        throw new Error(
          `Network error: Could not connect to proxy API. Error code: ${
            error.code || "Unknown"
          }`
        );
      }
    } else {
      throw error;
    }
  }
}

// Get retry configuration from environment or use defaults
const RETRY_COUNT = parseInt(process.env.RETRY_COUNT || "3");
const RETRY_DELAY = parseInt(process.env.RETRY_DELAY || "1000");

// Helper function to retry failed requests
const retryOperation = async (
  operation,
  retries = RETRY_COUNT,
  delay = RETRY_DELAY
) => {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      console.warn(`Attempt ${attempt}/${retries} failed: ${error.message}`);
      lastError = error;

      // Only retry on network errors, not on API errors
      if (error.message.includes("API Error:")) {
        throw error;
      }

      if (attempt < retries) {
        console.log(`Retrying in ${delay / 1000} seconds...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        // Increase delay for next retry (exponential backoff)
        delay *= 2;
      }
    }
  }
  throw lastError;
};

export const ensureAuthenticated = async () => {
  try {
    // Use retry mechanism for authentication
    const authResult = await retryOperation(() => authenticateUser());
    return authResult.data;
  } catch (error) {
    console.error("❌ Authentication process failed after retries:", error);
    throw new Error(`Authentication failed: ${error.message}`);
  }
};
export const getAllTransactions = async (body = {}) => {
  let res = await ensureAuthenticated();

  // Use the from/to dates exactly as provided, or fallback to default
  let dateFrom = body.from || "2025-08-06 00:00:00";
  let dateTo = body.to || "2025-08-06 00:00:00";

  // Log the date range being used
  console.log(`📅 Using date range: ${dateFrom} to ${dateTo}`);

  const defaultBody = {
    Search: "",
    DateFrom: dateFrom,
    DateTo: dateTo,
    FirmID_E: res.firmID_E,
    OperatorTypeID_E: res.operatorTypeID_E,
    PageSize: body.pageSize || 39,
    PageNumber: body.page || 1,
  };

  return retryOperation(() =>
    fetchApi("/transaction/get-all", "GET", res.securityToken, defaultBody)
  );
};

export const authenticateUser = () => {
  return fetchApi("/operator/authenticate", "POST", undefined, {
    Login: Login,
    Password: Password,
  });
};
