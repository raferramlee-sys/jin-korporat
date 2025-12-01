import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationEmailRequest {
  to: string;
  type: string;
  data: any;
}

const getEmailTemplate = (type: string, data: any) => {
  const appUrl = Deno.env.get("SUPABASE_URL")?.replace(".supabase.co", "") || "https://your-app.com";
  
  const templates: Record<string, { subject: string; html: string }> = {
    third_party_followup: {
      subject: `📞 Follow-up Reminder: ${data.thirdPartyName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #3b82f6; margin-bottom: 10px;">📞 Follow-up Reminder</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <p style="color: #333; margin-bottom: 15px;">Hi <strong>${data.userName}</strong>,</p>
            
            <p style="color: #666; margin-bottom: 15px;">It's time to follow up on a task that's waiting on a third party.</p>
            
            <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.taskTitle}</h2>
              <p style="color: #666; margin-bottom: 10px;"><strong>Waiting on:</strong> ${data.thirdPartyName}</p>
              <p style="color: #666; margin-bottom: 10px;"><strong>Priority:</strong> ${data.priority?.toUpperCase() || 'MEDIUM'}</p>
              ${data.department ? `<p style="color: #666; margin-bottom: 10px;"><strong>Department:</strong> ${data.department}</p>` : ''}
              ${data.dueDate ? `<p style="color: #666;"><strong>Due Date:</strong> ${new Date(data.dueDate).toLocaleDateString()}</p>` : ''}
            </div>

            <p style="color: #3b82f6; font-weight: bold; margin-bottom: 15px;">📞 Action Required: Please contact ${data.thirdPartyName} to check on the status and provide any necessary updates in the system.</p>

            <p style="color: #666; margin-bottom: 20px;">Keep the project moving forward by staying in touch with your third parties!</p>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">View Task</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated reminder from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    task_assigned: {
      subject: `📋 New Task Assigned: ${data.task_title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #667eea; margin-bottom: 10px;">📋 New Task Assigned</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.task_title}</h2>
              <p style="color: #666; margin-bottom: 10px;">${data.task_description || "No description provided"}</p>
              
              <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 15px;">
                ${data.priority ? `<span style="background: #667eea; color: white; padding: 5px 12px; border-radius: 15px; font-size: 12px;">Priority: ${data.priority}</span>` : ''}
                ${data.department ? `<span style="background: #764ba2; color: white; padding: 5px 12px; border-radius: 15px; font-size: 12px;">Department: ${data.department}</span>` : ''}
                ${data.due_date ? `<span style="background: #f59e0b; color: white; padding: 5px 12px; border-radius: 15px; font-size: 12px;">Due: ${new Date(data.due_date).toLocaleDateString()}</span>` : ''}
              </div>
            </div>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">View in Jin Korporat</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated notification from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    due_date_warning: {
      subject: `⏰ Task Due Soon: ${data.task_title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #f59e0b; margin-bottom: 10px;">⏰ Task Due Within 24 Hours</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <div style="background: #fff7ed; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.task_title}</h2>
              <p style="color: #666; margin-bottom: 10px;">${data.task_description || "No description provided"}</p>
              
              <div style="margin-top: 15px;">
                <strong style="color: #f59e0b;">Due Date:</strong> ${new Date(data.due_date).toLocaleString()}
              </div>
            </div>
            
            <p style="color: #ef4444; font-weight: bold; margin-bottom: 15px;">⚡ Action Required: This task is due within 24 hours!</p>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">View Task Now</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated reminder from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    task_overdue: {
      subject: `⚠️ Overdue Task: ${data.task_title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #ef4444; margin-bottom: 10px;">⚠️ Task Overdue</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.task_title}</h2>
              <p style="color: #666; margin-bottom: 10px;">${data.task_description || "No description provided"}</p>
              
              <div style="margin-top: 15px;">
                <strong style="color: #ef4444;">Was Due:</strong> ${new Date(data.due_date).toLocaleString()}<br/>
                <strong style="color: #ef4444;">Overdue By:</strong> ${data.overdue_hours || "Unknown"} hours
              </div>
            </div>
            
            <p style="color: #ef4444; font-weight: bold; margin-bottom: 15px;">🚨 Urgent: This task is now overdue and may impact your performance score!</p>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">Update Task Now</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated alert from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    approval_pending: {
      subject: `⏳ Approval Needed: ${data.task_title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #3b82f6; margin-bottom: 10px;">⏳ New Approval Request</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.task_title}</h2>
              <p style="color: #666; margin-bottom: 10px;">Requested by: <strong>${data.requester_name}</strong></p>
              <p style="color: #666;">Approval Type: <strong>${data.approval_type}</strong></p>
              ${data.reason ? `<p style="color: #666; margin-top: 10px;"><em>"${data.reason}"</em></p>` : ''}
            </div>
            
            <p style="color: #3b82f6; font-weight: bold; margin-bottom: 15px;">👤 Admin action required</p>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">Review Approval</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated notification from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    approval_approved: {
      subject: `✅ Task Approved: ${data.task_title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #10b981; margin-bottom: 10px;">✅ Task Approved</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <div style="background: #d1fae5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.task_title}</h2>
              <p style="color: #666;">Your task has been approved and is now active.</p>
              ${data.review_notes ? `<p style="color: #666; margin-top: 10px; font-style: italic;">Admin notes: "${data.review_notes}"</p>` : ''}
            </div>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">View Task</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated notification from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    approval_rejected: {
      subject: `❌ Task Rejected: ${data.task_title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #ef4444; margin-bottom: 10px;">❌ Task Rejected</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <div style="background: #fee2e2; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">${data.task_title}</h2>
              <p style="color: #666;">Your task approval request was not approved.</p>
              ${data.review_notes ? `<p style="color: #666; margin-top: 10px; font-weight: bold;">Reason: "${data.review_notes}"</p>` : ''}
            </div>
            
            <p style="color: #666; margin-bottom: 15px;">Please review the feedback and make necessary changes before resubmitting.</p>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">View Details</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated notification from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    welcome_user: {
      subject: `🎉 Welcome to Jin Korporat Task Management`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #667eea; margin-bottom: 10px;">🎉 Welcome to Jin Korporat!</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Task Management System</p>
            
            <p style="color: #333; margin-bottom: 15px;">Hello <strong>${data.full_name}</strong>,</p>
            
            <p style="color: #666; margin-bottom: 15px;">Your account has been created successfully. You can now log in to the Jin Korporat Task Management System.</p>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <p style="color: #333; margin-bottom: 10px;"><strong>Your Account Details:</strong></p>
              <p style="color: #666; margin: 5px 0;">Email: <strong>${data.email}</strong></p>
              ${data.department ? `<p style="color: #666; margin: 5px 0;">Department: <strong>${data.department}</strong></p>` : ''}
              ${data.position ? `<p style="color: #666; margin: 5px 0;">Position: <strong>${data.position}</strong></p>` : ''}
              ${data.temporary_password ? `<p style="color: #ef4444; margin: 15px 0 5px 0;"><strong>Temporary Password:</strong> <code style="background: #fee2e2; padding: 5px 10px; border-radius: 4px;">${data.temporary_password}</code></p>` : ''}
            </div>
            
            ${data.temporary_password ? `<p style="color: #f59e0b; font-weight: bold; margin-bottom: 15px;">⚠️ Important: You will be required to change your password on first login.</p>` : ''}
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">Log In Now</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              This is an automated welcome message from Jin Korporat Task Management System.
            </p>
          </div>
        </div>
      `,
    },
    
    password_reset: {
      subject: `🔐 Your Password Has Been Reset`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);">
          <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);">
            <h1 style="color: #f59e0b; margin-bottom: 10px;">🔐 Password Reset</h1>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Jin Korporat Task Management</p>
            
            <p style="color: #333; margin-bottom: 15px;">Hello <strong>${data.full_name}</strong>,</p>
            
            <p style="color: #666; margin-bottom: 15px;">Your password has been reset by an administrator.</p>
            
            <div style="background: #fff7ed; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #f59e0b;">
              <p style="color: #333; margin-bottom: 10px;"><strong>New Temporary Password:</strong></p>
              <code style="background: #fee2e2; padding: 10px 15px; border-radius: 4px; display: inline-block; font-size: 16px; font-weight: bold;">${data.temporary_password}</code>
            </div>
            
            <p style="color: #ef4444; font-weight: bold; margin-bottom: 15px;">⚠️ Important: You will be required to change this password on your next login for security.</p>
            
            <a href="${appUrl}" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">Log In Now</a>
            
            <p style="color: #999; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
              If you did not request this password reset, please contact your administrator immediately.
            </p>
          </div>
        </div>
      `,
    },
  };

  return templates[type] || templates.task_assigned;
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to, type, data }: NotificationEmailRequest = await req.json();

    console.log(`Sending ${type} email to ${to}`);

    const template = getEmailTemplate(type, data);

    const { error } = await resend.emails.send({
      from: "Jin Korporat <onboarding@resend.dev>",
      to: [to],
      subject: template.subject,
      html: template.html,
    });

    if (error) {
      console.error("Error sending email:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Email sent successfully to ${to}`);

    return new Response(
      JSON.stringify({ success: true, message: "Email sent successfully" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-notification-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
