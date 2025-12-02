import EmailTemplate from "../models/EmailTemplate.js";
import { dbConnect } from "./dbConnect.js";

const basicTemplates = [
  {
    name: "Welcome Email",
    category: "welcome",
    subject: "Welcome to {{company_name}}! 🎉",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -20px -20px 20px -20px;
        }
        .welcome-message {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
        }
        .content {
            padding: 20px 0;
        }
        .button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            border-top: 1px solid #eee;
            padding-top: 20px;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="welcome-message">Welcome to {{company_name}}!</div>
            <p>We're excited to have you on board</p>
        </div>
        <div class="content">
            <p>Hello {{user_name}},</p>
            
            <p>Welcome to <strong>{{company_name}}</strong>! We're thrilled to have you join our team and embark on this journey with us.</p>
            
            <p>Here's what you can expect:</p>
            <ul>
                <li>Access to your personalized dashboard</li>
                <li>Team collaboration tools</li>
                <li>Regular updates and communications</li>
                <li>Support when you need it</li>
            </ul>
            
            <p>To get started, click the button below to access your account:</p>
            
            <div style="text-align: center;">
                <a href="{{dashboard_url}}" class="button">Access Dashboard</a>
            </div>
            
            <p>If you have any questions or need assistance, don't hesitate to reach out to our support team at {{support_email}}.</p>
            
            <p>Once again, welcome aboard!</p>
            
            <p>Best regards,<br>
            The {{company_name}} Team</p>
        </div>
        <div class="footer">
            <p>This email was sent to {{user_email}}. If you didn't expect this email, please contact support.</p>
            <p>&copy; {{current_year}} {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
Welcome to {{company_name}}!

Hello {{user_name}},

Welcome to {{company_name}}! We're thrilled to have you join our team.

Here's what you can expect:
- Access to your personalized dashboard
- Team collaboration tools
- Regular updates and communications
- Support when you need it

To get started, visit: {{dashboard_url}}

If you have any questions, contact us at {{support_email}}.

Best regards,
The {{company_name}} Team

This email was sent to {{user_email}}.
© {{current_year}} {{company_name}}. All rights reserved.
    `,
    variables: [
      { name: "user_name", description: "User's full name", required: true },
      {
        name: "user_email",
        description: "User's email address",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      {
        name: "dashboard_url",
        description: "Link to user dashboard",
        required: true,
      },
      {
        name: "support_email",
        description: "Support contact email",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
  {
    name: "Password Reset",
    category: "system",
    subject: "Reset Your {{company_name}} Password 🔐",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset - {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -20px -20px 20px -20px;
        }
        .reset-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .content {
            padding: 20px 0;
        }
        .reset-button {
            display: inline-block;
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
            font-size: 16px;
        }
        .security-note {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            border-top: 1px solid #eee;
            padding-top: 20px;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="reset-icon">🔐</div>
            <h1>Password Reset Request</h1>
            <p>Secure your {{company_name}} account</p>
        </div>
        <div class="content">
            <p>Hello {{user_name}},</p>
            
            <p>We received a request to reset the password for your {{company_name}} account associated with {{user_email}}.</p>
            
            <p>To reset your password, click the button below:</p>
            
            <div style="text-align: center;">
                <a href="{{reset_url}}" class="reset-button">Reset Password</a>
            </div>
            
            <div class="security-note">
                <strong>⚠️ Security Notice:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>This link will expire in {{expiry_time}} minutes</li>
                    <li>If you didn't request this reset, please ignore this email</li>
                    <li>Your password will remain unchanged until you create a new one</li>
                </ul>
            </div>
            
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666; font-size: 14px;">{{reset_url}}</p>
            
            <p>If you didn't request a password reset, please contact our security team immediately at {{security_email}}.</p>
            
            <p>Best regards,<br>
            The {{company_name}} Security Team</p>
        </div>
        <div class="footer">
            <p>This is an automated security email sent to {{user_email}}.</p>
            <p>&copy; {{current_year}} {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
Password Reset Request - {{company_name}}

Hello {{user_name}},

We received a request to reset the password for your {{company_name}} account ({{user_email}}).

To reset your password, visit: {{reset_url}}

SECURITY NOTICE:
- This link expires in {{expiry_time}} minutes
- If you didn't request this reset, please ignore this email
- Contact security team: {{security_email}}

Best regards,
The {{company_name}} Security Team

© {{current_year}} {{company_name}}. All rights reserved.
    `,
    variables: [
      { name: "user_name", description: "User's full name", required: true },
      {
        name: "user_email",
        description: "User's email address",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      { name: "reset_url", description: "Password reset link", required: true },
      {
        name: "expiry_time",
        description: "Link expiry time in minutes",
        required: true,
      },
      {
        name: "security_email",
        description: "Security team contact email",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
  {
    name: "Account Verification",
    category: "system",
    subject: "Verify Your {{company_name}} Account ✅",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Account - {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #00b894 0%, #00cec9 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -20px -20px 20px -20px;
        }
        .verify-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .content {
            padding: 20px 0;
        }
        .verify-button {
            display: inline-block;
            background: linear-gradient(135deg, #00b894 0%, #00cec9 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
            font-size: 16px;
        }
        .steps {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            border-top: 1px solid #eee;
            padding-top: 20px;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="verify-icon">✅</div>
            <h1>Verify Your Account</h1>
            <p>One step closer to accessing {{company_name}}</p>
        </div>
        <div class="content">
            <p>Hello {{user_name}},</p>
            
            <p>Thank you for registering with {{company_name}}! To complete your account setup, please verify your email address.</p>
            
            <div style="text-align: center;">
                <a href="{{verification_url}}" class="verify-button">Verify Email Address</a>
            </div>
            
            <div class="steps">
                <h3>What happens after verification:</h3>
                <ol>
                    <li>Your account will be activated</li>
                    <li>You'll gain access to your dashboard</li>
                    <li>You can start using all features</li>
                    <li>You'll receive important updates and notifications</li>
                </ol>
            </div>
            
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666; font-size: 14px;">{{verification_url}}</p>
            
            <p><strong>⏰ Important:</strong> This verification link will expire in {{expiry_time}} hours.</p>
            
            <p>If you didn't create an account with us, please ignore this email or contact our support team at {{support_email}}.</p>
            
            <p>Best regards,<br>
            The {{company_name}} Team</p>
        </div>
        <div class="footer">
            <p>This verification email was sent to {{user_email}}.</p>
            <p>&copy; {{current_year}} {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
Verify Your {{company_name}} Account

Hello {{user_name}},

Thank you for registering! Please verify your email address to complete setup.

Verification link: {{verification_url}}

After verification:
1. Account activation
2. Dashboard access
3. Full feature access
4. Important notifications

This link expires in {{expiry_time}} hours.

If you didn't create an account, please ignore this email or contact {{support_email}}.

Best regards,
The {{company_name}} Team

© {{current_year}} {{company_name}}. All rights reserved.
    `,
    variables: [
      { name: "user_name", description: "User's full name", required: true },
      {
        name: "user_email",
        description: "User's email address",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      {
        name: "verification_url",
        description: "Email verification link",
        required: true,
      },
      {
        name: "expiry_time",
        description: "Link expiry time in hours",
        required: true,
      },
      {
        name: "support_email",
        description: "Support contact email",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
  {
    name: "Account Activated",
    category: "notification",
    subject: "Your {{company_name}} Account is Now Active! 🎉",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Account Activated - {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -20px -20px 20px -20px;
        }
        .success-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .content {
            padding: 20px 0;
        }
        .login-button {
            display: inline-block;
            background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
            font-size: 16px;
        }
        .features {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            border-top: 1px solid #eee;
            padding-top: 20px;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="success-icon">🎉</div>
            <h1>Account Activated!</h1>
            <p>Welcome to {{company_name}}</p>
        </div>
        <div class="content">
            <p>Hello {{user_name}},</p>
            
            <p>Congratulations! Your {{company_name}} account has been successfully activated and you're all set to get started.</p>
            
            <div style="text-align: center;">
                <a href="{{login_url}}" class="login-button">Access Your Account</a>
            </div>
            
            <div class="features">
                <h3>🚀 You now have access to:</h3>
                <ul>
                    <li><strong>Dashboard:</strong> Overview of your account and activities</li>
                    <li><strong>Profile Management:</strong> Update your information and preferences</li>
                    <li><strong>Team Collaboration:</strong> Connect and work with your team</li>
                    <li><strong>Support:</strong> 24/7 assistance when you need it</li>
                    <li><strong>Mobile App:</strong> Access on the go</li>
                </ul>
            </div>
            
            <p><strong>Your account details:</strong></p>
            <ul>
                <li>Email: {{user_email}}</li>
                <li>Account Type: {{account_type}}</li>
                <li>Activation Date: {{activation_date}}</li>
            </ul>
            
            <p>Need help getting started? Check out our <a href="{{help_url}}">Getting Started Guide</a> or contact our support team at {{support_email}}.</p>
            
            <p>We're excited to have you on board and look forward to helping you achieve your goals!</p>
            
            <p>Best regards,<br>
            The {{company_name}} Team</p>
        </div>
        <div class="footer">
            <p>This notification was sent to {{user_email}}.</p>
            <p>&copy; {{current_year}} {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
Account Activated! - {{company_name}}

Hello {{user_name}},

Congratulations! Your {{company_name}} account has been successfully activated.

Login here: {{login_url}}

You now have access to:
- Dashboard and account overview
- Profile management
- Team collaboration tools
- 24/7 support
- Mobile app access

Account Details:
- Email: {{user_email}}
- Account Type: {{account_type}}
- Activation Date: {{activation_date}}

Need help? Visit: {{help_url}} or contact {{support_email}}

Best regards,
The {{company_name}} Team

© {{current_year}} {{company_name}}. All rights reserved.
    `,
    variables: [
      { name: "user_name", description: "User's full name", required: true },
      {
        name: "user_email",
        description: "User's email address",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      { name: "login_url", description: "Login page URL", required: true },
      { name: "account_type", description: "Type of account", required: true },
      {
        name: "activation_date",
        description: "Account activation date",
        required: true,
      },
      {
        name: "help_url",
        description: "Help/documentation URL",
        required: true,
      },
      {
        name: "support_email",
        description: "Support contact email",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
  {
    name: "Account Suspended",
    category: "notification",
    subject: "Important: {{company_name}} Account Status Update 🚫",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Account Suspended - {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #e17055 0%, #d63031 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -20px -20px 20px -20px;
        }
        .warning-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .content {
            padding: 20px 0;
        }
        .contact-button {
            display: inline-block;
            background: linear-gradient(135deg, #e17055 0%, #d63031 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
            font-size: 16px;
        }
        .suspension-details {
            background-color: #fff5f5;
            border-left: 4px solid #e17055;
            padding: 20px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            border-top: 1px solid #eee;
            padding-top: 20px;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="warning-icon">🚫</div>
            <h1>Account Suspended</h1>
            <p>{{company_name}} Account Status Update</p>
        </div>
        <div class="content">
            <p>Hello {{user_name}},</p>
            
            <p>We're writing to inform you that your {{company_name}} account ({{user_email}}) has been temporarily suspended.</p>
            
            <div class="suspension-details">
                <h3>📋 Suspension Details:</h3>
                <ul>
                    <li><strong>Reason:</strong> {{suspension_reason}}</li>
                    <li><strong>Date:</strong> {{suspension_date}}</li>
                    <li><strong>Reference ID:</strong> {{reference_id}}</li>
                    {{#if suspension_duration}}
                    <li><strong>Duration:</strong> {{suspension_duration}}</li>
                    {{/if}}
                </ul>
            </div>
            
            <p><strong>What this means:</strong></p>
            <ul>
                <li>You cannot access your account dashboard</li>
                <li>All services are temporarily unavailable</li>
                <li>Your data remains secure and unchanged</li>
                <li>You may receive limited email notifications</li>
            </ul>
            
            <p><strong>Next Steps:</strong></p>
            <ol>
                <li>Review the suspension reason above</li>
                <li>Gather any relevant information or documentation</li>
                <li>Contact our support team to discuss resolution</li>
                <li>Follow the provided instructions for reinstatement</li>
            </ol>
            
            <div style="text-align: center;">
                <a href="{{contact_url}}" class="contact-button">Contact Support</a>
            </div>
            
            <p>You can also reach us directly at {{support_email}} or call {{support_phone}} during business hours.</p>
            
            <p>We take account security and policy compliance seriously. If you believe this suspension is in error, please contact us immediately with supporting documentation.</p>
            
            <p>Best regards,<br>
            The {{company_name}} Compliance Team</p>
        </div>
        <div class="footer">
            <p>This is an official account notification sent to {{user_email}}.</p>
            <p>&copy; {{current_year}} {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
Account Suspended - {{company_name}}

Hello {{user_name}},

Your {{company_name}} account ({{user_email}}) has been temporarily suspended.

SUSPENSION DETAILS:
- Reason: {{suspension_reason}}
- Date: {{suspension_date}}
- Reference ID: {{reference_id}}
{{#if suspension_duration}}- Duration: {{suspension_duration}}{{/if}}

What this means:
- Cannot access account dashboard
- Services temporarily unavailable
- Data remains secure
- Limited email notifications

Next Steps:
1. Review suspension reason
2. Gather relevant documentation
3. Contact support team
4. Follow reinstatement instructions

Contact Support: {{contact_url}}
Email: {{support_email}}
Phone: {{support_phone}}

Best regards,
The {{company_name}} Compliance Team

© {{current_year}} {{company_name}}. All rights reserved.
    `,
    variables: [
      { name: "user_name", description: "User's full name", required: true },
      {
        name: "user_email",
        description: "User's email address",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      {
        name: "suspension_reason",
        description: "Reason for account suspension",
        required: true,
      },
      {
        name: "suspension_date",
        description: "Date of suspension",
        required: true,
      },
      {
        name: "reference_id",
        description: "Support reference ID",
        required: true,
      },
      {
        name: "suspension_duration",
        description: "Duration of suspension (optional)",
        required: false,
      },
      {
        name: "contact_url",
        description: "Support contact URL",
        required: true,
      },
      {
        name: "support_email",
        description: "Support contact email",
        required: true,
      },
      {
        name: "support_phone",
        description: "Support phone number",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
  {
    name: "Password Changed",
    category: "system",
    subject: "Password Changed Successfully - {{company_name}} 🔐",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Changed - {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #0984e3 0%, #74b9ff 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -20px -20px 20px -20px;
        }
        .security-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .content {
            padding: 20px 0;
        }
        .security-info {
            background-color: #e8f4fd;
            border-left: 4px solid #0984e3;
            padding: 20px;
            margin: 20px 0;
        }
        .contact-button {
            display: inline-block;
            background: linear-gradient(135deg, #d63031 0%, #e17055 100%);
            color: white;
            padding: 12px 25px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 10px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            border-top: 1px solid #eee;
            padding-top: 20px;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="security-icon">🔐</div>
            <h1>Password Changed</h1>
            <p>{{company_name}} Security Notification</p>
        </div>
        <div class="content">
            <p>Hello {{user_name}},</p>
            
            <p>This is a security notification to confirm that your {{company_name}} account password was successfully changed.</p>
            
            <div class="security-info">
                <h3>🔒 Security Details:</h3>
                <ul>
                    <li><strong>Account:</strong> {{user_email}}</li>
                    <li><strong>Date & Time:</strong> {{change_datetime}}</li>
                    <li><strong>IP Address:</strong> {{ip_address}}</li>
                    <li><strong>Location:</strong> {{location}}</li>
                    <li><strong>Device:</strong> {{device_info}}</li>
                </ul>
            </div>
            
            <p><strong>✅ What happened:</strong></p>
            <ul>
                <li>Your password was successfully updated</li>
                <li>All active sessions have been logged out for security</li>
                <li>You'll need to log in again with your new password</li>
                <li>Two-factor authentication settings remain unchanged</li>
            </ul>
            
            <p><strong>⚠️ If this wasn't you:</strong></p>
            <p>If you did not make this change, your account may be compromised. Please take immediate action:</p>
            <ol>
                <li>Contact our security team immediately</li>
                <li>Review your account activity</li>
                <li>Update your security settings</li>
                <li>Consider enabling additional security features</li>
            </ol>
            
            <div style="text-align: center;">
                <a href="{{security_url}}" class="contact-button">Report Unauthorized Access</a>
            </div>
            
            <p><strong>💡 Security Tips:</strong></p>
            <ul>
                <li>Use a strong, unique password</li>
                <li>Enable two-factor authentication</li>
                <li>Regularly review account activity</li>
                <li>Keep your contact information updated</li>
            </ul>
            
            <p>If you have any questions about account security, contact us at {{security_email}}.</p>
            
            <p>Best regards,<br>
            The {{company_name}} Security Team</p>
        </div>
        <div class="footer">
            <p>This is an automated security notification sent to {{user_email}}.</p>
            <p>For your protection, we monitor all account changes.</p>
            <p>&copy; {{current_year}} {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
Password Changed - {{company_name}} Security Notification

Hello {{user_name}},

Your {{company_name}} account password was successfully changed.

SECURITY DETAILS:
- Account: {{user_email}}
- Date & Time: {{change_datetime}}
- IP Address: {{ip_address}}
- Location: {{location}}
- Device: {{device_info}}

What happened:
- Password successfully updated
- All sessions logged out for security
- Login required with new password
- 2FA settings unchanged

If this wasn't you:
1. Contact security team immediately
2. Review account activity
3. Update security settings
4. Enable additional security features

Report issues: {{security_url}}
Security team: {{security_email}}

Security Tips:
- Use strong, unique passwords
- Enable two-factor authentication
- Review account activity regularly
- Keep contact info updated

Best regards,
The {{company_name}} Security Team

© {{current_year}} {{company_name}}. All rights reserved.
    `,
    variables: [
      { name: "user_name", description: "User's full name", required: true },
      {
        name: "user_email",
        description: "User's email address",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      {
        name: "change_datetime",
        description: "Date and time of password change",
        required: true,
      },
      {
        name: "ip_address",
        description: "IP address used for change",
        required: true,
      },
      { name: "location", description: "Geographic location", required: true },
      {
        name: "device_info",
        description: "Device/browser information",
        required: true,
      },
      {
        name: "security_url",
        description: "Security reporting URL",
        required: true,
      },
      {
        name: "security_email",
        description: "Security team contact email",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
  {
    name: "Birthday Wishes",
    category: "general",
    subject: "Happy Birthday, {{employee_name}}! 🎂",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Happy Birthday - {{company_name}}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            border-radius: 15px;
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        .header {
            text-align: center;
            background: linear-gradient(135deg, #ff6b6b 0%, #feca57 100%);
            color: white;
            padding: 30px 20px;
            position: relative;
        }
        .birthday-animation {
            font-size: 60px;
            margin-bottom: 10px;
            animation: bounce 2s infinite;
        }
        @keyframes bounce {
            0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
            40% { transform: translateY(-10px); }
            60% { transform: translateY(-5px); }
        }
        .confetti {
            position: absolute;
            top: 10px;
            left: 50%;
            transform: translateX(-50%);
            font-size: 20px;
            animation: confetti 3s infinite;
        }
        @keyframes confetti {
            0%, 100% { transform: translateX(-50%) rotate(0deg); }
            25% { transform: translateX(-45%) rotate(5deg); }
            75% { transform: translateX(-55%) rotate(-5deg); }
        }
        .content {
            padding: 30px;
            text-align: center;
        }
        .birthday-message {
            font-size: 24px;
            font-weight: bold;
            color: #333;
            margin: 20px 0;
        }
        .celebration-box {
            background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
            padding: 25px;
            border-radius: 10px;
            margin: 25px 0;
        }
        .gift-button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 25px;
            font-weight: bold;
            margin: 20px 10px;
            font-size: 16px;
            transition: transform 0.3s;
        }
        .gift-button:hover {
            transform: translateY(-2px);
        }
        .team-wishes {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 14px;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="confetti">🎉 ✨ 🎊 ✨ 🎉</div>
            <div class="birthday-animation">🎂</div>
            <h1>Happy Birthday!</h1>
            <p>Today is all about celebrating YOU!</p>
        </div>
        <div class="content">
            <div class="birthday-message">
                Happy Birthday, {{employee_name}}! 🎉
            </div>
            
            <p>On behalf of everyone at {{company_name}}, we want to wish you the most wonderful birthday!</p>
            
            <div class="celebration-box">
                <h3>🎈 Birthday Celebration Details 🎈</h3>
                <p><strong>🎂 Birthday:</strong> {{birthday_date}}</p>
                <p><strong>🏢 Department:</strong> {{department}}</p>
                <p><strong>📅 Years with us:</strong> {{years_with_company}} years</p>
                <p><strong>🎁 Special surprise:</strong> {{birthday_surprise}}</p>
            </div>
            
            <p>Your dedication, creativity, and positive energy make {{company_name}} a better place every day. We're grateful to have you as part of our team!</p>
            
            <div class="team-wishes">
                <h3>💝 Birthday Wishes from the Team:</h3>
                <p><em>"{{team_message}}"</em></p>
                <p>- From all of us at {{company_name}} 💙</p>
            </div>
            
            <p><strong>🎊 Birthday Perks:</strong></p>
            <ul style="text-align: left; display: inline-block;">
                <li>🏖️ Extra day off to celebrate</li>
                <li>🍰 Birthday cake in the break room</li>
                <li>🎁 Special birthday gift</li>
                <li>📸 Birthday photo for the company wall</li>
                <li>🥳 Team celebration at {{celebration_time}}</li>
            </ul>
            
            <div>
                <a href="{{calendar_url}}" class="gift-button">📅 View Team Celebration</a>
                <a href="{{gift_url}}" class="gift-button">🎁 Claim Birthday Gift</a>
            </div>
            
            <p>We hope your special day is filled with happiness, laughter, and all your favorite things!</p>
            
            <p style="font-size: 18px; font-weight: bold; color: #ff6b6b;">
                Have the most amazing birthday, {{employee_name}}! 🎂✨
            </p>
            
            <p>With warmest birthday wishes,<br>
            <strong>The {{company_name}} Team</strong> 💙</p>
        </div>
        <div class="footer">
            <p>🎉 Birthday celebration email sent with love from {{company_name}} 🎉</p>
            <p>&copy; {{current_year}} {{company_name}}. Making birthdays special!</p>
        </div>
    </div>
</body>
</html>
    `,
    textContent: `
🎂 Happy Birthday, {{employee_name}}! 🎉

Dear {{employee_name}},

Happy Birthday from everyone at {{company_name}}!

BIRTHDAY CELEBRATION DETAILS:
🎂 Birthday: {{birthday_date}}
🏢 Department: {{department}}
📅 Years with us: {{years_with_company}} years
🎁 Special surprise: {{birthday_surprise}}

Your dedication and positive energy make our company better every day!

TEAM MESSAGE:
"{{team_message}}"
- From all of us at {{company_name}}

BIRTHDAY PERKS:
🏖️ Extra day off to celebrate
🍰 Birthday cake in break room
🎁 Special birthday gift
📸 Birthday photo for company wall
🥳 Team celebration at {{celebration_time}}

Links:
📅 Team Celebration: {{calendar_url}}
🎁 Birthday Gift: {{gift_url}}

Have the most amazing birthday!

With warmest wishes,
The {{company_name}} Team 💙

© {{current_year}} {{company_name}}. Making birthdays special!
    `,
    variables: [
      {
        name: "employee_name",
        description: "Employee's full name",
        required: true,
      },
      { name: "company_name", description: "Company name", required: true },
      {
        name: "birthday_date",
        description: "Employee's birthday date",
        required: true,
      },
      {
        name: "department",
        description: "Employee's department",
        required: true,
      },
      {
        name: "years_with_company",
        description: "Years employed",
        required: true,
      },
      {
        name: "birthday_surprise",
        description: "Special birthday surprise",
        required: true,
      },
      {
        name: "team_message",
        description: "Personal message from team",
        required: true,
      },
      {
        name: "celebration_time",
        description: "Time of team celebration",
        required: true,
      },
      {
        name: "calendar_url",
        description: "Link to celebration calendar event",
        required: true,
      },
      {
        name: "gift_url",
        description: "Link to claim birthday gift",
        required: true,
      },
      { name: "current_year", description: "Current year", required: true },
    ],
    isActive: true,
  },
];

export async function seedEmailTemplates(companyId, createdBy) {
  try {
    await dbConnect();

    console.log("🌱 Starting email template seeding...");

    const createdTemplates = [];

    for (const template of basicTemplates) {
      // Check if template already exists for this company
      const existingTemplate = await EmailTemplate.findOne({
        name: template.name,
        company: companyId,
      });

      if (existingTemplate) {
        console.log(
          `⚠️ Template "${template.name}" already exists for this company. Skipping...`
        );
        continue;
      }

      // Create new template with company association
      const slug = template.name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();

      const newTemplate = await EmailTemplate.create({
        ...template,
        slug: slug,
        company: companyId,
        createdBy: createdBy,
        version: 1,
        designSettings: {
          theme: "corporate",
          primaryColor: "#667eea",
          fontFamily: "Arial",
        },
      });

      createdTemplates.push(newTemplate);
      console.log(`✅ Created template: ${template.name}`);
    }

    console.log(
      `🎉 Seeding completed! Created ${createdTemplates.length} new templates.`
    );
    return createdTemplates;
  } catch (error) {
    console.error("❌ Error seeding email templates:", error);
    throw error;
  }
}
