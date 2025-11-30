import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

interface PerformanceHistoryChartProps {
  data: Array<{
    year: number;
    month: number;
    final_score: number;
    allowance_earned: number;
  }>;
}

export const PerformanceHistoryChart = ({ data }: PerformanceHistoryChartProps) => {
  if (!data || data.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">📈 Performance Trend</h3>
        <div className="text-center text-muted-foreground py-8">
          No historical performance data available yet.
        </div>
      </Card>
    );
  }

  const chartData = data.map(item => ({
    month: format(new Date(item.year, item.month - 1), "MMM yy"),
    score: Math.round(item.final_score * 10) / 10,
    allowance: Math.round(item.allowance_earned * 100) / 100,
  }));

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">📈 Performance Trend (Last 12 Months)</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="month" 
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            yAxisId="left"
            stroke="hsl(var(--primary))"
            style={{ fontSize: '12px' }}
            label={{ value: 'Score (%)', angle: -90, position: 'insideLeft', style: { fill: 'hsl(var(--primary))' } }}
          />
          <YAxis 
            yAxisId="right" 
            orientation="right"
            stroke="hsl(var(--chart-2))"
            style={{ fontSize: '12px' }}
            label={{ value: 'Allowance (RM)', angle: 90, position: 'insideRight', style: { fill: 'hsl(var(--chart-2))' } }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'hsl(var(--card))', 
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px'
            }}
            formatter={(value: number, name: string) => {
              if (name === 'score') return [`${value}%`, 'Performance Score'];
              if (name === 'allowance') return [`RM ${value.toFixed(2)}`, 'Allowance Earned'];
              return [value, name];
            }}
          />
          <Legend 
            wrapperStyle={{ fontSize: '12px' }}
            formatter={(value) => {
              if (value === 'score') return 'Performance Score (%)';
              if (value === 'allowance') return 'Allowance Earned (RM)';
              return value;
            }}
          />
          <Line 
            yAxisId="left"
            type="monotone" 
            dataKey="score" 
            stroke="hsl(var(--primary))" 
            strokeWidth={2}
            dot={{ fill: 'hsl(var(--primary))', r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line 
            yAxisId="right"
            type="monotone" 
            dataKey="allowance" 
            stroke="hsl(var(--chart-2))" 
            strokeWidth={2}
            dot={{ fill: 'hsl(var(--chart-2))', r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
};