# Task Notification System Documentation

## Overview

The task management system includes a comprehensive notification system that sends both in-app notifications and email alerts to relevant users when tasks are created, updated, or commented on.

## Notification Routes

### 1. Task Creation Notifications

**Location:** `src/app/api/tasks/route.js` (POST handler)

When a new task is created, notifications are automatically sent to:

- All assigned users (assignees)
- Additional users specified in the `notifyOnlyUsers` field

**Implementation:**

```javascript
// In-app notifications
await notificationService.saveByMethod({
  sender: actorId, // User creating the task
  receivers: notificationReceivers, // Assignees + notifyOnlyUsers
  title: "Task Assigned",
  message: `New task: ${created.taskName}`,
  category: "tasks", // Category for preference filtering
  type: "info",
  link: `/task?id=${created._id}`,
  task: created._id,
  deliver: false, // External delivery handled separately
  companyId: currentUser.company,
});

// Email notifications
// Fetches company's default email service
// Sends individual emails to each assignee
// Uses task assignment email template with company branding
```

**Email Template Features:**

- Company logo and branding
- Task name, description, priority, status
- Due date (if set)
- "Open Task" button linking to the task
- Color-coded priority badges

### 2. Task Comment Notifications

**Location:** `src/app/api/tasks/[id]/comments/route.js` (POST handler)

**Route:** `POST /api/tasks/{taskId}/comments`

When a comment is added to a task, notifications are sent to:

- All task assignees (except the commenter)
- The task creator (assignedBy) if different from the commenter

**Request Body:**

```json
{
  "text": "Comment text content",
  "user": "userId",
  "attachments": [
    {
      "name": "filename.pdf",
      "url": "https://..."
    }
  ]
}
```

**Response:**

```json
{
  "success": true,
  "task": {
    // Updated task object with new comment
  },
  "message": "Comment added successfully"
}
```

**Implementation:**

```javascript
// In-app notifications
await notificationService.saveByMethod({
  sender: user, // User adding the comment
  receivers: recipients, // Assignees + task creator (excluding commenter)
  title: "New Comment on Task",
  message: `${commenterName} commented on task: ${taskName}`,
  category: "comments", // Category for preference filtering
  type: "info",
  link: `/task?id=${taskId}`,
  task: taskId,
  deliver: false, // Email handled separately
  companyId: commenter.company,
});

// Email notifications
// Sends individual emails to each recipient
// Uses comment email template with:
// - Commenter name and comment text
// - Comment timestamp
// - Task details (name, priority, status)
// - Link to view the task
```

**Comment Email Template Features:**

- Company logo and branding
- Commenter name and timestamp
- Comment text in a styled box
- Task summary (name, priority, status)
- "View Task" button
- Personalized greeting for each recipient

### 3. Frontend Integration

**TaskDetailDrawer Component:**

```javascript
const handleAddComment = async () => {
  const commentData = {
    text: commentText.trim(),
    user: user?.id || user?._id,
    attachments: commentFiles.map((f) => ({
      name: f.name,
      url: f.url,
    })),
  };

  // Call the dedicated comment route
  const res = await fetch(`/api/tasks/${taskId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(commentData),
  });

  const data = await res.json();
  // Handle response...
};
```

## Notification Service

**Location:** `src/services/notificationService.js`

The notification service provides centralized notification handling with:

### Features

1. **Multi-Channel Delivery**

   - In-app notifications
   - Email notifications
   - SMS notifications (prepared, not yet implemented)
   - WhatsApp notifications (prepared, not yet implemented)

2. **Category-Based Preferences**

   - `tasks` - Task assignments and updates
   - `comments` - Comments on tasks/reports
   - `reports` - Report-related notifications
   - `leave` - Leave requests and approvals
   - `attendance` - Attendance-related notifications
   - `general` - General system notifications

3. **System Preferences Integration**

   - Global notification preferences stored in `NotificationPreference` model
   - Quiet hours support (suppress notifications during specified times)
   - Email/SMS enable/disable controls
   - Frequency settings (immediate, daily, weekly digests)
   - Per-category notification method preferences

4. **User-Specific Overrides**
   - Individual users can have custom notification methods
   - Overrides system defaults when specified

### Usage Example

```javascript
import { notificationService } from "@/services/notificationService";

