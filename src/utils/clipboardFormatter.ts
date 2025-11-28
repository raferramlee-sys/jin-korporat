import { format } from "date-fns";

export const formatTaskForClipboard = (task: any, type: "project" | "routine") => {
  let text = "";

  if (type === "routine") {
    text += `⏳ LISTED ROUTINE TASK - ${task.cycle_type?.charAt(0).toUpperCase() + task.cycle_type?.slice(1)}\n\n`;
    
    // Priority emoji
    const priorityEmoji = task.priority === "high" ? "‼️" : task.priority === "medium" ? "⚠️" : "ℹ️";
    text += `${priorityEmoji} ${task.title}\n`;
    
    // Assignees
    if (task.assignees && task.assignees.length > 0) {
      text += `⏭️ Assigned: ${task.assignees.join(", ")}\n`;
    }
    
    // Description
    if (task.description) {
      text += `⚡️ Description: ${task.description}\n`;
    }
    
    // Status
    const statusEmoji = task.status === "done" ? "✅" : task.status === "in_progress" ? "🔄" : "📋";
    text += `${statusEmoji} Status: ${task.status.replace("_", " ").toUpperCase()}\n`;
    
    // Due date
    if (task.due_date) {
      text += `📅 Due: ${format(new Date(task.due_date), "MMM dd, yyyy hh:mm a")}\n`;
    }
    
    // Next reset
    if (task.next_reset_date) {
      text += `🔁 Next Reset: ${format(new Date(task.next_reset_date), "MMM dd, yyyy hh:mm a")}\n`;
    }
    
    // Streak
    if (task.streak !== undefined) {
      text += `🔥 Streak: ${task.streak} days\n`;
    }
    
    // Total completions
    if (task.total_completions !== undefined) {
      text += `✨ Total Completions: ${task.total_completions}\n`;
    }
    
    // Latest Remark
    if (task.latest_remark) {
      text += `💬 Latest Update: "${task.latest_remark.remark}"\n`;
      text += `   📝 By: ${task.latest_remark.user_name || "Unknown"} • ${format(new Date(task.latest_remark.created_at), "MMM dd, hh:mm a")} • Progress: ${task.latest_remark.progress_value}%\n`;
    }
    
    // Tags
    if (task.tags && task.tags.length > 0) {
      text += `🏷️ Tags: ${task.tags.join(", ")}\n`;
    }
  } else {
    // Project task format
    text += `📋 PROJECT TASK\n\n`;
    
    // Priority emoji
    const priorityEmoji = task.priority === "high" ? "‼️" : task.priority === "medium" ? "⚠️" : "ℹ️";
    text += `${priorityEmoji} ${task.title}\n`;
    
    // Assignees
    if (task.assignees && task.assignees.length > 0) {
      text += `⏭️ Assigned: ${task.assignees.join(", ")}\n`;
    }
    
    // Description
    if (task.description) {
      text += `⚡️ Description: ${task.description}\n`;
    }
    
    // Status
    const statusEmoji = task.status === "done" ? "✅" : task.status === "in_progress" ? "🔄" : "📋";
    text += `${statusEmoji} Status: ${task.status.replace("_", " ").toUpperCase()}\n`;
    
    // Due date
    if (task.due_date) {
      text += `📅 Due: ${format(new Date(task.due_date), "MMM dd, yyyy hh:mm a")}\n`;
    }
    
    // Progress
    if (task.progress !== undefined) {
      text += `📊 Progress: ${task.progress}%\n`;
    }
    
    // Latest Remark
    if (task.latest_remark) {
      text += `💬 Latest Update: "${task.latest_remark.remark}"\n`;
      text += `   📝 By: ${task.latest_remark.user_name || "Unknown"} • ${format(new Date(task.latest_remark.created_at), "MMM dd, hh:mm a")} • Progress: ${task.latest_remark.progress_value}%\n`;
    }
    
    // Attachments
    if (task.attachments_count) {
      text += `📎 Attachments: ${task.attachments_count}\n`;
    }
    
    // Comments
    if (task.comments_count) {
      text += `💬 Comments: ${task.comments_count}\n`;
    }
    
    // Tags
    if (task.tags && task.tags.length > 0) {
      text += `🏷️ Tags: ${task.tags.join(", ")}\n`;
    }
  }

  return text;
};

export const formatAllTasksForClipboard = (tasks: any[], type: "project" | "routine", pageTitle: string) => {
  let text = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `📊 ${pageTitle.toUpperCase()}\n`;
  text += `📆 Generated: ${format(new Date(), "MMM dd, yyyy hh:mm a")}\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  if (tasks.length === 0) {
    text += "No tasks to display.\n";
  } else {
    // Group by status
    const todoTasks = tasks.filter(t => t.status === "todo");
    const inProgressTasks = tasks.filter(t => t.status === "in_progress");
    const doneTasks = tasks.filter(t => t.status === "done");

    if (todoTasks.length > 0) {
      text += `📋 TO DO (${todoTasks.length})\n`;
      text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
      todoTasks.forEach((task, index) => {
        text += `${index + 1}. ${formatTaskForClipboard(task, type)}\n`;
      });
    }

    if (inProgressTasks.length > 0) {
      text += `\n🔄 IN PROGRESS (${inProgressTasks.length})\n`;
      text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
      inProgressTasks.forEach((task, index) => {
        text += `${index + 1}. ${formatTaskForClipboard(task, type)}\n`;
      });
    }

    if (doneTasks.length > 0) {
      text += `\n✅ DONE (${doneTasks.length})\n`;
      text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
      doneTasks.forEach((task, index) => {
        text += `${index + 1}. ${formatTaskForClipboard(task, type)}\n`;
      });
    }
  }

  text += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `End of Report\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

  return text;
};

export const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error("Failed to copy to clipboard:", error);
    return false;
  }
};
