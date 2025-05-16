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
          return {
            date,
            paid: isNaN(paid) ? 0 : paid,
          };
        })
        .filter((x): x is { date: Date; paid: number } => x !== null)
    ),
  [invoices]
);

  // When monthFilter === -1, aggregate by month across all years
  const monthlyData = useMemo(() => {
    // sum paid per month index 0–11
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
    // find any year present to get daysInMonth; we can default to current year
    const year = items.length ? getYear(items[0].date) : new Date().getFullYear();
    const daysInThisMonth = getDaysInMonth(new Date(year, monthFilter));
    const sums = Array(daysInThisMonth).fill(0);
    items.forEach(({ date, paid }) => {
      if (getMonth(date) === monthFilter) {
        sums[getDate(date) - 1] += paid;
      }
    });
    return sums.map((total, idx) => ({
      label: String(idx + 1),
      value: total,
    }));
  }, [items, monthFilter]);

  const dataToPlot = monthFilter < 0 ? monthlyData : dailyData;

  return (
    <div className="p-4 bg-white rounded shadow space-y-4">
      <div className="flex items-center gap-2">
        <label htmlFor="month" className="font-medium">Revenue Generated for : </label>
        <select
          id="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(Number(e.target.value))}
          className="border rounded px-2 py-1"
        >
          {MONTHS.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={dataToPlot} margin={{ top: 20, bottom: 20, left: 10, right: 10 }}>
          <CartesianGrid stroke="#eee" />
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip formatter={(val: number) => `₹${val.toLocaleString()}`} />
          <Line type="monotone" dataKey="value" stroke="#1f77b4" strokeWidth={2} dot />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
