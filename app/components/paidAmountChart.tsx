// components/PaidAmountChart.tsx
"use client";

import React, { useMemo, useState } from "react";
import { parseISO, getYear, getMonth, getDate, getDaysInMonth } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

type InvoiceItem = {
  itemDate: string;    // e.g. "2025-05-13"
  paidamount: string;  // e.g. "500"
};

type Invoice = {
  items: InvoiceItem[];
};

interface PaidAmountChartProps {
  invoices: Invoice[];
}

const MONTHS = [
  { label: "All", value: -1 },
  { label: "Jan", value: 0 },
  { label: "Feb", value: 1 },
  { label: "Mar", value: 2 },
  { label: "Apr", value: 3 },
  { label: "May", value: 4 },
  { label: "Jun", value: 5 },
  { label: "Jul", value: 6 },
  { label: "Aug", value: 7 },
  { label: "Sep", value: 8 },
  { label: "Oct", value: 9 },
  { label: "Nov", value: 10 },
  { label: "Dec", value: 11 },
];

export default function PaidAmountChart({ invoices }: PaidAmountChartProps) {
  const [monthFilter, setMonthFilter] = useState<number>(-1);

  // Flatten and parse all items
  const items = useMemo(
    () =>
      invoices.flatMap((inv) =>
        inv.items
          .map((it) => {
            if (!it.itemDate || isNaN(Date.parse(it.itemDate))) return null;
            const date = parseISO(it.itemDate);
            const paid = Number(it.paidamount);
            return { date, paid: isNaN(paid) ? 0 : paid };
          })
          .filter((x): x is { date: Date; paid: number } => x !== null)
      ),
    [invoices]
  );

  // Total revenue (all time)
  const totalRevenue = useMemo(
    () => items.reduce((sum, { paid }) => sum + paid, 0),
    [items]
  );

  // Total revenue for the current year
  const currentYear = new Date().getFullYear();
  const yearlyRevenue = useMemo(
    () =>
      items
        .filter(({ date }) => getYear(date) === currentYear)
        .reduce((sum, { paid }) => sum + paid, 0),
    [items, currentYear]
  );

  // When all months selected, aggregate by month across all years
  const monthlyData = useMemo(() => {
    const sums = Array(12).fill(0);
    items.forEach(({ date, paid }) => {
      sums[getMonth(date)] += paid;
    });
    return sums.map((total, idx) => ({
      label: MONTHS[idx + 1].label,
      value: total,
    }));
  }, [items]);

  // When a specific month is selected, aggregate by day within that month
  const dailyData = useMemo(() => {
    if (monthFilter < 0) return [];
    // pick a representative year (currentYear)
    const daysInThisMonth = getDaysInMonth(new Date(currentYear, monthFilter));
    const sums = Array(daysInThisMonth).fill(0);
    items.forEach(({ date, paid }) => {
      if (getMonth(date) === monthFilter && getYear(date) === currentYear) {
        sums[getDate(date) - 1] += paid;
      }
    });
    return sums.map((total, idx) => ({
      label: String(idx + 1),
      value: total,
    }));
  }, [items, monthFilter, currentYear]);

  // Total for the selected month
  const monthlyRevenue = useMemo(
    () => (monthFilter >= 0 ? dailyData.reduce((sum, d) => sum + d.value, 0) : 0),
    [dailyData, monthFilter]
  );

  const dataToPlot = monthFilter < 0 ? monthlyData : dailyData;

  return (
    <div className="p-6 bg-white rounded shadow space-y-6">
      {/* Revenue Summaries */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Total Revenue</p>
          <p className="mt-1 text-2xl font-semibold">₹{totalRevenue.toLocaleString()}</p>
        </div>
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">{currentYear} Revenue</p>
          <p className="mt-1 text-2xl font-semibold">₹{yearlyRevenue.toLocaleString()}</p>
        </div>
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">
            {monthFilter < 0
              ? "Monthly View"
              : `${MONTHS[monthFilter + 1].label} ${currentYear}`}
          </p>
          <p className="mt-1 text-2xl font-semibold">₹{monthlyRevenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Month Filter */}
      <div className="flex items-center gap-2">
        <label htmlFor="month" className="font-medium">View by:</label>
        <select
          id="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(Number(e.target.value))}
          className="border rounded px-3 py-2"
        >
          {MONTHS.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      {/* Line Chart */}
      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={dataToPlot}
          margin={{ top: 20, right: 20, bottom: 20, left: 0 }}
        >
          <CartesianGrid stroke="#eee" strokeDasharray="5 5" />
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip formatter={(val: number) => `₹${val.toLocaleString()}`} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#1f77b4"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
