export function emailUpdatedTemplate(
  name: string,
  oldEmail: string,
  newEmail: string
) {
  return `
  <div style="padding:20px;background:#f6f8fc;font-family:Arial">
    <div style="max-width:600px;margin:auto;background:#fff;padding:20px;border-radius:10px;">
      <h2 style="color:#1E3A8A;">Hello ${name},</h2>

      <p>Your email address linked to your CRM account has been successfully updated.</p>

      <p><strong>Old Email:</strong> ${oldEmail}</p>
      <p><strong>New Email:</strong> ${newEmail}</p>

      <p>If this wasn't you, please contact support immediately.</p>

      <br/>
      <p>Regards,<br>CRM Team</p>
    </div>
  </div>
  `;
}
