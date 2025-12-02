// src/lib/schemas/emailService.js
import { z } from "zod";

// Base email service schema
export const emailServiceBaseSchema = z.object({
  serviceName: z
    .string()
    .min(2, "Service name must be at least 2 characters")
    .max(100),
  description: z.string().max(500).optional(),
  serviceType: z.enum([
    "smtp",
    "gmail",
    "outlook",
    "aws-ses",
    "sendgrid",
    "mailgun",
    "custom",
  ]),
});

// SMTP configuration schema
export const smtpConfigSchema = z.object({
  host: z.string().min(1, "SMTP host is required"),
  port: z.number().min(1).max(65535),
  secure: z.boolean().default(false),
  requireTLS: z.boolean().default(true),
  user: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Gmail configuration schema
export const gmailConfigSchema = z.object({
  user: z.string().email("Invalid Gmail address"),
  password: z.string().min(1, "App password is required"),
});

// Outlook configuration schema
export const outlookConfigSchema = z.object({
  user: z.string().email("Invalid Outlook email address"),
  password: z.string().min(1, "Password is required"),
});

// AWS SES configuration schema
export const awsSesConfigSchema = z.object({
  region: z.string().min(1, "AWS region is required"),
  accessKeyId: z.string().min(1, "Access Key ID is required"),
  secretAccessKey: z.string().min(1, "Secret Access Key is required"),
  sourceArn: z.string().optional(),
});

// SendGrid configuration schema
export const sendGridConfigSchema = z.object({
  apiKey: z.string().min(1, "SendGrid API key is required"),
});

// Mailgun configuration schema
export const mailgunConfigSchema = z.object({
  apiKey: z.string().min(1, "Mailgun API key is required"),
  domain: z.string().min(1, "Mailgun domain is required"),
  host: z.string().default("api.mailgun.net"),
});

// Email configuration schema
export const emailConfigSchema = z.object({
  fromName: z
    .string()
    .min(2, "From name must be at least 2 characters")
    .max(100),
  fromEmail: z.string().email("Invalid from email address"),
  replyTo: z.string().email("Invalid reply-to email address").optional(),
  templates: z
    .object({
      header: z.string().default(""),
      footer: z.string().default(""),
      signature: z.string().default(""),
    })
    .default({}),
  rateLimit: z
    .object({
      perMinute: z.number().min(1).default(60),
      perHour: z.number().min(1).default(1000),
      perDay: z.number().min(1).default(10000),
    })
    .default({}),
});

// Complete email service creation schema
export const createEmailServiceSchema = z
  .object({
    companyId: z.string().min(1, "Company ID is required"),
    serviceName: emailServiceBaseSchema.shape.serviceName,
    description: emailServiceBaseSchema.shape.description,
    serviceType: emailServiceBaseSchema.shape.serviceType,
    emailConfig: emailConfigSchema,

    // Connection settings based on service type
    smtpConfig: smtpConfigSchema.optional(),
    gmailConfig: gmailConfigSchema.optional(),
    outlookConfig: outlookConfigSchema.optional(),
    awsSesConfig: awsSesConfigSchema.optional(),
    sendGridConfig: sendGridConfigSchema.optional(),
    mailgunConfig: mailgunConfigSchema.optional(),

    // Status settings
    isDefault: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => {
      // Ensure the correct config is provided based on service type
      switch (data.serviceType) {
        case "smtp":
        case "custom":
          return data.smtpConfig !== undefined;
        case "gmail":
          return data.gmailConfig !== undefined;
        case "outlook":
          return data.outlookConfig !== undefined;
        case "aws-ses":
          return data.awsSesConfig !== undefined;
        case "sendgrid":
          return data.sendGridConfig !== undefined;
        case "mailgun":
          return data.mailgunConfig !== undefined;
        default:
          return false;
      }
    },
    {
      message: "Configuration for the selected service type is required",
    }
  );

// Update email service schema
export const updateEmailServiceSchema = createEmailServiceSchema
  .partial()
  .extend({
    serviceId: z.string().min(1, "Service ID is required"),
  });

// Send email schema
export const sendEmailSchema = z.object({
  companyId: z.string().min(1, "Company ID is required"),
  serviceId: z.string().optional(), // If not provided, uses default service
  to: z.union([z.string().email(), z.array(z.string().email())]),
  subject: z.string().min(1, "Subject is required").max(200),
  text: z.string().min(1, "Email content is required"),
  html: z.string().optional(),
  cc: z.union([z.string().email(), z.array(z.string().email())]).optional(),
  bcc: z.union([z.string().email(), z.array(z.string().email())]).optional(),
  attachments: z
    .array(
      z.object({
        filename: z.string(),
        path: z.string().optional(),
        content: z.string().optional(),
        contentType: z.string().optional(),
      })
    )
    .optional(),
  templateData: z.record(z.string()).optional(),
});

// Bulk email schema
export const bulkEmailSchema = z.object({
  companyId: z.string().min(1, "Company ID is required"),
  serviceId: z.string().optional(),
  emails: z.array(sendEmailSchema.omit({ companyId: true, serviceId: true })),
});

// Test connection schema
export const testConnectionSchema = z.object({
  companyId: z.string().min(1, "Company ID is required"),
  serviceId: z.string().min(1, "Service ID is required"),
  testEmail: z.string().email("Valid test email is required"),
});

// Email service list query schema
export const emailServiceQuerySchema = z.object({
  companyId: z.string().min(1, "Company ID is required"),
  serviceType: z
    .enum([
      "smtp",
      "gmail",
      "outlook",
      "aws-ses",
      "sendgrid",
      "mailgun",
      "custom",
    ])
    .optional(),
  isActive: z.boolean().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
});
