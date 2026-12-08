"use client"

// @dthu/ui 0.2.0 · block-dashboard (powered by @dthu/ui chart / Recharts)
import * as React from "react"
import { cn } from "@/lib/utils"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  Recharts,
  chartColor,
  type ChartConfig,
} from "@/components/ui/chart"
import { bdTokens } from "./tokens"

export type LineChartTone = "primary" | "warning" | "success" | "destructive"
export interface LineChartSeries {
  id: string
  label: string
  values: number[]
  tone?: LineChartTone
}
export interface LineChartProps {
  labels: string[]
  series: LineChartSeries[]
  /** Y axis tick values; optional, Recharts computes nice ticks automatically when omitted. */
  yTicks?: number[]
  /** Chart height in pixels. */
  height?: number
  /** Accessible description of the chart. */
  ariaLabel?: string
  tableToggleLabel?: string
  chartToggleLabel?: string
  firstColumnLabel?: string
  className?: string
}

const toneColor: Record<LineChartTone, string> = {
  primary: "var(--chart-1)",
  warning: "var(--chart-2)",
  success: "var(--chart-3)",
  destructive: "var(--chart-5)",
}

export function LineChart({
  labels,
  series,
  yTicks,
  height = 240,
  ariaLabel = "Biểu đồ đường",
  tableToggleLabel = "Xem dạng bảng",
  chartToggleLabel = "Ẩn dạng bảng",
  firstColumnLabel = "Tháng",
  className,
}: LineChartProps) {
  const [asTable, setAsTable] = React.useState(false)
  const tableId = React.useId()

  const chartConfig = React.useMemo<ChartConfig>(() => {
    const cfg: ChartConfig = {}
    series.forEach((s, index) => {
      cfg[s.id] = {
        label: s.label,
        color: s.tone ? toneColor[s.tone] : chartColor(index),
      }
    })
    return cfg
  }, [series])

  const chartData = React.useMemo(
    () =>
      labels.map((label, idx) => {
        const row: Record<string, string | number> = { label }
        for (const s of series) {
          row[s.id] = s.values[idx] ?? 0
        }
        return row
      }),
    [labels, series],
  )

  return (
    <div className={cn(bdTokens, "flex min-w-0 flex-col overflow-hidden text-[length:inherit]", className)}>
      <ChartContainer
        config={chartConfig}
        aria-label={ariaLabel}
        data={chartData}
        categoryKey="label"
        categoryLabel={firstColumnLabel}
        className="w-full min-w-0 overflow-hidden"
        style={{ height }}
      >
        <Recharts.LineChart
          data={chartData}
          margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
        >
          <Recharts.CartesianGrid vertical={false} strokeDasharray="3 3" />
          <Recharts.XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <Recharts.YAxis
            width={32}
            tickLine={false}
            axisLine={false}
            tickMargin={6}
            allowDecimals={false}
            ticks={yTicks}
          />
          <ChartTooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={<ChartTooltipContent indicator="dot" />}
          />
          <ChartLegend
            verticalAlign="top"
            wrapperStyle={{ left: 0, right: 0, width: "100%", maxWidth: "100%" }}
            content={<ChartLegendContent className="justify-start pb-3" />}
          />
          {series.map((s) => (
            <Recharts.Line
              key={s.id}
              type="monotone"
              dataKey={s.id}
              stroke={`var(--color-${s.id})`}
              strokeWidth={2.5}
              dot={{ r: 3.5, strokeWidth: 2, fill: "var(--card)" }}
              activeDot={{ r: 5.5, strokeWidth: 2 }}
            />
          ))}
        </Recharts.LineChart>
      </ChartContainer>

      <div className="mt-3">
        <button
          type="button"
          aria-expanded={asTable}
          aria-controls={tableId}
          onClick={() => setAsTable((v) => !v)}
          className="flex w-full cursor-pointer items-center gap-1.5 rounded border-0 bg-transparent p-0 text-small font-semibold text-(--bd-s1) outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden
            className={cn(
              "mr-[3px] size-0 border-y-[4px] border-l-[7px] border-y-transparent border-l-current transition-transform",
              asTable && "rotate-90",
            )}
          />
          {asTable ? chartToggleLabel : tableToggleLabel}
        </button>
        {asTable && (
          <table
            id={tableId}
            aria-label={ariaLabel}
            className="mt-2.5 w-full border-collapse text-left text-small"
          >
            <thead>
              <tr>
                <th
                  scope="col"
                  className="border-b border-(--bd-ke) px-2.5 py-1.5 text-caption font-semibold tracking-[0.08em] text-(--bd-chu-3) uppercase"
                >
                  {firstColumnLabel}
                </th>
                {series.map((s) => (
                  <th
                    scope="col"
                    key={s.id}
                    className="border-b border-(--bd-ke) px-2.5 py-1.5 text-caption font-semibold tracking-[0.08em] text-(--bd-chu-3) uppercase"
                  >
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((l, i) => (
                <tr key={l + i}>
                  <th
                    scope="row"
                    className="border-b border-(--bd-ke) px-2.5 py-1.5 font-normal"
                  >
                    {l}
                  </th>
                  {series.map((s) => (
                    <td
                      key={s.id}
                      className="border-b border-(--bd-ke) px-2.5 py-1.5 text-right font-mono tabular-nums"
                    >
                      {s.values[i] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
