import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { usePerformanceTemplates } from "@/hooks/usePerformanceTemplates";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, Calculator, RotateCcw, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface TaskCounts {
  easy: number;
  moderate: number;
  hard: number;
  veryHard: number;
}

interface PriorityCounts {
  low: number;
  medium: number;
  high: number;
}

interface CompletionCounts {
  early: number;
  onTime: number;
  late: number;
}

interface UrgencyCounts {
  under24h: number;
  h24to48: number;
  h48to72: number;
  d3to7: number;
  over7d: number;
}

export default function PerformanceScenarioSimulator() {
  const { templates } = usePerformanceTemplates();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [contributionWeight, setContributionWeight] = useState(100);
  
  const [tasksByDifficulty, setTasksByDifficulty] = useState<TaskCounts>({
    easy: 10,
    moderate: 15,
    hard: 8,
    veryHard: 2,
  });

  const [tasksByPriority, setTasksByPriority] = useState<PriorityCounts>({
    low: 10,
    medium: 15,
    high: 10,
  });

  const [completionTiming, setCompletionTiming] = useState<CompletionCounts>({
    early: 20,
    onTime: 10,
    late: 5,
  });

  const [avgDaysEarly, setAvgDaysEarly] = useState(3);
  const [avgHoursLate, setAvgHoursLate] = useState(24);

  const [tasksByUrgency, setTasksByUrgency] = useState<UrgencyCounts>({
    under24h: 5,
    h24to48: 8,
    h48to72: 10,
    d3to7: 10,
    over7d: 2,
  });

  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  // Get selected template
  const selectedTemplate = useMemo(() => {
    return templates?.find(t => t.id === selectedTemplateId);
  }, [templates, selectedTemplateId]);

  // Calculate performance metrics
  const results = useMemo(() => {
    if (!selectedTemplate) {
      return {
        totalTasks: 0,
        totalBasePoints: 0,
        priorityBonus: 0,
        difficultyBonus: 0,
        urgencyBonus: 0,
        earlyBonus: 0,
        latePenalty: 0,
        rawScore: 0,
        ontimeRate: 0,
        ontimeRateFactor: 0,
        finalScore: 0,
        finalScorePercent: 0,
        allowanceEarned: 0,
      };
    }

    const totalTasks = completionTiming.early + completionTiming.onTime + completionTiming.late;
    if (totalTasks === 0) {
      return {
        totalTasks: 0,
        totalBasePoints: 0,
        priorityBonus: 0,
        difficultyBonus: 0,
        urgencyBonus: 0,
        earlyBonus: 0,
        latePenalty: 0,
        rawScore: 0,
        ontimeRate: 0,
        ontimeRateFactor: 0,
        finalScore: 0,
        finalScorePercent: 0,
        allowanceEarned: 0,
      };
    }

    // Base points calculation
    const easyPoints = tasksByDifficulty.easy * (selectedTemplate.easy_base_points || 5);
    const moderatePoints = tasksByDifficulty.moderate * (selectedTemplate.moderate_base_points || 10);
    const hardPoints = tasksByDifficulty.hard * (selectedTemplate.hard_base_points || 15);
    const veryHardPoints = tasksByDifficulty.veryHard * (selectedTemplate.very_hard_base_points || 20);
    const totalBasePoints = easyPoints + moderatePoints + hardPoints + veryHardPoints;

    // Average tasks per category for bonus distribution
    const avgTasksPerCategory = totalTasks / 3; // Distribute across priority/urgency

    // Priority bonus (additive +0.25/+0.5)
    const avgPriorityBonus = (
      (tasksByPriority.low * 0) +
      (tasksByPriority.medium * 0.25) +
      (tasksByPriority.high * 0.5)
    ) / totalTasks;
    const priorityBonus = totalBasePoints * avgPriorityBonus;

    // Difficulty bonus (additive +0.2/+0.4/+0.6)
    const avgDifficultyBonus = (
      (tasksByDifficulty.easy * 0) +
      (tasksByDifficulty.moderate * 0.2) +
      (tasksByDifficulty.hard * 0.4) +
      (tasksByDifficulty.veryHard * 0.6)
    ) / totalTasks;
    const difficultyBonus = totalBasePoints * avgDifficultyBonus;

    // Urgency bonus (only for early/ontime tasks, forfeited if late)
    const ontimeTasks = completionTiming.early + completionTiming.onTime;
    const avgUrgencyBonus = ontimeTasks > 0 ? (
      (tasksByUrgency.under24h * 0.5) +
      (tasksByUrgency.h24to48 * 0.3) +
      (tasksByUrgency.h48to72 * 0.2) +
      (tasksByUrgency.d3to7 * 0.1) +
      (tasksByUrgency.over7d * 0)
    ) / ontimeTasks : 0;
    const urgencyBonus = totalBasePoints * avgUrgencyBonus * (ontimeTasks / totalTasks);

    // Early completion bonus (5% per day, max 35%)
    const earlyBonusPercent = Math.min(0.35, avgDaysEarly * 0.05);
    const earlyBonus = totalBasePoints * earlyBonusPercent * (completionTiming.early / totalTasks);

    // Late penalty (0.5% per hour after grace period, max 30%)
    const latePenaltyPercent = Math.min(0.30, avgHoursLate * 0.005);
    const latePenalty = totalBasePoints * latePenaltyPercent * (completionTiming.late / totalTasks);

    // Raw score
    const rawScore = totalBasePoints + priorityBonus + difficultyBonus + urgencyBonus + earlyBonus - latePenalty;

    // On-time rate
    const ontimeCount = completionTiming.early + completionTiming.onTime;
    const ontimeRate = (ontimeCount / totalTasks) * 100;

    // On-time rate factor
    let ontimeRateFactor = selectedTemplate.ontime_rate_below_25_factor || 0.25;
    if (ontimeRate >= 90) ontimeRateFactor = selectedTemplate.ontime_rate_90_factor || 1.0;
    else if (ontimeRate >= 80) ontimeRateFactor = selectedTemplate.ontime_rate_80_factor || 0.9;
    else if (ontimeRate >= 70) ontimeRateFactor = selectedTemplate.ontime_rate_70_factor || 0.8;
    else if (ontimeRate >= 60) ontimeRateFactor = selectedTemplate.ontime_rate_60_factor || 0.7;
    else if (ontimeRate >= 50) ontimeRateFactor = selectedTemplate.ontime_rate_50_factor || 0.6;
    else if (ontimeRate >= 25) ontimeRateFactor = selectedTemplate.ontime_rate_25_factor || 0.35;

    // Final score with contribution weight
    const contributionFactor = contributionWeight / 100;
    const finalScore = rawScore * ontimeRateFactor * contributionFactor;
    const maxScoreCap = selectedTemplate.max_score_cap || 1.5;
    const cappedFinalScore = Math.min(finalScore, totalBasePoints * maxScoreCap);
    const finalScorePercent = (cappedFinalScore / totalBasePoints) * 100;

    // Allowance earned
    const baseAllowance = selectedTemplate.base_allowance || 500;
    const allowanceEarned = baseAllowance * (finalScorePercent / 100);

    return {
      totalTasks,
      totalBasePoints,
      priorityBonus,
      difficultyBonus,
      urgencyBonus,
      earlyBonus,
      latePenalty,
      rawScore,
      ontimeRate,
      ontimeRateFactor,
      finalScore: cappedFinalScore,
      finalScorePercent,
      allowanceEarned,
    };
  }, [selectedTemplate, tasksByDifficulty, tasksByPriority, completionTiming, tasksByUrgency, avgDaysEarly, avgHoursLate, contributionWeight]);

  // Preset scenarios
  const loadPreset = (preset: 'average' | 'high' | 'low' | 'mixed') => {
    switch (preset) {
      case 'high':
        setTasksByDifficulty({ easy: 5, moderate: 10, hard: 15, veryHard: 10 });
        setTasksByPriority({ low: 5, medium: 15, high: 20 });
        setCompletionTiming({ early: 35, onTime: 5, late: 0 });
        setAvgDaysEarly(5);
        setAvgHoursLate(0);
        setTasksByUrgency({ under24h: 10, h24to48: 15, h48to72: 10, d3to7: 5, over7d: 0 });
        setContributionWeight(100);
        break;
      case 'average':
        setTasksByDifficulty({ easy: 10, moderate: 15, hard: 8, veryHard: 2 });
        setTasksByPriority({ low: 10, medium: 15, high: 10 });
        setCompletionTiming({ early: 20, onTime: 10, late: 5 });
        setAvgDaysEarly(3);
        setAvgHoursLate(24);
        setTasksByUrgency({ under24h: 5, h24to48: 8, h48to72: 10, d3to7: 10, over7d: 2 });
        setContributionWeight(100);
        break;
      case 'low':
        setTasksByDifficulty({ easy: 15, moderate: 10, hard: 3, veryHard: 0 });
        setTasksByPriority({ low: 18, medium: 8, high: 2 });
        setCompletionTiming({ early: 5, onTime: 10, late: 13 });
        setAvgDaysEarly(2);
        setAvgHoursLate(48);
        setTasksByUrgency({ under24h: 2, h24to48: 5, h48to72: 8, d3to7: 10, over7d: 3 });
        setContributionWeight(100);
        break;
      case 'mixed':
        setTasksByDifficulty({ easy: 8, moderate: 12, hard: 10, veryHard: 5 });
        setTasksByPriority({ low: 12, medium: 13, high: 10 });
        setCompletionTiming({ early: 15, onTime: 12, late: 8 });
        setAvgDaysEarly(4);
        setAvgHoursLate(36);
        setTasksByUrgency({ under24h: 7, h24to48: 10, h48to72: 8, d3to7: 8, over7d: 2 });
        setContributionWeight(85);
        break;
    }
  };

  const resetAll = () => {
    setTasksByDifficulty({ easy: 10, moderate: 15, hard: 8, veryHard: 2 });
    setTasksByPriority({ low: 10, medium: 15, high: 10 });
    setCompletionTiming({ early: 20, onTime: 10, late: 5 });
    setAvgDaysEarly(3);
    setAvgHoursLate(24);
    setTasksByUrgency({ under24h: 5, h24to48: 8, h48to72: 10, d3to7: 10, over7d: 2 });
    setContributionWeight(100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">🧮 Scenario Simulator</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Forecast monthly allowance based on hypothetical performance scenarios
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetAll}>
          <RotateCcw className="w-4 h-4 mr-2" />
          Reset
        </Button>
      </div>

      {/* Preset Scenarios */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Quick Presets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => loadPreset('high')}>
              <TrendingUp className="w-4 h-4 mr-2" />
              High Performer
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadPreset('average')}>
              <Minus className="w-4 h-4 mr-2" />
              Average Performer
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadPreset('low')}>
              <TrendingDown className="w-4 h-4 mr-2" />
              Below Average
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadPreset('mixed')}>
              <Calculator className="w-4 h-4 mr-2" />
              Mixed Scenario
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Position Template</Label>
            <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
              <SelectTrigger>
                <SelectValue placeholder="Select position template" />
              </SelectTrigger>
              <SelectContent>
                {templates?.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    {template.position} - RM {template.base_allowance}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!selectedTemplateId && (
              <p className="text-xs text-muted-foreground mt-1">
                Select a position template to start simulation
              </p>
            )}
          </div>

          {selectedTemplateId && (
            <div>
              <Label>Contribution Weight: {contributionWeight}%</Label>
              <Slider
                value={[contributionWeight]}
                onValueChange={(value) => setContributionWeight(value[0])}
                min={0}
                max={100}
                step={5}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Simulates multi-assignee scenarios where you contribute {contributionWeight}% of total remarks
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedTemplateId && (
        <>
          {/* Task Distribution Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tasks by Difficulty */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Tasks by Difficulty</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs">🟢 Easy Tasks</Label>
                  <Input
                    type="number"
                    value={tasksByDifficulty.easy}
                    onChange={(e) => setTasksByDifficulty({ ...tasksByDifficulty, easy: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">🟡 Moderate Tasks</Label>
                  <Input
                    type="number"
                    value={tasksByDifficulty.moderate}
                    onChange={(e) => setTasksByDifficulty({ ...tasksByDifficulty, moderate: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">🟠 Hard Tasks</Label>
                  <Input
                    type="number"
                    value={tasksByDifficulty.hard}
                    onChange={(e) => setTasksByDifficulty({ ...tasksByDifficulty, hard: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">🔴 Very Hard Tasks</Label>
                  <Input
                    type="number"
                    value={tasksByDifficulty.veryHard}
                    onChange={(e) => setTasksByDifficulty({ ...tasksByDifficulty, veryHard: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Tasks by Priority */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Tasks by Priority</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs">Low Priority</Label>
                  <Input
                    type="number"
                    value={tasksByPriority.low}
                    onChange={(e) => setTasksByPriority({ ...tasksByPriority, low: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">Medium Priority</Label>
                  <Input
                    type="number"
                    value={tasksByPriority.medium}
                    onChange={(e) => setTasksByPriority({ ...tasksByPriority, medium: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">High Priority</Label>
                  <Input
                    type="number"
                    value={tasksByPriority.high}
                    onChange={(e) => setTasksByPriority({ ...tasksByPriority, high: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Completion Timing */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Completion Timing</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs">Early Completions</Label>
                  <Input
                    type="number"
                    value={completionTiming.early}
                    onChange={(e) => setCompletionTiming({ ...completionTiming, early: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">Avg Days Early: {avgDaysEarly} days</Label>
                  <Slider
                    value={[avgDaysEarly]}
                    onValueChange={(value) => setAvgDaysEarly(value[0])}
                    min={1}
                    max={10}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label className="text-xs">On-Time Completions</Label>
                  <Input
                    type="number"
                    value={completionTiming.onTime}
                    onChange={(e) => setCompletionTiming({ ...completionTiming, onTime: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">Late Completions</Label>
                  <Input
                    type="number"
                    value={completionTiming.late}
                    onChange={(e) => setCompletionTiming({ ...completionTiming, late: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">Avg Hours Late: {avgHoursLate}h</Label>
                  <Slider
                    value={[avgHoursLate]}
                    onValueChange={(value) => setAvgHoursLate(value[0])}
                    min={0}
                    max={120}
                    step={6}
                    className="mt-2"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Urgency Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Urgency Distribution (Short Notice)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs">&lt; 24h Notice</Label>
                  <Input
                    type="number"
                    value={tasksByUrgency.under24h}
                    onChange={(e) => setTasksByUrgency({ ...tasksByUrgency, under24h: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">24-48h Notice</Label>
                  <Input
                    type="number"
                    value={tasksByUrgency.h24to48}
                    onChange={(e) => setTasksByUrgency({ ...tasksByUrgency, h24to48: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">48-72h Notice</Label>
                  <Input
                    type="number"
                    value={tasksByUrgency.h48to72}
                    onChange={(e) => setTasksByUrgency({ ...tasksByUrgency, h48to72: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">3-7 Days Notice</Label>
                  <Input
                    type="number"
                    value={tasksByUrgency.d3to7}
                    onChange={(e) => setTasksByUrgency({ ...tasksByUrgency, d3to7: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
                <div>
                  <Label className="text-xs">&gt; 7 Days Notice</Label>
                  <Input
                    type="number"
                    value={tasksByUrgency.over7d}
                    onChange={(e) => setTasksByUrgency({ ...tasksByUrgency, over7d: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results Display */}
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="w-5 h-5" />
                Forecasted Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground">Total Tasks</p>
                  <p className="text-2xl font-bold">{results.totalTasks}</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground">On-Time Rate</p>
                  <p className="text-2xl font-bold">{results.ontimeRate.toFixed(1)}%</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground">Final Score</p>
                  <p className="text-2xl font-bold">{results.finalScorePercent.toFixed(1)}%</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground">Estimated Allowance</p>
                  <p className="text-2xl font-bold text-primary">RM {results.allowanceEarned.toFixed(2)}</p>
                </div>
              </div>

              {/* Detailed Breakdown */}
              <Collapsible open={isBreakdownOpen} onOpenChange={setIsBreakdownOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <ChevronDown className={`w-4 h-4 mr-2 transition-transform ${isBreakdownOpen ? 'rotate-180' : ''}`} />
                    {isBreakdownOpen ? 'Hide' : 'Show'} Detailed Breakdown
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 mt-4">
                  <div className="space-y-2 border rounded-lg p-4">
                    <h3 className="font-semibold text-sm">Step 1: Base Points</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">🟢 Easy ({tasksByDifficulty.easy} × {selectedTemplate?.easy_base_points}):</span>
                        <span className="font-medium">{tasksByDifficulty.easy * (selectedTemplate?.easy_base_points || 5)} pts</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">🟡 Moderate ({tasksByDifficulty.moderate} × {selectedTemplate?.moderate_base_points}):</span>
                        <span className="font-medium">{tasksByDifficulty.moderate * (selectedTemplate?.moderate_base_points || 10)} pts</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">🟠 Hard ({tasksByDifficulty.hard} × {selectedTemplate?.hard_base_points}):</span>
                        <span className="font-medium">{tasksByDifficulty.hard * (selectedTemplate?.hard_base_points || 15)} pts</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">🔴 Very Hard ({tasksByDifficulty.veryHard} × {selectedTemplate?.very_hard_base_points}):</span>
                        <span className="font-medium">{tasksByDifficulty.veryHard * (selectedTemplate?.very_hard_base_points || 20)} pts</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t flex justify-between font-semibold">
                      <span>Total Base Points:</span>
                      <span>{results.totalBasePoints.toFixed(2)} pts</span>
                    </div>
                  </div>

                  <div className="space-y-2 border rounded-lg p-4">
                    <h3 className="font-semibold text-sm">Step 2: Additive Bonuses</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">+ Priority Bonus:</span>
                        <Badge variant="secondary">+{results.priorityBonus.toFixed(2)} pts</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">+ Difficulty Bonus:</span>
                        <Badge variant="secondary">+{results.difficultyBonus.toFixed(2)} pts</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">+ Urgency Bonus:</span>
                        <Badge variant="secondary">+{results.urgencyBonus.toFixed(2)} pts</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">+ Early Completion Bonus:</span>
                        <Badge variant="secondary">+{results.earlyBonus.toFixed(2)} pts</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">- Late Penalty:</span>
                        <Badge variant="destructive">-{results.latePenalty.toFixed(2)} pts</Badge>
                      </div>
                    </div>
                    <div className="pt-2 border-t flex justify-between font-semibold">
                      <span>Raw Score:</span>
                      <span>{results.rawScore.toFixed(2)} pts</span>
                    </div>
                  </div>

                  <div className="space-y-2 border rounded-lg p-4">
                    <h3 className="font-semibold text-sm">Step 3: On-Time Rate Factor</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">On-Time Tasks:</span>
                        <span className="font-medium">{completionTiming.early + completionTiming.onTime} / {results.totalTasks}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">On-Time Rate:</span>
                        <span className="font-medium">{results.ontimeRate.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Rate Factor:</span>
                        <Badge>{results.ontimeRateFactor.toFixed(2)}x</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 border rounded-lg p-4">
                    <h3 className="font-semibold text-sm">Step 4: Contribution Adjustment</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Contribution Weight:</span>
                        <span className="font-medium">{contributionWeight}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Score After Contribution:</span>
                        <span className="font-medium">{results.rawScore * results.ontimeRateFactor * (contributionWeight / 100)} pts</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 border-2 border-primary rounded-lg p-4 bg-primary/5">
                    <h3 className="font-semibold text-sm">Final Calculation</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Final Score:</span>
                        <span className="font-semibold">{results.finalScore.toFixed(2)} pts</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Final Score %:</span>
                        <span className="font-semibold">{results.finalScorePercent.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Base Allowance:</span>
                        <span className="font-semibold">RM {selectedTemplate?.base_allowance || 500}</span>
                      </div>
                      <div className="pt-2 border-t flex justify-between text-lg font-bold text-primary">
                        <span>Estimated Allowance:</span>
                        <span>RM {results.allowanceEarned.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
