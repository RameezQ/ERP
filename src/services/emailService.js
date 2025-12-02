// services/emailService.js
import nodemailer from "nodemailer";
import {
  SESClient,
  SendEmailCommand,
  GetSendQuotaCommand,
} from "@aws-sdk/client-ses";
import EmailService from "@/models/EmailService";
import { dbConnect } from "@/lib/dbConnect";

export class EmailServiceManager {
  constructor() {
    this.transporter = null;
    this.currentService = null;
  }

  // Get email service configuration
  async getEmailService(companyId, serviceId = null) {
    await dbConnect();

    let service;
    if (serviceId) {
      service = await EmailService.findOne({
        _id: serviceId,
        company: companyId,
        "status.isActive": true,
      }).select(
        "+connectionSettings.auth.password +connectionSettings.awsSes.accessKeyId +connectionSettings.awsSes.secretAccessKey +connectionSettings.sendGrid.apiKey +connectionSettings.mailgun.apiKey"
      );
    } else {
      // Get default service
      service = await EmailService.getDefaultService(companyId);
      if (service) {
        // Re-fetch with encrypted fields
        service = await EmailService.findById(service._id).select(
          "+connectionSettings.auth.password +connectionSettings.awsSes.accessKeyId +connectionSettings.awsSes.secretAccessKey +connectionSettings.sendGrid.apiKey +connectionSettings.mailgun.apiKey"
        );
      }
    }

    if (!service) {
      throw new Error("No active email service found for the company");
    }

    return service;
  }

  // Create transporter based on service configuration
  async createTransporter(service) {
    const credentials = service.getDecryptedCredentials();

    switch (service.serviceType) {
      case "smtp":
      case "custom":
        return nodemailer.createTransporter({
          host: service.connectionSettings.smtp.host,
          port: service.connectionSettings.smtp.port,
          secure: service.connectionSettings.smtp.secure,
          requireTLS: service.connectionSettings.smtp.requireTLS,
          auth: {
            user: service.connectionSettings.auth.user,
            pass: credentials.auth.password,
          },
          tls: {
            rejectUnauthorized: false,
          },
        });

      case "gmail":
        return nodemailer.createTransporter({
          service: "gmail",
          auth: {
            user: service.connectionSettings.auth.user,
            pass: credentials.auth.password,
          },
        });

      case "outlook":
        return nodemailer.createTransporter({
          host: "smtp-mail.outlook.com",
          port: 587,
          secure: false,
          auth: {
            user: service.connectionSettings.auth.user,
            pass: credentials.auth.password,
          },
        });

      case "sendgrid":
        return nodemailer.createTransporter({
          service: "SendGrid",
          auth: {
            user: "apikey",
            pass: credentials.sendGrid.apiKey,
          },
        });

      case "mailgun":
        return nodemailer.createTransporter({
          host: service.connectionSettings.mailgun.host,
          port: 587,
          auth: {
            user: "api",
            pass: credentials.mailgun.apiKey,
          },
        });

      default:
        throw new Error(
          `Unsupported email service type: ${service.serviceType}`
        );
    }
  }

  // Send email using AWS SES
  async sendEmailSES(service, emailOptions) {
    const credentials = service.getDecryptedCredentials();

    const sesClient = new SESClient({
      region: service.connectionSettings.awsSes.region,
      credentials: {
        accessKeyId: credentials.awsSes.accessKeyId,
        secretAccessKey: credentials.awsSes.secretAccessKey,
      },
    });

    const command = new SendEmailCommand({
      Source: emailOptions.from,
      Destination: {
        ToAddresses: Array.isArray(emailOptions.to)
          ? emailOptions.to
          : [emailOptions.to],
        CcAddresses: emailOptions.cc
          ? Array.isArray(emailOptions.cc)
            ? emailOptions.cc
            : [emailOptions.cc]
          : [],
        BccAddresses: emailOptions.bcc
          ? Array.isArray(emailOptions.bcc)
            ? emailOptions.bcc
            : [emailOptions.bcc]
          : [],
      },
      Message: {
        Subject: {
          Data: emailOptions.subject,
          Charset: "UTF-8",
        },
        Body: {
          Html: {
            Data: emailOptions.html || emailOptions.text,
            Charset: "UTF-8",
          },
          Text: {
            Data: emailOptions.text || "",
            Charset: "UTF-8",
          },
        },
      },
    });

    return await sesClient.send(command);
  }

