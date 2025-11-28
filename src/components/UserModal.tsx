import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useUsers } from "@/hooks/useUsers";

interface UserModalProps {
  open: boolean;
  onClose: () => void;
  user?: any;
}

const UserModal = ({ open, onClose, user }: UserModalProps) => {
  const { createUser, updateUser } = useUsers();
  const [formData, setFormData] = useState({
    email: "",
    full_name: "",
    department: "",
    position: "",
    role: "user" as "admin" | "user",
    base_allowance: "",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        email: user.email || "",
        full_name: user.full_name || "",
        department: user.department || "",
        position: user.position || "",
        role: user.user_roles?.[0]?.role || "user",
        base_allowance: user.user_performance_settings?.[0]?.base_allowance?.toString() || "",
      });
    } else {
      setFormData({
        email: "",
        full_name: "",
        department: "",
        position: "",
        role: "user",
        base_allowance: "",
      });
    }
  }, [user, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (user) {
      await updateUser(user.id, {
        full_name: formData.full_name,
        email: formData.email,
        department: formData.department,
        position: formData.position,
        role: formData.role,
        base_allowance: formData.base_allowance ? parseFloat(formData.base_allowance) : null,
      });
    } else {
      await createUser({
        ...formData,
        base_allowance: formData.base_allowance ? parseFloat(formData.base_allowance) : undefined,
      });
    }

    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass max-w-md">
        <DialogHeader>
          <DialogTitle>{user ? "Edit User" : "Add New User"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="John Doe"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="john@example.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="department">Department</Label>
            <Input
              id="department"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="Engineering"
              list="departments"
            />
            <datalist id="departments">
              <option value="Engineering" />
              <option value="Marketing" />
              <option value="Sales" />
              <option value="HR" />
              <option value="Finance" />
            </datalist>
          </div>

          <div className="space-y-2">
            <Label htmlFor="position">Position</Label>
            <Input
              id="position"
              value={formData.position}
              onChange={(e) => setFormData({ ...formData, position: e.target.value })}
              placeholder="Software Engineer"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select
              value={formData.role}
              onValueChange={(value: "admin" | "user") =>
                setFormData({ ...formData, role: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="base_allowance">Base Performance Allowance (RM)</Label>
            <Input
              id="base_allowance"
              type="number"
              value={formData.base_allowance}
              onChange={(e) => setFormData({ ...formData, base_allowance: e.target.value })}
              placeholder="Leave empty for position default"
              min="0"
              step="50"
            />
            <p className="text-xs text-muted-foreground">
              Position defaults: Director (800), Doctor (700), Supervisor (600), Admin (500), Staff (450)
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-gradient-primary hover:opacity-90">
              {user ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UserModal;
