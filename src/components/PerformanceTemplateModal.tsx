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
    easy_difficulty_bonus: 0.0,
    moderate_difficulty_bonus: 0.2,
    hard_difficulty_bonus: 0.4,
    very_hard_difficulty_bonus: 0.6,
    easy_base_points: 5,
    moderate_base_points: 10,
    hard_base_points: 15,
    very_hard_base_points: 20,
    easy_grace_hours: 2,
    moderate_grace_hours: 6,
    hard_grace_hours: 12,
    very_hard_grace_hours: 24,
    urgency_24h_bonus: 0.5,
    urgency_48h_bonus: 0.3,
    urgency_72h_bonus: 0.2,
    urgency_7d_bonus: 0.1,
    ontime_rate_90_factor: 1.0,
    ontime_rate_80_factor: 0.90,
    ontime_rate_70_factor: 0.80,
    ontime_rate_60_factor: 0.70,
    ontime_rate_50_factor: 0.60,
    ontime_rate_25_factor: 0.35,
    ontime_rate_below_50_factor: 0.50,
    ontime_rate_below_25_factor: 0.25,
    monthly_target_points: 200,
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
        easy_difficulty_bonus: template.easy_difficulty_bonus || 0.0,
        moderate_difficulty_bonus: template.moderate_difficulty_bonus || 0.2,
        hard_difficulty_bonus: template.hard_difficulty_bonus || 0.4,
        very_hard_difficulty_bonus: template.very_hard_difficulty_bonus || 0.6,
        easy_base_points: template.easy_base_points || 5,
        moderate_base_points: template.moderate_base_points || 10,
        hard_base_points: template.hard_base_points || 15,
        very_hard_base_points: template.very_hard_base_points || 20,
        easy_grace_hours: template.easy_grace_hours || 2,
        moderate_grace_hours: template.moderate_grace_hours || 6,
        hard_grace_hours: template.hard_grace_hours || 12,
        very_hard_grace_hours: template.very_hard_grace_hours || 24,
        urgency_24h_bonus: template.urgency_24h_bonus || 0.5,
        urgency_48h_bonus: template.urgency_48h_bonus || 0.3,
        urgency_72h_bonus: template.urgency_72h_bonus || 0.2,
        urgency_7d_bonus: template.urgency_7d_bonus || 0.1,
        ontime_rate_90_factor: template.ontime_rate_90_factor || 1.0,
        ontime_rate_80_factor: template.ontime_rate_80_factor || 0.90,
        ontime_rate_70_factor: template.ontime_rate_70_factor || 0.80,
        ontime_rate_60_factor: template.ontime_rate_60_factor || 0.70,
        ontime_rate_50_factor: template.ontime_rate_50_factor || 0.60,
        ontime_rate_25_factor: template.ontime_rate_25_factor || 0.35,
        ontime_rate_below_50_factor: template.ontime_rate_below_50_factor || 0.50,
        ontime_rate_below_25_factor: template.ontime_rate_below_25_factor || 0.25,
        monthly_target_points: template.monthly_target_points || 200,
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
      easy_difficulty_bonus: formData.easy_difficulty_bonus,
      moderate_difficulty_bonus: formData.moderate_difficulty_bonus,
      hard_difficulty_bonus: formData.hard_difficulty_bonus,
      very_hard_difficulty_bonus: formData.very_hard_difficulty_bonus,
      easy_base_points: formData.easy_base_points,
      moderate_base_points: formData.moderate_base_points,
      hard_base_points: formData.hard_base_points,
      very_hard_base_points: formData.very_hard_base_points,
      easy_grace_hours: formData.easy_grace_hours,
      moderate_grace_hours: formData.moderate_grace_hours,
      hard_grace_hours: formData.hard_grace_hours,
      very_hard_grace_hours: formData.very_hard_grace_hours,
      urgency_24h_bonus: formData.urgency_24h_bonus,
      urgency_48h_bonus: formData.urgency_48h_bonus,
      urgency_72h_bonus: formData.urgency_72h_bonus,
      urgency_7d_bonus: formData.urgency_7d_bonus,
      ontime_rate_90_factor: formData.ontime_rate_90_factor,
      ontime_rate_80_factor: formData.ontime_rate_80_factor,
      ontime_rate_70_factor: formData.ontime_rate_70_factor,
      ontime_rate_60_factor: formData.ontime_rate_60_factor,
      ontime_rate_50_factor: formData.ontime_rate_50_factor,
      ontime_rate_25_factor: formData.ontime_rate_25_factor,
      ontime_rate_below_50_factor: formData.ontime_rate_below_50_factor,
      ontime_rate_below_25_factor: formData.ontime_rate_below_25_factor,
      monthly_target_points: formData.monthly_target_points,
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
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
              <Label>Monthly Target Points</Label>
              <Input
                type="number"
                value={formData.monthly_target_points}
                onChange={(e) => setFormData({ ...formData, monthly_target_points: Number(e.target.value) })}
              />
              <p className="text-xs text-muted-foreground">Target points for 100% score (e.g., 200 points)</p>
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

          {/* Difficulty Base Points */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              🎯 Difficulty Base Points
            </h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>🟢 Easy</Label>
                <Input
                  type="number"
                  value={formData.easy_base_points}
                  onChange={(e) => setFormData({ ...formData, easy_base_points: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>🟡 Moderate</Label>
                <Input
                  type="number"
                  value={formData.moderate_base_points}
                  onChange={(e) => setFormData({ ...formData, moderate_base_points: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>🟠 Hard</Label>
                <Input
                  type="number"
                  value={formData.hard_base_points}
                  onChange={(e) => setFormData({ ...formData, hard_base_points: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>🔴 Very Hard</Label>
                <Input
                  type="number"
                  value={formData.very_hard_base_points}
                  onChange={(e) => setFormData({ ...formData, very_hard_base_points: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          {/* Difficulty Bonuses */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              💎 Difficulty Bonuses (%)
            </h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>🟢 Easy</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.easy_difficulty_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, easy_difficulty_bonus: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>🟡 Moderate</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.moderate_difficulty_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, moderate_difficulty_bonus: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>🟠 Hard</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.hard_difficulty_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, hard_difficulty_bonus: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>🔴 Very Hard</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.very_hard_difficulty_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, very_hard_difficulty_bonus: Number(e.target.value) / 100 })}
                />
              </div>
            </div>
          </div>

          {/* Difficulty Grace Hours */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              ⏱️ Difficulty-Based Grace Hours
            </h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>🟢 Easy (hrs)</Label>
                <Input
                  type="number"
                  value={formData.easy_grace_hours}
                  onChange={(e) => setFormData({ ...formData, easy_grace_hours: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>🟡 Moderate (hrs)</Label>
                <Input
                  type="number"
                  value={formData.moderate_grace_hours}
                  onChange={(e) => setFormData({ ...formData, moderate_grace_hours: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>🟠 Hard (hrs)</Label>
                <Input
                  type="number"
                  value={formData.hard_grace_hours}
                  onChange={(e) => setFormData({ ...formData, hard_grace_hours: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>🔴 Very Hard (hrs)</Label>
                <Input
                  type="number"
                  value={formData.very_hard_grace_hours}
                  onChange={(e) => setFormData({ ...formData, very_hard_grace_hours: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          {/* Urgency Bonuses */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              ⚡ Urgency Bonuses (Short Notice) (%)
            </h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>&lt; 24h</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.urgency_24h_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, urgency_24h_bonus: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>24-48h</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.urgency_48h_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, urgency_48h_bonus: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>48-72h</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.urgency_72h_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, urgency_72h_bonus: Number(e.target.value) / 100 })}
                />
              </div>
              <div className="space-y-2">
                <Label>3-7 days</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={(formData.urgency_7d_bonus * 100).toFixed(1)}
                  onChange={(e) => setFormData({ ...formData, urgency_7d_bonus: Number(e.target.value) / 100 })}
                />
              </div>
            </div>
          </div>

          {/* Completion Rate Factors */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              📊 Completion Rate Factors (On-Time Rate Multiplier)
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>≥90% on-time</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_90_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_90_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>80-89%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_80_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_80_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>70-79%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_70_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_70_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>60-69%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_60_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_60_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>50-59%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_50_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_50_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>25-49%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_25_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_25_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>&lt;50%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_below_50_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_below_50_factor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>&lt;25%</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={formData.ontime_rate_below_25_factor}
                  onChange={(e) => setFormData({ ...formData, ontime_rate_below_25_factor: Number(e.target.value) })}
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