  // Main send email method
  async sendEmail(options) {
    try {
      const {
        companyId,
        serviceId,
        to,
        subject,
        text,
        html,
        cc,
        bcc,
        attachments,
        templateData,
      } = options;

      // Get email service
      const service = await this.getEmailService(companyId, serviceId);

      console.log("Email service found:", service);
      const emailOptions = {
        from: `${service.emailConfig.fromName} <${service.emailConfig.fromEmail}>`,
        to,
        subject,
        text,
        html:
          html || this.generateHtmlFromTemplate(text, service, templateData),
        replyTo: service.emailConfig.replyTo || service.emailConfig.fromEmail,
        cc,
        bcc,
        attachments,
      };

      let result;

      // Send email based on service type
      if (service.serviceType === "aws-ses") {
        result = await this.sendEmailSES(service, emailOptions);
        console.log("AWS SES email sent:", result);
      } else {
        const transporter = await this.createTransporter(service);
        result = await transporter.sendMail(emailOptions);
        console.log("SMTP email sent:", result);
      }

      // Update service stats
      await service.updateStats(1, 0);

      return {
        success: true,
        messageId: result.messageId || result.MessageId,
        service: service.serviceName,
      };
    } catch (error) {
      console.error("Email send failed:", error);

      // Update failure stats if service is available
      if (options.companyId) {
        try {
          const service = await this.getEmailService(
            options.companyId,
            options.serviceId
          );
          await service.updateStats(0, 1);
        } catch (e) {
          console.error("Failed to update failure stats:", e);
        }
      }

      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Test email service connection
  async testConnection(companyId, serviceId) {
    try {
      console.log("Getting email service for testing...");
      const service = await this.getEmailService(companyId, serviceId);
      console.log("Service found:", {
        id: service._id,
        serviceName: service.serviceName,
        serviceType: service.serviceType,
        hasConnectionSettings: !!service.connectionSettings,
        hasAwsSesSettings: !!service.connectionSettings?.awsSes,
        awsSesRegion: service.connectionSettings?.awsSes?.region,
        awsSesAccessKeyIdExists:
          !!service.connectionSettings?.awsSes?.accessKeyId,
        awsSesSecretAccessKeyExists:
          !!service.connectionSettings?.awsSes?.secretAccessKey,
        awsSesSourceArn: service.connectionSettings?.awsSes?.sourceArn,
      });

      if (service.serviceType === "aws-ses") {
        // Test AWS SES connection
        console.log("Getting decrypted credentials...");
        const credentials = service.getDecryptedCredentials();
        console.log("Decrypted credentials structure:", {
          hasAwsSes: !!credentials.awsSes,
          hasAccessKeyId: !!credentials.awsSes?.accessKeyId,
          hasSecretAccessKey: !!credentials.awsSes?.secretAccessKey,
          accessKeyIdLength: credentials.awsSes?.accessKeyId?.length,
          secretAccessKeyLength: credentials.awsSes?.secretAccessKey?.length,
        });

        const sesClient = new SESClient({
          region: service.connectionSettings.awsSes.region,
          credentials: {
            accessKeyId: credentials.awsSes.accessKeyId,
            secretAccessKey: credentials.awsSes.secretAccessKey,
          },
        });

        console.log("Testing AWS SES connection with GetSendQuotaCommand...");
        // Try to get sending statistics to test connection
        await sesClient.send(new GetSendQuotaCommand({}));
        console.log("AWS SES connection test successful!");
      } else {
        // Test SMTP connection
        console.log("Testing SMTP connection...");
        const transporter = await this.createTransporter(service);
        await transporter.verify();
        console.log("SMTP connection test successful!");
      }

      // Update last connection test
      console.log("Updating service connection test status...");
      service.lastConnectionTest = {
        success: true,
        testedAt: new Date(),
        error: null,
      };
      service.status.isVerified = true;
      service.status.lastVerified = new Date();
      await service.save();
      console.log("Connection test completed successfully!");

      return { success: true, message: "Connection successful" };
    } catch (error) {
      console.error("Connection test failed with error:", error);
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        code: error.code,
        statusCode: error.$metadata?.httpStatusCode,
      });

      // Update failed connection test
      const service = await this.getEmailService(companyId, serviceId);
      service.lastConnectionTest = {
        success: false,
        testedAt: new Date(),
        error: error.message,
      };
      service.status.isVerified = false;
      await service.save();

      return { success: false, error: error.message };
    }
  }

  // Generate HTML from template
  generateHtmlFromTemplate(text, service, templateData = {}) {
    const { header, footer, signature } = service.emailConfig.templates;

    let html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        ${header ? `<div style="margin-bottom: 20px;">${header}</div>` : ""}
        
        <div style="line-height: 1.6;">
          ${text.replace(/\n/g, "<br>")}
        </div>
        
        ${
          signature
            ? `<div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">${signature}</div>`
            : ""
        }
        ${
          footer
            ? `<div style="margin-top: 20px; font-size: 12px; color: #666;">${footer}</div>`
            : ""
        }
      </div>
    `;

    // Replace template variables
    if (templateData) {
      Object.keys(templateData).forEach((key) => {
        const regex = new RegExp(`{{${key}}}`, "g");
        html = html.replace(regex, templateData[key] || "");
      });
    }

    return html;
  }

  // Send bulk emails
  async sendBulkEmails(options) {
    const { companyId, serviceId, emails } = options;
    const results = [];

    for (const emailData of emails) {
      const result = await this.sendEmail({
        companyId,
        serviceId,
        ...emailData,
      });
      results.push(result);
    }

    return results;
  }

  // Send notification email
  async sendNotificationEmail(companyId, type, data) {
    const templates = {
      "employee-created": {
        subject: "New Employee Added - {{employeeName}}",
        text: "A new employee {{employeeName}} has been added to the system.",
      },
      "attendance-alert": {
        subject: "Attendance Alert - {{employeeName}}",
        text: "Attendance alert for {{employeeName}}: {{message}}",
      },
      "leave-request": {
        subject: "Leave Request - {{employeeName}}",
        text: "{{employeeName}} has submitted a leave request for {{leaveType}}.",
      },
    };

    const template = templates[type];
    if (!template) {
      throw new Error(`Unknown notification template: ${type}`);
    }

    return await this.sendEmail({
      companyId,
      to: data.recipients,
      subject: this.replaceTemplateVars(template.subject, data),
      text: this.replaceTemplateVars(template.text, data),
      templateData: data,
    });
  }

  // Replace template variables
  replaceTemplateVars(template, data) {
    let result = template;
    Object.keys(data).forEach((key) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      result = result.replace(regex, data[key] || "");
    });
    return result;
  }
}

// Export singleton instance
export const emailServiceManager = new EmailServiceManager();
