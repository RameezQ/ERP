export const config = {
  database: {
    uri: process.env.MONGODB_URI,
  },
  auth: {
    url: process.env.NEXTAUTH_URL,
    secret: process.env.NEXTAUTH_SECRET,
  },
  smartin: {
    baseUrl: process.env.SMARTIN_API_BASE_URL,
    apiKey: process.env.SMARTIN_API_KEY,
    securityToken: process.env.SMARTIN_SECURITY_TOKEN,
    operatorTypeId: process.env.SMARTIN_OPERATOR_TYPE_ID,
    firmId: process.env.SMARTIN_FIRM_ID,
  },
  app: {
    env: process.env.NODE_ENV || "development",
    url: process.env.APP_URL || "http://localhost:3000",
    debugMode: process.env.DEBUG_MODE === "true",
    region: process.env.S3_REGION,
    bucketName: process.env.S3_BUCKET,
    accessKey: process.env.S3_A_ID,
    secretKey: process.env.S3_ACCESSKEY,
  },
};