import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Edit, Trash2 } from "lucide-react";
import { usePerformanceTemplates } from "@/hooks/usePerformanceTemplates";
import PerformanceTemplateModal from "./PerformanceTemplateModal";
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

export default function PerformanceSettings() {
  const { templates, isLoading, updateTemplate, deleteTemplate } = usePerformanceTemplates();
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);

  const handleEdit = (template: any) => {
    setEditingTemplate(template);
    setIsModalOpen(true);
  };

  const handleSave = (data: any) => {
    if (editingTemplate) {
      updateTemplate.mutate({ id: editingTemplate.id, data });
    }
  };

  const handleDeleteClick = (id: string) => {
    setTemplateToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (templateToDelete) {
      deleteTemplate.mutate(templateToDelete);
      setDeleteDialogOpen(false);
      setTemplateToDelete(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              ⚙️ Performance Settings
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Position Templates Table */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Position Templates</h3>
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
                              onClick={() => handleEdit(template)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteClick(template.id)}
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
          </div>

          {/* Advanced Settings Preview */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Advanced Settings Preview</h3>
            <Card>
              <CardContent className="pt-6 space-y-2 text-sm">
                {templates && templates.length > 0 && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">⏱️ Grace Period:</span>
                      <span>{templates[0].grace_period_hours} hours</span>
                      <span className="text-muted-foreground">|</span>
                      <span className="font-medium">Late Penalty:</span>
                      <span>{(templates[0].late_penalty_per_hour * 100).toFixed(1)}%/hr</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">📈 Max Score Cap:</span>
                      <span>{(templates[0].max_score_cap * 100).toFixed(0)}%</span>
                      <span className="text-muted-foreground">|</span>
                      <span className="font-medium">Max Penalty Cap:</span>
                      <span>{(templates[0].max_penalty_cap * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">🎯 Pressure Bonus:</span>
                      <span>{(templates[0].pressure_bonus_percent * 100).toFixed(0)}% @ {templates[0].pressure_bonus_threshold} tasks</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <PerformanceTemplateModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        template={editingTemplate}
        onSave={handleSave}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Performance Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this performance template? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
