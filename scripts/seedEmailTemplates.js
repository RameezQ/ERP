// scripts/seedEmailTemplates.js
import { dbConnect } from "../src/lib/dbConnect.js";
import EmailTemplate from "../src/models/EmailTemplate.js";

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
    <title>Welcome</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #007bff; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to {{company_name}}!</h1>
        </div>
        <div class="content">
            <h2>Hello {{user_name}},</h2>
            <p>We're excited to have you join our team! Your account has been successfully created.</p>
            <p><strong>Your Login Details:</strong></p>
            <ul>
                <li>Email: {{user_email}}</li>
                <li>Username: {{username}}</li>
            </ul>
            <p>To get started, please click the button below to activate your account:</p>
            <a href="{{activation_link}}" class="button">Activate Account</a>
            <p>If you have any questions, feel free to reach out to our support team.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Welcome to {{company_name}}!

Hello {{user_name}},

We're excited to have you join our team! Your account has been successfully created.

Your Login Details:
- Email: {{user_email}}
- Username: {{username}}

To get started, please visit: {{activation_link}}

If you have any questions, feel free to reach out to our support team.

© 2025 {{company_name}}. All rights reserved.`,
    variables: [
      {
        name: "user_name",
        description: "User's full name",
        defaultValue: "John Doe",
      },
      {
        name: "user_email",
        description: "User's email address",
        defaultValue: "user@example.com",
      },
      {
        name: "username",
        description: "User's login username",
        defaultValue: "johndoe",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      {
        name: "activation_link",
        description: "Account activation URL",
        defaultValue: "https://yoursite.com/activate",
      },
    ],
    isDefault: true,
  },
  {
    name: "Password Reset",
    category: "transactional",
    subject: "Reset Your Password - {{company_name}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #dc3545; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .button { display: inline-block; padding: 12px 24px; background-color: #dc3545; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔒 Password Reset Request</h1>
        </div>
        <div class="content">
            <h2>Hello {{user_name}},</h2>
            <p>We received a request to reset the password for your account at {{company_name}}.</p>
            <div class="warning">
                <strong>⚠️ Security Notice:</strong> This reset link will expire in {{expiry_time}} for your security.
            </div>
            <p>Click the button below to reset your password:</p>
            <a href="{{reset_link}}" class="button">Reset Password</a>
            <p><strong>Didn't request this?</strong> If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Password Reset Request

Hello {{user_name}},

We received a request to reset the password for your account at {{company_name}}.

Security Notice: This reset link will expire in {{expiry_time}} for your security.

Reset your password: {{reset_link}}

Didn't request this? If you didn't request a password reset, please ignore this email. Your password will remain unchanged.

© 2025 {{company_name}}. All rights reserved.`,
    variables: [
      {
        name: "user_name",
        description: "User's full name",
        defaultValue: "John Doe",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      {
        name: "reset_link",
        description: "Password reset URL",
        defaultValue: "https://yoursite.com/reset-password",
      },
      {
        name: "expiry_time",
        description: "Link expiry time",
        defaultValue: "24 hours",
      },
    ],
    isDefault: true,
  },
  {
    name: "Employee Onboarding",
    category: "notification",
    subject: "Welcome to the Team! Your Onboarding Details - {{company_name}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Employee Onboarding</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #28a745; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .info-box { background-color: #e7f3ff; border-left: 4px solid #007bff; padding: 15px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background-color: #28a745; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎉 Welcome to {{company_name}}!</h1>
        </div>
        <div class="content">
            <h2>Hello {{employee_name}},</h2>
            <p>Congratulations! We're thrilled to welcome you to our team as a <strong>{{job_title}}</strong> in the <strong>{{department}}</strong> department.</p>
            
            <div class="info-box">
                <h3>📅 Your First Day Details:</h3>
                <ul>
                    <li><strong>Start Date:</strong> {{start_date}}</li>
                    <li><strong>Report To:</strong> {{manager_name}}</li>
                    <li><strong>Department:</strong> {{department}}</li>
                    <li><strong>Employee ID:</strong> {{employee_id}}</li>
                </ul>
            </div>
            
            <p>Please complete your onboarding process by accessing your employee portal:</p>
            <a href="{{portal_link}}" class="button">Access Employee Portal</a>
            
            <h3>📋 What to Bring on Your First Day:</h3>
            <ul>
                <li>Original identification documents</li>
                <li>Signed employment contract</li>
                <li>Bank account details for payroll</li>
                <li>Emergency contact information</li>
            </ul>
            
            <p>We look forward to having you on board!</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Welcome to {{company_name}}!

Hello {{employee_name}},

Congratulations! We're thrilled to welcome you to our team as a {{job_title}} in the {{department}} department.

Your First Day Details:
- Start Date: {{start_date}}
- Report To: {{manager_name}}
- Department: {{department}}
- Employee ID: {{employee_id}}

Please complete your onboarding process: {{portal_link}}

What to Bring on Your First Day:
- Original identification documents
- Signed employment contract
- Bank account details for payroll
- Emergency contact information

We look forward to having you on board!

© 2025 {{company_name}}. All rights reserved.`,
    variables: [
      {
        name: "employee_name",
        description: "New employee's full name",
        defaultValue: "John Smith",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      {
        name: "job_title",
        description: "Employee's job title",
        defaultValue: "Software Developer",
      },
      {
        name: "department",
        description: "Department name",
        defaultValue: "IT Department",
      },
      {
        name: "start_date",
        description: "Employee start date",
        defaultValue: "September 1, 2025",
      },
      {
        name: "manager_name",
        description: "Direct manager's name",
        defaultValue: "Jane Manager",
      },
      {
        name: "employee_id",
        description: "Employee ID number",
        defaultValue: "EMP001",
      },
      {
        name: "portal_link",
        description: "Employee portal URL",
        defaultValue: "https://yoursite.com/portal",
      },
    ],
    isDefault: false,
  },
  {
    name: "Meeting Reminder",
    category: "reminder",
    subject: "📅 Meeting Reminder: {{meeting_title}} - {{meeting_date}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Meeting Reminder</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #ffc107; color: #212529; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .meeting-details { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 5px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 10px 5px; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📅 Meeting Reminder</h1>
        </div>
        <div class="content">
            <h2>Hello {{attendee_name}},</h2>
            <p>This is a friendly reminder about your upcoming meeting.</p>
            
            <div class="meeting-details">
                <h3>{{meeting_title}}</h3>
                <p><strong>📅 Date:</strong> {{meeting_date}}</p>
                <p><strong>🕐 Time:</strong> {{meeting_time}}</p>
                <p><strong>📍 Location:</strong> {{meeting_location}}</p>
                <p><strong>👥 Organizer:</strong> {{organizer_name}}</p>
                
                {{#if agenda}}
                <p><strong>📋 Agenda:</strong></p>
                <p>{{meeting_agenda}}</p>
                {{/if}}
            </div>
            
            <div style="text-align: center;">
                <a href="{{calendar_link}}" class="button">Add to Calendar</a>
                <a href="{{meeting_link}}" class="button">Join Meeting</a>
            </div>
            
            <p>Please confirm your attendance or let us know if you can't make it.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Meeting Reminder

Hello {{attendee_name}},

This is a friendly reminder about your upcoming meeting.

Meeting Details:
- Title: {{meeting_title}}
- Date: {{meeting_date}}
- Time: {{meeting_time}}
- Location: {{meeting_location}}
- Organizer: {{organizer_name}}
- Agenda: {{meeting_agenda}}

Meeting Link: {{meeting_link}}
Calendar Link: {{calendar_link}}

Please confirm your attendance or let us know if you can't make it.

© 2025 {{company_name}}. All rights reserved.`,
    variables: [
      {
        name: "attendee_name",
        description: "Meeting attendee's name",
        defaultValue: "John Doe",
      },
      {
        name: "meeting_title",
        description: "Meeting title/subject",
        defaultValue: "Weekly Team Meeting",
      },
      {
        name: "meeting_date",
        description: "Meeting date",
        defaultValue: "September 15, 2025",
      },
      {
        name: "meeting_time",
        description: "Meeting time",
        defaultValue: "10:00 AM - 11:00 AM",
      },
      {
        name: "meeting_location",
        description: "Meeting location",
        defaultValue: "Conference Room A",
      },
      {
        name: "organizer_name",
        description: "Meeting organizer",
        defaultValue: "Jane Smith",
      },
      {
        name: "meeting_agenda",
        description: "Meeting agenda",
        defaultValue: "Project updates and planning",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      {
        name: "calendar_link",
        description: "Calendar invitation link",
        defaultValue: "https://calendar.example.com",
      },
      {
        name: "meeting_link",
        description: "Online meeting link",
        defaultValue: "https://meet.example.com/room123",
      },
    ],
    isDefault: true,
  },
  {
    name: "Leave Approval",
    category: "notification",
    subject: "✅ Leave Request {{status}} - {{leave_type}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Leave Approval</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #28a745; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .status-approved { background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .status-rejected { background-color: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .leave-details { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📋 Leave Request Update</h1>
        </div>
        <div class="content">
            <h2>Hello {{employee_name}},</h2>
            <p>Your leave request has been <strong>{{status}}</strong>.</p>
            
            <div class="{{status_class}}">
                <h3>Status: {{status}}</h3>
                {{#if approval_comments}}
                <p><strong>Comments:</strong> {{approval_comments}}</p>
                {{/if}}
            </div>
            
            <div class="leave-details">
                <h3>Leave Details:</h3>
                <p><strong>Type:</strong> {{leave_type}}</p>
                <p><strong>From:</strong> {{start_date}}</p>
                <p><strong>To:</strong> {{end_date}}</p>
                <p><strong>Duration:</strong> {{duration}} day(s)</p>
                <p><strong>Reason:</strong> {{leave_reason}}</p>
                <p><strong>Approved by:</strong> {{approver_name}}</p>
            </div>
            
            <p>For any questions regarding your leave, please contact HR or your manager.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Leave Request Update

Hello {{employee_name}},

Your leave request has been {{status}}.

Status: {{status}}
Comments: {{approval_comments}}

Leave Details:
- Type: {{leave_type}}
- From: {{start_date}}
- To: {{end_date}}
- Duration: {{duration}} day(s)
- Reason: {{leave_reason}}
- Approved by: {{approver_name}}

For any questions regarding your leave, please contact HR or your manager.

© 2025 {{company_name}}. All rights reserved.`,
    variables: [
      {
        name: "employee_name",
        description: "Employee's full name",
        defaultValue: "John Doe",
      },
      {
        name: "status",
        description: "Leave approval status",
        defaultValue: "Approved",
      },
      {
        name: "status_class",
        description: "CSS class for status",
        defaultValue: "status-approved",
      },
      {
        name: "leave_type",
        description: "Type of leave",
        defaultValue: "Annual Leave",
      },
      {
        name: "start_date",
        description: "Leave start date",
        defaultValue: "September 20, 2025",
      },
      {
        name: "end_date",
        description: "Leave end date",
        defaultValue: "September 22, 2025",
      },
      {
        name: "duration",
        description: "Leave duration in days",
        defaultValue: "3",
      },
      {
        name: "leave_reason",
        description: "Reason for leave",
        defaultValue: "Personal vacation",
      },
      {
        name: "approver_name",
        description: "Manager who approved",
        defaultValue: "Jane Manager",
      },
      {
        name: "approval_comments",
        description: "Approval comments",
        defaultValue: "Approved. Have a great vacation!",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
    ],
    isDefault: true,
  },
  {
    name: "System Notification",
    category: "notification",
    subject: "🔔 {{notification_title}} - {{company_name}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>System Notification</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #6f42c1; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .notification-box { background-color: #e2e3e5; border-left: 4px solid #6f42c1; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background-color: #6f42c1; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔔 System Notification</h1>
        </div>
        <div class="content">
            <h2>Hello {{user_name}},</h2>
            
            <div class="notification-box">
                <h3>{{notification_title}}</h3>
                <p>{{notification_message}}</p>
                
                {{#if action_required}}
                <p><strong>⚠️ Action Required:</strong> {{action_description}}</p>
                {{/if}}
            </div>
            
            {{#if action_link}}
            <div style="text-align: center;">
                <a href="{{action_link}}" class="button">{{action_button_text}}</a>
            </div>
            {{/if}}
            
            <p><strong>Notification Time:</strong> {{notification_time}}</p>
            <p>This is an automated message from {{company_name}} system.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `System Notification

Hello {{user_name}},

{{notification_title}}

{{notification_message}}

Action Required: {{action_description}}
Action Link: {{action_link}}

Notification Time: {{notification_time}}

This is an automated message from {{company_name}} system.

© 2025 {{company_name}}. All rights reserved.`,
    variables: [
      {
        name: "user_name",
        description: "User's full name",
        defaultValue: "John Doe",
      },
      {
        name: "notification_title",
        description: "Notification title",
        defaultValue: "System Update Available",
      },
      {
        name: "notification_message",
        description: "Main notification message",
        defaultValue: "A new system update is available for your account.",
      },
      {
        name: "action_required",
        description: "Whether action is needed",
        defaultValue: "true",
      },
      {
        name: "action_description",
        description: "What action is needed",
        defaultValue: "Please update your profile information",
      },
      {
        name: "action_link",
        description: "Link for required action",
        defaultValue: "https://yoursite.com/profile",
      },
      {
        name: "action_button_text",
        description: "Action button text",
        defaultValue: "Update Profile",
      },
      {
        name: "notification_time",
        description: "When notification was sent",
        defaultValue: "August 29, 2025 at 10:30 AM",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
    ],
    isDefault: false,
  },
  {
    name: "Monthly Newsletter",
    category: "newsletter",
    subject: "📰 {{company_name}} Monthly Update - {{month}} {{year}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Monthly Newsletter</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #343a40; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .section { margin: 30px 0; padding: 20px; border-left: 4px solid #007bff; background-color: #f8f9fa; }
        .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
        .footer { background-color: #343a40; color: white; padding: 20px; text-align: center; }
        .social-links { text-align: center; margin: 20px 0; }
        .social-links a { margin: 0 10px; color: #007bff; text-decoration: none; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📰 {{company_name}} Newsletter</h1>
            <p>{{month}} {{year}} Edition</p>
        </div>
        <div class="content">
            <h2>Hello {{subscriber_name}},</h2>
            <p>Welcome to our monthly newsletter! Here's what's been happening at {{company_name}}.</p>
            
            <div class="section">
                <h3>🎉 Company Highlights</h3>
                <p>{{company_highlights}}</p>
            </div>
            
            <div class="section">
                <h3>👥 Team Updates</h3>
                <p>{{team_updates}}</p>
            </div>
            
            <div class="section">
                <h3>🚀 New Features</h3>
                <p>{{new_features}}</p>
            </div>
            
            <div class="section">
                <h3>📅 Upcoming Events</h3>
                <p>{{upcoming_events}}</p>
            </div>
            
            <div style="text-align: center;">
                <a href="{{website_link}}" class="button">Visit Our Website</a>
                <a href="{{portal_link}}" class="button">Employee Portal</a>
            </div>
            
            <div class="social-links">
                <a href="{{facebook_link}}">Facebook</a> |
                <a href="{{linkedin_link}}">LinkedIn</a> |
                <a href="{{twitter_link}}">Twitter</a>
            </div>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
            <p><a href="{{unsubscribe_link}}" style="color: #adb5bd;">Unsubscribe</a></p>
        </div>
    </div>
</body>
</html>`,
    textContent: `{{company_name}} Newsletter - {{month}} {{year}}

Hello {{subscriber_name}},

Welcome to our monthly newsletter! Here's what's been happening at {{company_name}}.

Company Highlights:
{{company_highlights}}

Team Updates:
{{team_updates}}

New Features:
{{new_features}}

Upcoming Events:
{{upcoming_events}}

Visit Our Website: {{website_link}}
Employee Portal: {{portal_link}}

Social Media:
Facebook: {{facebook_link}}
LinkedIn: {{linkedin_link}}
Twitter: {{twitter_link}}

© 2025 {{company_name}}. All rights reserved.
Unsubscribe: {{unsubscribe_link}}`,
    variables: [
      {
        name: "subscriber_name",
        description: "Subscriber's name",
        defaultValue: "Team Member",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      { name: "month", description: "Current month", defaultValue: "August" },
      { name: "year", description: "Current year", defaultValue: "2025" },
      {
        name: "company_highlights",
        description: "Company achievements",
        defaultValue: "We reached 1000+ employees this month!",
      },
      {
        name: "team_updates",
        description: "Team news",
        defaultValue:
          "Welcome to our new team members in IT and HR departments.",
      },
      {
        name: "new_features",
        description: "Product updates",
        defaultValue:
          "New employee portal features and mobile app improvements.",
      },
      {
        name: "upcoming_events",
        description: "Events calendar",
        defaultValue: "Annual company retreat on September 25-26, 2025.",
      },
      {
        name: "website_link",
        description: "Company website",
        defaultValue: "https://yourcompany.com",
      },
      {
        name: "portal_link",
        description: "Employee portal",
        defaultValue: "https://portal.yourcompany.com",
      },
      {
        name: "facebook_link",
        description: "Facebook page",
        defaultValue: "https://facebook.com/yourcompany",
      },
      {
        name: "linkedin_link",
        description: "LinkedIn page",
        defaultValue: "https://linkedin.com/company/yourcompany",
      },
      {
        name: "twitter_link",
        description: "Twitter profile",
        defaultValue: "https://twitter.com/yourcompany",
      },
      {
        name: "unsubscribe_link",
        description: "Unsubscribe URL",
        defaultValue: "https://yourcompany.com/unsubscribe",
      },
    ],
    isDefault: false,
  },
  {
    name: "Account Activation",
    category: "welcome",
    subject: "🔐 Activate Your {{company_name}} Account",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Account Activation</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #007bff; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .activation-box { background-color: #cce7ff; border: 1px solid #007bff; padding: 20px; border-radius: 5px; margin: 20px 0; text-align: center; }
        .button { display: inline-block; padding: 15px 30px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
        .security-note { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔐 Account Activation Required</h1>
        </div>
        <div class="content">
            <h2>Hello {{user_name}},</h2>
            <p>Thank you for joining {{company_name}}! To complete your registration and secure your account, please activate it by clicking the button below.</p>
            
            <div class="activation-box">
                <h3>One-Click Activation</h3>
                <p>Click this button to activate your account:</p>
                <a href="{{activation_link}}" class="button">Activate My Account</a>
            </div>
            
            <div class="security-note">
                <h4>🔒 Security Information:</h4>
                <ul>
                    <li>This activation link expires in {{expiry_time}}</li>
                    <li>For security reasons, you can only activate once</li>
                    <li>If you didn't create this account, please ignore this email</li>
                </ul>
            </div>
            
            <p><strong>Having trouble?</strong> Copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #007bff;">{{activation_link}}</p>
            
            <p>Welcome aboard! We're excited to have you as part of our team.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
            <p>Need help? Contact us at {{support_email}}</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Account Activation Required

Hello {{user_name}},

Thank you for joining {{company_name}}! To complete your registration and secure your account, please activate it by clicking the link below.

Activation Link: {{activation_link}}

Security Information:
- This activation link expires in {{expiry_time}}
- For security reasons, you can only activate once
- If you didn't create this account, please ignore this email

Having trouble? Copy and paste this link into your browser:
{{activation_link}}

Welcome aboard! We're excited to have you as part of our team.

© 2025 {{company_name}}. All rights reserved.
Need help? Contact us at {{support_email}}`,
    variables: [
      {
        name: "user_name",
        description: "User's full name",
        defaultValue: "John Doe",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      {
        name: "activation_link",
        description: "Account activation URL",
        defaultValue: "https://yoursite.com/activate?token=abc123",
      },
      {
        name: "expiry_time",
        description: "Link expiry duration",
        defaultValue: "24 hours",
      },
      {
        name: "support_email",
        description: "Support email address",
        defaultValue: "support@yourcompany.com",
      },
    ],
    isDefault: false,
  },
  {
    name: "Invoice Notification",
    category: "transactional",
    subject: "💳 Invoice #{{invoice_number}} from {{company_name}}",
    htmlContent: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background-color: #17a2b8; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .invoice-details { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
        .amount-box { background-color: #e7f3ff; border: 2px solid #007bff; padding: 20px; border-radius: 5px; margin: 20px 0; text-align: center; }
        .button { display: inline-block; padding: 12px 24px; background-color: #28a745; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>💳 Invoice Generated</h1>
        </div>
        <div class="content">
            <h2>Hello {{client_name}},</h2>
            <p>We've generated a new invoice for your recent services with {{company_name}}.</p>
            
            <div class="invoice-details">
                <h3>Invoice Details:</h3>
                <p><strong>Invoice Number:</strong> #{{invoice_number}}</p>
                <p><strong>Issue Date:</strong> {{issue_date}}</p>
                <p><strong>Due Date:</strong> {{due_date}}</p>
                <p><strong>Service Period:</strong> {{service_period}}</p>
            </div>
            
            <div class="amount-box">
                <h2>Total Amount: {{currency}} {{total_amount}}</h2>
                <p>Due by {{due_date}}</p>
            </div>
            
            <div style="text-align: center;">
                <a href="{{invoice_link}}" class="button">View Invoice</a>
                <a href="{{payment_link}}" class="button" style="background-color: #007bff;">Pay Now</a>
            </div>
            
            <p><strong>Payment Methods:</strong> {{payment_methods}}</p>
            <p>Questions about this invoice? Reply to this email or contact our billing team.</p>
        </div>
        <div class="footer">
            <p>&copy; 2025 {{company_name}}. All rights reserved.</p>
            <p>{{company_address}}</p>
        </div>
    </div>
</body>
</html>`,
    textContent: `Invoice Generated

Hello {{client_name}},

We've generated a new invoice for your recent services with {{company_name}}.

Invoice Details:
- Invoice Number: #{{invoice_number}}
- Issue Date: {{issue_date}}
- Due Date: {{due_date}}
- Service Period: {{service_period}}

Total Amount: {{currency}} {{total_amount}}
Due by {{due_date}}

View Invoice: {{invoice_link}}
Pay Now: {{payment_link}}

Payment Methods: {{payment_methods}}

Questions about this invoice? Reply to this email or contact our billing team.

© 2025 {{company_name}}. All rights reserved.
{{company_address}}`,
    variables: [
      {
        name: "client_name",
        description: "Client's full name",
        defaultValue: "John Client",
      },
      {
        name: "company_name",
        description: "Company name",
        defaultValue: "Your Company",
      },
      {
        name: "invoice_number",
        description: "Invoice number",
        defaultValue: "INV-2025-001",
      },
      {
        name: "issue_date",
        description: "Invoice issue date",
        defaultValue: "August 29, 2025",
      },
      {
        name: "due_date",
        description: "Payment due date",
        defaultValue: "September 28, 2025",
      },
      {
        name: "service_period",
        description: "Service period",
        defaultValue: "August 2025",
      },
      { name: "currency", description: "Currency symbol", defaultValue: "$" },
      {
        name: "total_amount",
        description: "Total invoice amount",
        defaultValue: "1,250.00",
      },
      {
        name: "invoice_link",
        description: "Invoice view URL",
        defaultValue: "https://yoursite.com/invoices/123",
      },
      {
        name: "payment_link",
        description: "Payment URL",
        defaultValue: "https://yoursite.com/pay/123",
      },
      {
        name: "payment_methods",
        description: "Available payment methods",
        defaultValue: "Credit Card, Bank Transfer, PayPal",
      },
      {
        name: "company_address",
        description: "Company address",
        defaultValue: "123 Business St, City, State 12345",
      },
    ],
    isDefault: false,
  },
];

export async function seedEmailTemplates(companyId, userId) {
  try {
    await dbConnect();

    console.log(`🌱 Seeding email templates for company: ${companyId}`);

    const createdTemplates = [];

    for (const templateData of basicTemplates) {
      // Check if template already exists
      const existingTemplate = await EmailTemplate.findOne({
        company: companyId,
        name: templateData.name,
        category: templateData.category,
      });

      if (!existingTemplate) {
        const template = new EmailTemplate({
          ...templateData,
          company: companyId,
          createdBy: userId,
          updatedBy: userId,
          version: 1,
        });

        await template.save();
        createdTemplates.push(template);
        console.log(`✅ Created template: ${template.name}`);
      } else {
        console.log(`⏭️ Template already exists: ${templateData.name}`);
      }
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

export { seedEmailTemplates };
