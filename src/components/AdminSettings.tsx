import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { useChannelCodes } from "@/hooks/useChannelCodes";
import { useAllReminders } from "@/hooks/useAllReminders";
import { usePerformanceTemplates } from "@/hooks/usePerformanceTemplates";
import PerformanceTemplateModal from "./PerformanceTemplateModal";
import PerformanceScenarioSimulator from "./PerformanceScenarioSimulator";

type PageType = "projects" | "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState("channel-codes");

  // Channel Codes State
  const { channelCodes, isLoading: codesLoading, createChannelCode, updateChannelCode, deleteChannelCode, toggleChannelCodeStatus } = useChannelCodes();
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [editingCode, setEditingCode] = useState<any>(null);
  const [codeFormData, setCodeFormData] = useState({ code: "", name: "" });
  const [deleteCodeDialogOpen, setDeleteCodeDialogOpen] = useState(false);
  const [codeToDelete, setCodeToDelete] = useState<string | null>(null);

  // Reminders State
  const { reminders, isLoading: remindersLoading, createReminder, updateReminder, deleteReminder } = useAllReminders();
  const [selectedPageType, setSelectedPageType] = useState<PageType>("projects");
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState<any>(null);
  const [reminderMessage, setReminderMessage] = useState("");
  const [deleteReminderDialogOpen, setDeleteReminderDialogOpen] = useState(false);
  const [reminderToDelete, setReminderToDelete] = useState<string | null>(null);

  // Performance Templates State
  const { templates, isLoading: templatesLoading, updateTemplate, deleteTemplate } = usePerformanceTemplates();
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [deleteTemplateDialogOpen, setDeleteTemplateDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);

  // Channel Code Handlers
  const handleCodeModalOpen = (code?: any) => {
    if (code) {
      setEditingCode(code);
      setCodeFormData({ code: code.code, name: code.name });
    } else {
      setEditingCode(null);
      setCodeFormData({ code: "", name: "" });
    }
    setShowCodeModal(true);
  };

  const handleCodeSave = () => {
    if (editingCode) {
      updateChannelCode.mutate({ id: editingCode.id, data: codeFormData });
    } else {
      createChannelCode.mutate(codeFormData);
    }
    setShowCodeModal(false);
    setCodeFormData({ code: "", name: "" });
  };

  const handleCodeDelete = (id: string) => {
    setCodeToDelete(id);
    setDeleteCodeDialogOpen(true);
  };

  const handleCodeDeleteConfirm = () => {
    if (codeToDelete) {
      deleteChannelCode.mutate(codeToDelete);
      setDeleteCodeDialogOpen(false);
      setCodeToDelete(null);
    }
  };

  // Reminder Handlers
  const handleReminderModalOpen = (reminder?: any) => {
    if (reminder) {
      setEditingReminder(reminder);
      setReminderMessage(reminder.message);
      setSelectedPageType(reminder.page_type);
    } else {
      setEditingReminder(null);
      setReminderMessage("");
    }
    setShowReminderModal(true);
  };

  const handleReminderSave = () => {
    if (editingReminder) {
      updateReminder.mutate({ id: editingReminder.id, message: reminderMessage });
    } else {
      createReminder.mutate({ pageType: selectedPageType, message: reminderMessage });
    }
    setShowReminderModal(false);
    setReminderMessage("");
  };

  const handleReminderDelete = (id: string) => {
    setReminderToDelete(id);
    setDeleteReminderDialogOpen(true);
  };

  const handleReminderDeleteConfirm = () => {
    if (reminderToDelete) {
      deleteReminder.mutate(reminderToDelete);
      setDeleteReminderDialogOpen(false);
      setReminderToDelete(null);
    }
  };

  const filteredReminders = reminders?.filter(r => r.page_type === selectedPageType);

  // Performance Template Handlers
  const handleTemplateEdit = (template: any) => {
    setEditingTemplate(template);
    setIsTemplateModalOpen(true);
  };

  const handleTemplateSave = (data: any) => {
    if (editingTemplate) {
      updateTemplate.mutate({ id: editingTemplate.id, data });
    }
  };

  const handleTemplateDeleteClick = (id: string) => {
    setTemplateToDelete(id);
    setDeleteTemplateDialogOpen(true);
  };

  const handleTemplateDeleteConfirm = () => {
    if (templateToDelete) {
      deleteTemplate.mutate(templateToDelete);
      setDeleteTemplateDialogOpen(false);
      setTemplateToDelete(null);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-auto">
      <h1 className="text-2xl font-bold mb-6">⚙️ Admin Settings</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="channel-codes">Channel Codes</TabsTrigger>
          <TabsTrigger value="reminders">Page Reminders</TabsTrigger>
          <TabsTrigger value="approvers">Approvers</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="scenario">🧮 Scenario</TabsTrigger>
        </TabsList>

        {/* Channel Codes Tab */}
        <TabsContent value="channel-codes" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Channel Codes Management</CardTitle>
                <Button onClick={() => handleCodeModalOpen()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Channel Code
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {codesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-4 font-semibold">Code</th>
                        <th className="text-left p-4 font-semibold">Name</th>
                        <th className="text-left p-4 font-semibold">Status</th>
                        <th className="text-left p-4 font-semibold">Created</th>
                        <th className="text-right p-4 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {channelCodes?.map((code) => (
                        <tr key={code.id} className="border-t hover:bg-muted/50 transition-colors">
                          <td className="p-4 font-medium">{code.code}</td>
                          <td className="p-4">{code.name}</td>
                          <td className="p-4">
                            <Switch
                              checked={code.is_active}
                              onCheckedChange={(checked) =>
                                toggleChannelCodeStatus.mutate({ id: code.id, isActive: checked })
                              }
                            />
                          </td>
                          <td className="p-4 text-sm text-muted-foreground">
                            {new Date(code.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-4">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCodeModalOpen(code)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCodeDelete(code.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Page Reminders Tab */}
        <TabsContent value="reminders" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Page Reminders Management</CardTitle>
                <div className="flex gap-2">
                  <Select value={selectedPageType} onValueChange={(value: PageType) => setSelectedPageType(value)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="projects">Projects</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={() => handleReminderModalOpen()}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Reminder
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {remindersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReminders?.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No reminders for {selectedPageType} page
                    </p>
                  ) : (
                    filteredReminders?.map((reminder) => (
                      <Card key={reminder.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <p className="text-sm font-medium">{reminder.message}</p>
                              <p className="text-xs text-muted-foreground mt-2">
                                Created: {new Date(reminder.created_at).toLocaleString()}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReminderModalOpen(reminder)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReminderDelete(reminder.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Approvers Tab */}
        <TabsContent value="approvers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Approver Assignments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Approver assignment functionality coming soon. This will allow you to manage who can approve task requests and extensions.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Performance Templates Tab */}
        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Templates</CardTitle>
            </CardHeader>
            <CardContent>
              {templatesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-left p-4 font-semibold">Position</th>
                          <th className="text-left p-4 font-semibold">Base Allowance</th>
                          <th className="text-left p-4 font-semibold">Routine Weight</th>
                          <th className="text-left p-4 font-semibold">Project Weight</th>
                          <th className="text-left p-4 font-semibold">Routine Multipliers</th>
                          <th className="text-left p-4 font-semibold">Project Multipliers</th>
                          <th className="text-right p-4 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {templates?.map((template) => (
                          <tr key={template.id} className="border-t hover:bg-muted/50 transition-colors">
                            <td className="p-4 font-medium">{template.position}</td>
                            <td className="p-4">RM {template.base_allowance}</td>
                            <td className="p-4">{(template.routine_weight * 100).toFixed(0)}%</td>
                            <td className="p-4">{(template.project_weight * 100).toFixed(0)}%</td>
                            <td className="p-4 text-sm">
                              <div className="flex gap-2">
                                <span className="text-muted-foreground">L:</span> {template.routine_low_priority_multiplier}x
                                <span className="text-muted-foreground">M:</span> {template.routine_medium_priority_multiplier}x
                                <span className="text-muted-foreground">H:</span> {template.routine_high_priority_multiplier}x
                              </div>
                            </td>
                            <td className="p-4 text-sm">
                              <div className="flex gap-2">
                                <span className="text-muted-foreground">L:</span> {template.project_low_priority_multiplier}x
                                <span className="text-muted-foreground">M:</span> {template.project_medium_priority_multiplier}x
                                <span className="text-muted-foreground">H:</span> {template.project_high_priority_multiplier}x
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleTemplateEdit(template)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleTemplateDeleteClick(template.id)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scenario Simulator Tab */}
        <TabsContent value="scenario" className="space-y-4">
          <PerformanceScenarioSimulator />
        </TabsContent>
      </Tabs>

      {/* Channel Code Modal */}
      <Dialog open={showCodeModal} onOpenChange={setShowCodeModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCode ? "Edit Channel Code" : "Add Channel Code"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Code</Label>
              <Input
                value={codeFormData.code}
                onChange={(e) => setCodeFormData({ ...codeFormData, code: e.target.value })}
                placeholder="e.g., kliniksalamtgl"
              />
            </div>
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={codeFormData.name}
                onChange={(e) => setCodeFormData({ ...codeFormData, name: e.target.value })}
                placeholder="e.g., Klinik Salam TGL"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCodeModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCodeSave}>
              {editingCode ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reminder Modal */}
      <Dialog open={showReminderModal} onOpenChange={setShowReminderModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingReminder ? "Edit Reminder" : "Add Reminder"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {!editingReminder && (
              <div className="space-y-2">
                <Label>Page Type</Label>
                <Select value={selectedPageType} onValueChange={(value: PageType) => setSelectedPageType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="projects">Projects</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                value={reminderMessage}
                onChange={(e) => setReminderMessage(e.target.value)}
                placeholder="Enter reminder message..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReminderModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleReminderSave}>
              {editingReminder ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Channel Code Delete Dialog */}
      <AlertDialog open={deleteCodeDialogOpen} onOpenChange={setDeleteCodeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Channel Code</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this channel code? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleCodeDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reminder Delete Dialog */}
      <AlertDialog open={deleteReminderDialogOpen} onOpenChange={setDeleteReminderDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Reminder</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this reminder? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReminderDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Performance Template Modal */}
      <PerformanceTemplateModal
        open={isTemplateModalOpen}
        onOpenChange={setIsTemplateModalOpen}
        template={editingTemplate}
        onSave={handleTemplateSave}
      />

      {/* Template Delete Dialog */}
      <AlertDialog open={deleteTemplateDialogOpen} onOpenChange={setDeleteTemplateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Performance Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this performance template? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleTemplateDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
