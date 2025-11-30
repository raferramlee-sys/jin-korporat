import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { User, Mail, Building2, Briefcase, Shield, LogOut, Save, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAchievements } from "@/hooks/useAchievements";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface UserProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

const UserProfileDialog = ({ open, onClose }: UserProfileDialogProps) => {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    department: "",
    position: "",
  });
  const { toast } = useToast();
  const { data: achievements, isLoading: achievementsLoading } = useAchievements(userProfile?.id);

  useEffect(() => {
    if (open) {
      fetchUserProfile();
    }
  }, [open]);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("*, user_roles(role)")
          .eq("id", user.id)
          .single();
        
        if (error) throw error;
        
        setUserProfile(profile);
        setFormData({
          full_name: profile?.full_name || "",
          email: profile?.email || "",
          department: profile?.department || "",
          position: profile?.position || "",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error loading profile",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          department: formData.department,
          position: formData.position,
        })
        .eq("id", user.id);

      if (error) throw error;

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });

      setIsEditing(false);
      fetchUserProfile();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
      onClose();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Profile & Settings</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : !userProfile ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">Failed to load profile</p>
            <Button onClick={fetchUserProfile} className="bg-gradient-primary">
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
          {/* Profile Header */}
          <div className="flex flex-col items-center space-y-4">
            <Avatar className="h-24 w-24 border-4 border-primary/30">
              <AvatarFallback className="bg-gradient-primary text-primary-foreground text-2xl font-bold">
                {getInitials(userProfile.full_name)}
              </AvatarFallback>
            </Avatar>
            
            <div className="text-center">
              <h3 className="text-xl font-bold">{userProfile.full_name}</h3>
              <p className="text-sm text-muted-foreground">{userProfile.email}</p>
              <Badge
                className={`mt-2 ${
                  userProfile.user_roles?.[0]?.role === "admin"
                    ? "bg-primary/20 text-primary"
                    : "bg-muted"
                }`}
              >
                <Shield className="w-3 h-3 mr-1" />
                {userProfile.user_roles?.[0]?.role || "user"}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Profile Details */}
          {isEditing ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={formData.email}
                  disabled
                  className="opacity-60"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="position">Position</Label>
                <Input
                  id="position"
                  value={formData.position}
                  onChange={(e) =>
                    setFormData({ ...formData, position: e.target.value })
                  }
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSave}
                  className="flex-1 bg-gradient-primary hover:opacity-90"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
                <User className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Full Name</p>
                  <p className="font-medium">{userProfile.full_name}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
                <Mail className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{userProfile.email}</p>
                </div>
              </div>

              {userProfile.department && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
                  <Building2 className="w-5 h-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Department</p>
                    <p className="font-medium">{userProfile.department}</p>
                  </div>
                </div>
              )}

              {userProfile.position && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
                  <Briefcase className="w-5 h-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Position</p>
                    <p className="font-medium">{userProfile.position}</p>
                  </div>
                </div>
              )}

              <Button
                onClick={() => setIsEditing(true)}
                className="w-full bg-gradient-primary hover:opacity-90"
              >
                Edit Profile
              </Button>
            </div>
          )}

          <Separator />

          {/* Achievements Section */}
          {!isEditing && achievements && achievements.length > 0 && (
            <>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <h4 className="font-semibold text-sm">Achievements</h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {achievements.map((achievement) => (
                    <div
                      key={achievement.id}
                      className={cn(
                        "p-3 rounded-lg border transition-all",
                        achievement.is_unlocked
                          ? "bg-primary/10 border-primary/30"
                          : "bg-muted/30 border-border/30 opacity-60"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{achievement.achievement_icon}</span>
                        <div className="flex-1">
                          <p className="text-xs font-semibold">{achievement.achievement_name}</p>
                          {achievement.is_unlocked ? (
                            <p className="text-[10px] text-muted-foreground">
                              Unlocked {format(new Date(achievement.earned_at!), "MMM dd, yyyy")}
                            </p>
                          ) : (
                            <p className="text-[10px] text-muted-foreground">
                              {achievement.current_count}/{achievement.count_required}
                            </p>
                          )}
                        </div>
                      </div>
                      {!achievement.is_unlocked && (
                        <div className="w-full bg-muted rounded-full h-1.5 mt-2">
                          <div
                            className="bg-primary h-1.5 rounded-full transition-all"
                            style={{
                              width: `${(achievement.current_count / achievement.count_required) * 100}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Separator />
            </>
          )}

          {/* Logout Button */}
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log Out
          </Button>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default UserProfileDialog;
