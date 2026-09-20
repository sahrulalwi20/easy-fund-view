import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppHeader } from "@/components/AppHeader";
import { ReceiptDialog } from "@/components/ReceiptDialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatMonth, formatRupiah } from "@/lib/format";
import { transactionsQueryOptions, type Transaction } from "@/lib/transactions.functions";
import { cn } from "@/lib/utils";

const TITLE = "Kas Kelas — Laporan Keuangan Transparan";
const DESC =
  "Lihat saldo, pemasukan, pengeluaran, dan bukti nota kas kelas secara terbuka. Bisa diakses murid dan wali murid tanpa login.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(transactionsQueryOptions),
  component: Dashboard,
});

function Dashboard() {
  const { data: transactions } = useSuspenseQuery(transactionsQueryOptions);
  const [month, setMonth] = useState("all");
  const [type, setType] = useState("all");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (t.type === "income") income += Number(t.amount);
      else expense += Number(t.amount);
    }
    return { income, expense, balance: income - expense };
  }, [transactions]);

  const months = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.date.slice(0, 7)))).sort().reverse(),
    [transactions],
  );

  const chartData = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const t of transactions) {
      const k = t.date.slice(0, 7);
      const row = map.get(k) ?? { income: 0, expense: 0 };
      row[t.type] += Number(t.amount);
      map.set(k, row);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([k, v]) => ({
        label: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(
          new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1),
        ),
        Pemasukan: v.income,
        Pengeluaran: v.expense,
      }));
  }, [transactions]);

  // Running balance computed oldest-first over all rows, then filtered.
  const rows = useMemo(() => {
    const asc = [...transactions].reverse();
    let bal = 0;
    const withBalance = asc.map((t) => {
      bal += t.type === "income" ? Number(t.amount) : -Number(t.amount);
      return { ...t, balance: bal };
    });
    return withBalance
      .reverse()
      .filter((t) => month === "all" || t.date.startsWith(month))
      .filter((t) => type === "all" || t.type === type);
  }, [transactions, month, type]);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <section className="mb-6">
          <h1 className="text-2xl font-semibold sm:text-3xl">Laporan Kas Kelas 5B</h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Laporan Kas untuk kelas 5B, Pencatatan Pemasukan dan Pengeluaran
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Saldo Saat Ini"
            value={totals.balance}
            icon={<Wallet className="size-5" />}
            tone="primary"
          />
          <SummaryCard
            label="Total Pemasukan"
            value={totals.income}
            icon={<ArrowDownRight className="size-5" />}
            tone="income"
          />
          <SummaryCard
            label="Total Pengeluaran"
            value={totals.expense}
            icon={<ArrowUpRight className="size-5" />}
            tone="expense"
          />
        </section>

        {chartData.length > 0 && (
          <Card className="mt-6 rounded-3xl border-border/70 shadow-soft">
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-lg">Pemasukan vs Pengeluaran per Bulan</CardTitle>
            </CardHeader>
            <CardContent className="h-64 pl-0">
              {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={4}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={56}
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v))}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--muted)" }}
                    formatter={(v: number) => formatRupiah(v)}
                    contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }}
                  />
                  <Bar dataKey="Pemasukan" fill="var(--income)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="Pengeluaran" fill="var(--expense)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="mt-6 rounded-3xl border-border/70 shadow-soft">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="font-display text-lg">Riwayat Transaksi</CardTitle>
            <div className="flex gap-2">
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-40 rounded-full" aria-label="Filter bulan">
                  <SelectValue placeholder="Semua bulan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua bulan</SelectItem>
                  {months.map((m) => (
                    <SelectItem key={m} value={m}>
                      {formatMonth(m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="w-36 rounded-full" aria-label="Filter jenis">
                  <SelectValue placeholder="Semua jenis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua jenis</SelectItem>
                  <SelectItem value="income">Pemasukan</SelectItem>
                  <SelectItem value="expense">Pengeluaran</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {rows.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Belum ada transaksi yang tercatat.
              </p>
            ) : (
              <>
                {/* Mobile: cards */}
                <ul className="space-y-3 md:hidden">
                  {rows.map((t) => (
                    <li key={t.id} className="rounded-2xl border bg-background p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{t.description}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(t.date)}</p>
                        </div>
                        <TypeBadge type={t.type} />
                      </div>
                      <div className="mt-3 flex items-end justify-between">
                        <div>
                          <p className={cn("text-lg font-bold", t.type === "income" ? "text-income" : "text-expense")}>
                            {t.type === "income" ? "+" : "−"}
                            {formatRupiah(Number(t.amount))}
                          </p>
                          <p className="text-xs text-muted-foreground">Saldo: {formatRupiah(t.balance)}</p>
                        </div>
                        <ReceiptDialog path={t.receipt_path} title={t.description} subtitle={formatDate(t.date)} />
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Desktop: table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Keterangan</TableHead>
                        <TableHead>Jenis</TableHead>
                        <TableHead className="text-right">Jumlah</TableHead>
                        <TableHead className="text-right">Saldo</TableHead>
                        <TableHead className="text-right">Nota</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(t.date)}</TableCell>
                          <TableCell className="font-medium">{t.description}</TableCell>
                          <TableCell><TypeBadge type={t.type} /></TableCell>
                          <TableCell className={cn("text-right font-semibold", t.type === "income" ? "text-income" : "text-expense")}>
                            {t.type === "income" ? "+" : "−"}
                            {formatRupiah(Number(t.amount))}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">{formatRupiah(t.balance)}</TableCell>
                          <TableCell className="text-right">
                            <ReceiptDialog path={t.receipt_path} title={t.description} subtitle={formatDate(t.date)} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function TypeBadge({ type }: { type: Transaction["type"] }) {
  return type === "income" ? (
    <Badge className="rounded-full border-0 bg-income-soft text-accent-foreground">Pemasukan</Badge>
  ) : (
    <Badge className="rounded-full border-0 bg-expense-soft text-expense">Pengeluaran</Badge>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: "primary" | "income" | "expense";
}) {
  return (
    <Card
      className={cn(
        "rounded-3xl border-0 shadow-soft",
        tone === "primary" && "bg-primary text-primary-foreground",
        tone === "income" && "bg-income-soft",
        tone === "expense" && "bg-expense-soft",
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className={cn("text-sm font-medium", tone === "primary" ? "opacity-90" : "text-muted-foreground")}>{label}</p>
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-full",
              tone === "primary" && "bg-primary-foreground/20",
              tone === "income" && "bg-income text-income-foreground",
              tone === "expense" && "bg-expense text-expense-foreground",
            )}
          >
            {icon}
          </span>
        </div>
        <p className="mt-3 font-display text-2xl font-semibold sm:text-3xl">{formatRupiah(value)}</p>
      </CardContent>
    </Card>
  );
}
