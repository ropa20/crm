// app/lib/email-templates/overdue-task-notification.ts

interface OverdueTaskEmailProps {
  taskName: string;
  description: string;
  deadline: string | null;           // ISO string or null
  assignedBy: string;
  priority: string;                  // e.g. "High", "Medium", "Low"
  taskUrl?: string;
  overdueSince?: string;             // e.g. "February 20, 2026" or time ago
  taskId?: string;                   // optional – for reference
  estimatedHours?: number | null;    // optional
  actualHours?: number | null;       // optional – if partially tracked
  status?: string;                   // usually "OVERDUE" but flexible
}

export function generateOverdueTaskEmail({
  taskName,
  description,
  deadline,
  assignedBy,
  priority = "Medium",
  taskUrl = "https://admin.yastudy.com/leadSystem/mytask",
  overdueSince = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }),
  taskId = "—",
  estimatedHours = null,
  actualHours = null,
  status = "OVERDUE",
}: OverdueTaskEmailProps): string {
  // Format deadline nicely
  const deadlineText = deadline
    ? new Date(deadline).toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "No deadline was set";

  // Priority badge styling
  let priorityColor = "#64748b";
  let priorityBg = "#f1f5f9";
  const prioLower = priority.toLowerCase();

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
  <title>OVERDUE TASK REMINDER – Yastudy</title>
  <style type="text/css">
    body { margin:0; padding:0; -webkit-font-smoothing: antialiased; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    table, td, tr { border-collapse: collapse; }
    img { border:0; height:auto; line-height:100%; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; max-width:100%; }
    .container { max-width: 600px; margin: 0 auto; background: #f1f5f9; }
    .header { background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: #ffffff; padding: 48px 30px 40px; text-align: center; border-radius: 16px 16px 0 0; }
    .header h1 { margin:0; font-size: 32px; font-weight: 700; letter-spacing: -0.5px; }
    .content { background: #ffffff; padding: 40px 32px 32px; border-radius: 0 0 16px 16px; }
    .greeting { font-size: 20px; font-weight: 600; color: #1e293b; margin: 0 0 12px; }
    .intro { font-size: 16px; color: #dc2626; font-weight: 600; margin: 0 0 28px; }
    .task-card { background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 28px; margin: 28px 0; }
    .task-label { display: block; font-size: 14px; font-weight: 600; color: #64748b; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.4px; }
    .task-value { margin: 0 0 20px 0; font-size: 16px; color: #0f172a; }
    .priority-badge { display: inline-block; padding: 6px 16px; border-radius: 999px; font-weight: 600; font-size: 14px; background: ${priorityBg}; color: ${priorityColor}; }
    .highlight { color: #dc2626; font-weight: 700; }
    .button-td { text-align: center; padding: 32px 0 16px; }
    .button-a { display: inline-block; background: #dc2626; color: #ffffff !important; font-size: 16px; font-weight: 600; padding: 16px 40px; border-radius: 10px; text-decoration: none; }
    .button-a:hover { background: #b91c1c !important; }
    .footer { padding: 32px 30px 40px; text-align: center; font-size: 13px; color: #64748b; background: #ffffff; border-radius: 0 0 16px 16px; }
    @media screen and (max-width: 600px) {
      .header, .content, .footer { padding-left: 20px !important; padding-right: 20px !important; }
      .task-card { padding: 20px !important; }
      .header h1 { font-size: 28px !important; }
      .button-a { width: 100% !important; box-sizing: border-box !important; }
    }
  </style>
</head>
<body>
  <center class="container">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td class="header">
          <h1>TASK OVERDUE</h1>
        </td>
      </tr>
      <tr>
        <td class="content">
          <div class="greeting">Hello,</div>

          <p class="intro">
            This task is now **OVERDUE** and requires immediate attention.
          </p>

          <div class="task-card">
            <span class="task-label">Task ID</span>
            <p class="task-value">#${taskId}</p>

            <span class="task-label">Task Name</span>
            <p class="task-value">${taskName}</p>

            <span class="task-label">Description</span>
            <p class="task-value">${description || "No description provided"}</p>

            <span class="task-label">Priority</span>
            <p class="task-value">
              <span class="priority-badge">${priority}</span>
            </p>

            <span class="task-label">Deadline</span>
            <p class="task-value highlight">${deadlineText}</p>

            <span class="task-label">Overdue Since</span>
            <p class="task-value highlight">${overdueSince}</p>

            <span class="task-label">Assigned By</span>
            <p class="task-value">${assignedBy}</p>

            ${estimatedHours !== null ? `
            <span class="task-label">Estimated Hours</span>
            <p class="task-value">${estimatedHours} hrs</p>
            ` : ''}

            ${actualHours !== null && actualHours > 0 ? `
            <span class="task-label">Time Spent So Far</span>
            <p class="task-value">${actualHours} hrs</p>
            ` : ''}

            <span class="task-label">Current Status</span>
            <p class="task-value highlight">${status}</p>
          </div>

          <div class="button-td">
            <a href="${taskUrl}" class="button-a" target="_blank">
              View & Update Task →
            </a>
          </div>

          <p style="font-size:15px; color:#334155; margin:32px 0 0; text-align:center;">
            Please review this task immediately, update progress, and mark it complete if finished.
          </p>

          <p style="margin:28px 0 0; font-size:15px; text-align:center;">
            Best regards,<br>
            <strong>The Yastudy Team</strong>
          </p>
        </td>
      </tr>
      <tr>
        <td class="footer">
          <p>This is an automated reminder. Please do not reply directly to this email.</p>
          <p>© ${currentYear} Yastudy. All rights reserved.</p>
        </td>
      </tr>
    </table>
  </center>
</body>
</html>
  `;
}