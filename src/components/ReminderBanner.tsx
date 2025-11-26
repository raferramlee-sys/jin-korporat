import { useState } from "react";
import { AlertCircle, X, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReminderModal from "./ReminderModal";
import { useUserRole } from "@/hooks/useUserRole";

interface ReminderBannerProps {
  reminders: any[];
  onUpdate: (reminderId: string, message: string) => void;
  onDelete: (reminderId: string) => void;
  onCreate: (message: string) => void;
}

const ReminderBanner = ({ reminders, onUpdate, onDelete, onCreate }: ReminderBannerProps) => {
  const [showModal, setShowModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState<any>(null);
  const [dismissedReminders, setDismissedReminders] = useState<Set<string>>(new Set());
  const { isAdmin } = useUserRole();

  const visibleReminders = reminders.filter(r => !dismissedReminders.has(r.id));

  const handleDismiss = (reminderId: string) => {
    setDismissedReminders(prev => new Set([...prev, reminderId]));
  };

  const handleEdit = (reminder: any) => {
    setEditingReminder(reminder);
    setShowModal(true);
  };

  const handleSave = (message: string) => {
    if (editingReminder) {
      onUpdate(editingReminder.id, message);
    } else {
      onCreate(message);
    }
    setShowModal(false);
    setEditingReminder(null);
  };

  if (visibleReminders.length === 0 && !isAdmin) return null;

  return (
    <div className="space-y-2 mb-4">
      {visibleReminders.map((reminder) => (
        <div
          key={reminder.id}
          className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-start gap-3 animate-fade-in"
        >
          <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <p className="flex-1 text-sm text-foreground">{reminder.message}</p>
          <div className="flex gap-2">
            {isAdmin && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleEdit(reminder)}
                  className="h-8 w-8"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(reminder.id)}
                  className="h-8 w-8"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleDismiss(reminder.id)}
              className="h-8 w-8"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ))}

      {isAdmin && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setEditingReminder(null);
            setShowModal(true);
          }}
          className="w-full"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Reminder
        </Button>
      )}

      <ReminderModal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingReminder(null);
        }}
        onSave={handleSave}
        initialMessage={editingReminder?.message}
      />
    </div>
  );
};

export default ReminderBanner;
