'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AuditResult, GridFilter } from '@/lib/types';

const PIE_COLORS = ['#dc2626', '#f59e0b', '#0ea5e9', '#10b981', '#8b5cf6', '#ec4899'];

type Props = {
  result: AuditResult;
  filter: GridFilter;
  onFilterChange: (filter: GridFilter) => void;
};

export function Charts({ result, filter, onFilterChange }: Props) {
  const columnData = result.perColumnErrors.slice(0, 8).map((c) => ({
    name: c.column.length > 14 ? c.column.slice(0, 12) + '…' : c.column,
    fullName: c.column,
    Errors: c.errors,
    Warnings: c.warnings,
  }));

  const categoryData = result.perCategory;

  const isColumnActive = (col: string) =>
    filter.kind === 'column' && filter.column === col;
  const isCategoryActive = (cat: string) =>
    filter.kind === 'category' && filter.category === cat;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3 border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Errors by Column — click bars to filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={columnData}
                margin={{ top: 10, right: 10, left: -10, bottom: 10 }}
                onClick={(e) => {
                  if (e && e.activeLabel) {
                    const item = columnData.find((c) => c.name === e.activeLabel);
                    if (item) {
                      onFilterChange(
                        isColumnActive(item.fullName)
                          ? { kind: 'none' }
                          : { kind: 'column', column: item.fullName }
                      );
                    }
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#71717a' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#71717a' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e5e7eb',
                    fontSize: 12,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  }}
                />
                <Bar
                  dataKey="Errors"
                  fill="#dc2626"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="Warnings"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2 border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Issue Categories — click to filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                  onClick={(data) => {
                    if (data && data.category) {
                      onFilterChange(
                        isCategoryActive(data.category)
                          ? { kind: 'none' }
                          : { kind: 'category', category: data.category }
                      );
                    }
                  }}
                >
                  {categoryData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={PIE_COLORS[i % PIE_COLORS.length]}
                      fillOpacity={isCategoryActive(entry.category) ? 1 : 0.7}
                      stroke={isCategoryActive(entry.category) ? '#18181b' : 'none'}
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e5e7eb',
                    fontSize: 12,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11 }}
                  iconType="circle"
                  iconSize={8}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
