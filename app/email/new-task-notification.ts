// app/lib/email-templates/new-task-notification.ts

interface NewTaskEmailProps {
  taskName: string;
  description: string;
  deadline: string | null;
  assignedBy: string;
  priority?: 'High' | 'Medium' | 'Low' | string; // Optional, case-insensitive matching for colors
  taskUrl?: string;
}

export function generateNewTaskEmail({
  taskName,
  description,
  deadline,
  assignedBy,
  priority = "Not set",
  taskUrl = "https://your-app.com/leadSystem/mytask",
}: NewTaskEmailProps): string {
  const deadlineText = deadline
    ? new Date(deadline).toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "No deadline specified";

  // Normalize priority for display (title case) and color logic (case-insensitive)
  const normalizedPriority = priority.trim();
  const priorityDisplay = normalizedPriority.charAt(0).toUpperCase() + normalizedPriority.slice(1).toLowerCase();

  // Priority badge styling (case-insensitive match)
  let priorityColor = "#64748b"; // default gray
  let priorityBg = "#f1f5f9";
  const prioLower = normalizedPriority.toLowerCase();

  if (prioLower === "high") {
    priorityColor = "#ef4444";
    priorityBg = "#fee2e2";
  } else if (prioLower === "medium") {
    priorityColor = "#f59e0b";
    priorityBg = "#fef3c7";
  } else if (prioLower === "low") {
    priorityColor = "#10b981";
    priorityBg = "#d1fae5";
  }

  const currentYear = new Date().getFullYear();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="format-detection" content="telephone=no" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>New Task Assigned – Yastudy</title>
  <style type="text/css">
    /* Reset */
    body { margin:0; padding:0; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
    table, td, tr { border-collapse: collapse; vertical-align: top; }
    img { border:0; height:auto; line-height:100%; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; max-width:100%; }
    a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; font-size:inherit !important; font-family:inherit !important; font-weight:inherit !important; line-height:inherit !important; }

    /* Base */
    body, table.body {
      background-color: #f1f5f9;
      width: 100% !important;
      height: 100% !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      line-height: 1.55;
    }

    .container {
      max-width: 600px;
      margin: 0 auto;
    }

    /* Header (no logo now) */
    .header {
      background: linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%);
      color: #ffffff;
      padding: 48px 30px 40px;
      text-align: center;
      border-radius: 16px 16px 0 0;
    }

    .header h1 {
      margin: 0;
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }

    /* Content */
    .content {
      background-color: #ffffff;
      padding: 40px 32px 32px;
      border-radius: 0 0 16px 16px;
    }

    .greeting {
      font-size: 20px;
      font-weight: 600;
      color: #1e293b;
      margin: 0 0 12px;
    }

    .intro {
      font-size: 16px;
      color: #334155;
      margin: 0 0 28px;
    }

    .task-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 28px;
      margin: 32px 0;
    }

    .task-label {
      display: block;
      font-size: 14px;
      font-weight: 600;
      color: #64748b;
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .task-value {
      margin: 0 0 20px 0;
      font-size: 16px;
      color: #0f172a;
    }

    .priority-badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 14px;
      background-color: ${priorityBg};
      color: ${priorityColor};
    }

    .highlight {
      color: #1d4ed8;
      font-weight: 700;
    }

    /* Button */
    .button-td {
      text-align: center;
      padding: 32px 0 16px;
    }

    .button-a {
      display: inline-block;
      background: #1d4ed8;
      color: #ffffff !important;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.1;
      padding: 16px 40px;
      border-radius: 10px;
      text-decoration: none;
    }

    .button-a:hover {
      background: #1e40af !important;
    }

    /* Footer */
    .footer {
      padding: 32px 30px 40px;
      text-align: center;
      font-size: 13px;
      color: #64748b;
      background: #ffffff;
      border-radius: 0 0 16px 16px;
    }

    .footer a {
      color: #1d4ed8;
      text-decoration: underline;
    }

    /* Mobile responsiveness */
    @media screen and (max-width: 600px) {
      .header, .content, .footer { padding-left: 20px !important; padding-right: 20px !important; }
      .task-card { padding: 20px !important; margin: 24px 0 !important; }
      .header h1 { font-size: 28px !important; }
      .button-a { width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    }

    /* Dark mode support */
    @media (prefers-color-scheme: dark) {
      body, .container { background: #0f172a !important; }
      .content, .footer { background: #1e293b !important; color: #e2e8f0 !important; }
      .task-card { background: #334155 !important; border-color: #475569 !important; }
      .task-label { color: #94a3b8 !important; }
      .task-value { color: #f1f5f9 !important; }
      .highlight { color: #60a5fa !important; }
      .greeting, .header h1 { color: #f1f5f9 !important; }
      .intro { color: #cbd5e1 !important; }
      .footer { color: #94a3b8 !important; }
      .priority-badge { background: #334155 !important; color: #f1f5f9 !important; }
    }
  </style>
</head>
<body>
  <center class="container">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td class="header">
          <h1>New Task Assigned</h1>
        </td>
      </tr>
      <tr>
        <td class="content">
          <div class="greeting">Hello,</div>

          <p class="intro">
            You've got a new task waiting in the Yastudy Task Management System.
          </p>

          <div class="task-card">
            <span class="task-label">Task Name</span>
            <p class="task-value">${taskName}</p>

            <span class="task-label">Description</span>
            <p class="task-value">${description || "No description provided"}</p>

            <span class="task-label">Priority</span>
            <p class="task-value">
              <span class="priority-badge">${priorityDisplay}</span>
            </p>

            <span class="task-label">Deadline</span>
            <p class="task-value highlight">${deadlineText}</p>

            <span class="task-label">Assigned By</span>
            <p class="task-value">${assignedBy}</p>
          </div>

          <div class="button-td">
            <a href="${taskUrl}" class="button-a" target="_blank">
              View & Manage Task →
            </a>
          </div>

          <p style="font-size:15px; color:#334155; margin:32px 0 0;">
            Please review the task details promptly and keep your progress updated.
          </p>

          <p style="margin:28px 0 0; font-size:15px;">
            Best regards,<br>
            <strong>The Yastudy Team</strong>
          </p>
        </td>
      </tr>
      <tr>
        <td class="footer">
          <p>This is an automated notification — please do not reply directly.</p>
          <p>© ${currentYear} Yastudy. All rights reserved.</p>
        </td>
      </tr>
    </table>
  </center>
</body>
</html>
  `;
}