await notificationService.saveByMethod({
  sender: senderId, // Required: User ID sending notification
  receivers: [userId1, userId2], // Required: Array of recipient user IDs
  title: "Notification Title", // Required: Display title
  message: "Notification message", // Required: Display message
  category: "tasks", // Optional: Category for preferences
  type: "info", // Optional: UI type (info, success, warning, error)
  link: "/path/to/resource", // Optional: Link to related resource
  task: taskId, // Optional: Related task ID
  deliver: true, // Optional: Send external notifications (email/SMS)
  companyId: companyId, // Required for email delivery
  emailServiceId: serviceId, // Optional: Specific email service to use
});
```

### Return Value

```javascript
{
  created: [...],              // Array of created notification documents
  deliveries: {                // External delivery results
    email: {
      attempted: true,
      success: true,
      count: 2,
      skipped: false
    },
    sms: {
      attempted: false,
      success: false,
      count: 0,
      skipped: true
    }
  },
  preferences: {               // Applied preferences
    category: "tasks",
    methods: ["in_app", "email"],
    systemPrefs: {
      quietHours: {...},
      frequency: "immediate",
      emailEnabled: true,
      smsEnabled: false
    }
  }
}
```

## Email Service Integration

**Location:** `src/services/emailService.js`

The email service manager handles email delivery through configured email services.

### Email Service Selection

1. Notifications use the company's default active email service
2. Email service is fetched based on:
   ```javascript
   const emailService = await EmailService.findOne({
     company: companyId,
     "status.isActive": true,
     "status.isDefault": true,
   });
   ```

### Email Templates

Email templates use Handlebars-style placeholders for dynamic content:

**Available Placeholders:**

- `{{logoUrl}}` - Company logo URL
- `{{companyName}}` - Company name
- `{{recipientName}}` - Recipient's name
- `{{taskName}}` - Task name
- `{{description}}` - Task description
- `{{priority}}` - Task priority
- `{{priorityColor}}` - Color code for priority badge
- `{{status}}` - Task status
- `{{dueDate}}` - Formatted due date
- `{{taskLink}}` - Link to task
- `{{assignedByName}}` - Name of user who assigned the task
- `{{commenterName}}` - Name of user who commented
- `{{commentText}}` - Comment content
- `{{commentDate}}` - Comment timestamp

## Notification Models

### Notification Model

**Location:** `src/models/Notification.js`

Stores in-app notification records.

### NotificationPreference Model

**Location:** `src/models/NotificationPreference.js`

Stores system-wide notification preferences including:

- Default notification methods
- Category-specific settings
- Quiet hours configuration
- Email/SMS enable/disable settings
- Notification frequency preferences

## Best Practices

1. **Always Use Categories**: Specify a category to allow users to control their notification preferences

   ```javascript
   category: "tasks"; // or "comments", "reports", etc.
   ```

2. **Provide Meaningful Links**: Always include a link to the related resource

   ```javascript
   link: `/task?id=${taskId}`;
   ```

3. **Handle Errors Gracefully**: Don't fail the main operation if notifications fail

   ```javascript
   try {
     await notificationService.saveByMethod({...});
   } catch (notifyErr) {
     console.error("Notification failed:", notifyErr);
     // Continue with main operation
   }
   ```

4. **Use Dedicated Routes**: For actions that require notifications (like comments), use dedicated API routes that handle both the action and notifications

5. **Optimize Email Delivery**: Send individual emails to recipients for personalized content rather than bulk emails

6. **Respect User Preferences**: The notification service automatically respects user and system preferences - you just need to specify the category

## Future Enhancements

1. **SMS Integration**: Complete SMS delivery implementation
2. **WhatsApp Integration**: Add WhatsApp notification support
3. **Digest Mode**: Implement daily/weekly digest functionality
4. **Notification Batching**: Batch similar notifications within a time window
5. **Custom Templates**: Allow companies to customize email templates
6. **Notification Analytics**: Track notification delivery rates and user engagement

## Troubleshooting

### No Emails Being Sent

1. Check if company has an active default email service
2. Verify email service credentials are correct
3. Check system notification preferences (email might be disabled)
4. Verify recipients have valid email addresses
5. Check quiet hours settings (emails might be suppressed)

### No In-App Notifications

1. Verify sender and receiver IDs are valid
2. Check if notification category is enabled in system preferences
3. Ensure notification service is being called correctly
4. Check database for created notification documents

### Notifications Sent to Wrong Users

1. Verify receivers array includes correct user IDs
2. Check task assignees and creator fields
3. Ensure commenter is being excluded from comment notifications
4. Review notification preference overrides
