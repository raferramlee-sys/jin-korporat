import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Save } from "lucide-react";

interface PerformanceTemplateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: any;
  onSave: (data: any) => void;
}

export default function PerformanceTemplateModal({
  open,
  onOpenChange,
  template,
  onSave,
}: PerformanceTemplateModalProps) {
  const [formData, setFormData] = useState({
    position: "",
    base_allowance: 500,
    routine_weight: 60,
    project_weight: 40,
    routine_low_priority_multiplier: 1.0,
    routine_medium_priority_multiplier: 1.25,
    routine_high_priority_multiplier: 1.5,
    project_low_priority_multiplier: 1.0,
    project_medium_priority_multiplier: 1.25,
    project_high_priority_multiplier: 1.5,
    grace_period_hours: 12,
    late_penalty_per_hour: 0.005,
    max_penalty_cap: 0.3,
    max_score_cap: 1.5,
    pressure_bonus_threshold: 3,
    pressure_bonus_percent: 0.1,
  });

  useEffect(() => {
    if (template) {
      setFormData({
        position: template.position || "",
        base_allowance: template.base_allowance || 500,
        routine_weight: template.routine_weight * 100 || 60,
        project_weight: template.project_weight * 100 || 40,
        routine_low_priority_multiplier: template.routine_low_priority_multiplier || 1.0,
        routine_medium_priority_multiplier: template.routine_medium_priority_multiplier || 1.25,
        routine_high_priority_multiplier: template.routine_high_priority_multiplier || 1.5,
        project_low_priority_multiplier: template.project_low_priority_multiplier || 1.0,
        project_medium_priority_multiplier: template.project_medium_priority_multiplier || 1.25,
        project_high_priority_multiplier: template.project_high_priority_multiplier || 1.5,
        grace_period_hours: template.grace_period_hours || 12,
        late_penalty_per_hour: template.late_penalty_per_hour || 0.005,
        max_penalty_cap: template.max_penalty_cap || 0.3,
        max_score_cap: template.max_score_cap || 1.5,
        pressure_bonus_threshold: template.pressure_bonus_threshold || 3,
        pressure_bonus_percent: template.pressure_bonus_percent || 0.1,
      });
    }
  }, [template]);

  const handleRoutineWeightChange = (value: number[]) => {
    setFormData({
      ...formData,
      routine_weight: value[0],
      project_weight: 100 - value[0],
    });
  };

  const handleSave = () => {
    const saveData = {
      position: formData.position,
      base_allowance: formData.base_allowance,
      routine_weight: formData.routine_weight / 100,
      project_weight: formData.project_weight / 100,
      routine_low_priority_multiplier: formData.routine_low_priority_multiplier,
      routine_medium_priority_multiplier: formData.routine_medium_priority_multiplier,
      routine_high_priority_multiplier: formData.routine_high_priority_multiplier,
      project_low_priority_multiplier: formData.project_low_priority_multiplier,
      project_medium_priority_multiplier: formData.project_medium_priority_multiplier,
      project_high_priority_multiplier: formData.project_high_priority_multiplier,
      grace_period_hours: formData.grace_period_hours,
      late_penalty_per_hour: formData.late_penalty_per_hour,
      max_penalty_cap: formData.max_penalty_cap,
      max_score_cap: formData.max_score_cap,
      pressure_bonus_threshold: formData.pressure_bonus_threshold,
      pressure_bonus_percent: formData.pressure_bonus_percent,
    };
    onSave(saveData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            ⚙️ Edit Position Template: {template?.position || "New"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Settings */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Basic Settings</h3>
            <div className="space-y-2">
              <Label>Position Name</Label>
              <Input
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                placeholder="e.g., DIRECTOR"
              />
            </div>
            <div className="space-y-2">
              <Label>Base Allowance (RM)</Label>
              <Input
                type="number"
                value={formData.base_allowance}
                onChange={(e) => setFormData({ ...formData, base_allowance: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label>Routine Weight: {formData.routine_weight}%</Label>
              <Slider
                value={[formData.routine_weight]}
                onValueChange={handleRoutineWeightChange}
                min={0}
                max={100}
                step={5}
              />
            </div>
            <div className="space-y-2">
              <Label>Project Weight: {formData.project_weight}% (auto)</Label>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all"
                  style={{ width: `${formData.project_weight}%` }}
                />
              </div>
            </div>
          </div>

          {/* Routine Task Priority Multipliers */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              🔄 Routine Task Priority Multipliers
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Low</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.routine_low_priority_multiplier}
                  onChange={(e) => setFormData({ ...formData, routine_low_priority_multiplier: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Medium</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.routine_medium_priority_multiplier}
                  onChange={(e) => setFormData({ ...formData, routine_medium_priority_multiplier: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>High</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.routine_high_priority_multiplier}
                  onChange={(e) => setFormData({ ...formData, routine_high_priority_multiplier: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          {/* Project Task Priority Multipliers */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              📁 Project Task Priority Multipliers
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Low</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.project_low_priority_multiplier}
                  onChange={(e) => setFormData({ ...formData, project_low_priority_multiplier: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Medium</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.project_medium_priority_multiplier}
                  onChange={(e) => setFormData({ ...formData, project_medium_priority_multiplier: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>High</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.project_high_priority_multiplier}
                  onChange={(e) => setFormData({ ...formData, project_high_priority_multiplier: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          {/* Penalty & Bonus Settings */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg">Penalty & Bonus Settings</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Grace Period (hours)</Label>
                <Input
                  type="number"
                  value={formData.grace_period_hours}
                  onChange={(e) => setFormData({ ...formData, grace_period_hours: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Late Penalty/Hour (%)</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={(formData.late_penalty_per_hour * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, late_penalty_per_hour: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Max Penalty Cap (%)</Label>
                <Input
                  type="number"
                  value={(formData.max_penalty_cap * 100).toFixed(0)}
                  onChange={(e) => setFormData({ ...formData, max_penalty_cap: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Max Score Cap (%)</Label>
                <Input
                  type="number"
                  value={(formData.max_score_cap * 100).toFixed(0)}
                  onChange={(e) => setFormData({ ...formData, max_score_cap: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Pressure Threshold (tasks)</Label>
                <Input
                  type="number"
                  value={formData.pressure_bonus_threshold}
                  onChange={(e) => setFormData({ ...formData, pressure_bonus_threshold: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Pressure Bonus (%)</Label>
                <Input
                  type="number"
                  value={(formData.pressure_bonus_percent * 100).toFixed(0)}
                  onChange={(e) => setFormData({ ...formData, pressure_bonus_percent: Number(e.target.value) / 100 })}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
