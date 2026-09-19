import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Loader2, Paperclip, Pencil, Plus, ShieldAlert, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { ReceiptDialog } from "@/components/ReceiptDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatRupiah, todayIso } from "@/lib/format";
import { transactionsQueryOptions, type Transaction } from "@/lib/transactions.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Kelola Pemasukan & Pengeluaran — Kas Kelas" },
      { name: "description", content: "Halaman admin guru kelas untuk mencatat pemasukan, pengeluaran, dan mengunggah nota." },
      { property: "og:title", content: "Kelola Pemasukan & Pengeluaran — Kas Kelas" },
      { property: "og:description", content: "Halaman admin guru kelas untuk mencatat kas kelas." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type TxType = Transaction["type"];

interface FormState {
  id: string | null;
  type: TxType;
  date: string;
  description: string;
  amount: string;
  receiptPath: string | null;
  file: File | null;
  removeReceipt: boolean;
}

const emptyForm = (): FormState => ({
  id: null,
  type: "income",
  date: todayIso(),
  description: "",
  amount: "",
  receiptPath: null,
  file: null,
  removeReceipt: false,
});

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const queryClient = useQueryClient();
  const { data: transactions = [] } = useQuery(transactionsQueryOptions);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function startEdit(t: Transaction) {
    setForm({
      id: t.id,
      type: t.type,
      date: t.date,
      description: t.description,
      amount: String(t.amount),
      receiptPath: t.receipt_path,
      file: null,
      removeReceipt: false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const amount = Number(form.amount.replace(/[^\d]/g, ""));
    if (!form.description.trim()) {
      toast.error("Keterangan wajib diisi.");
      return;
    }
    if (!amount || amount <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }

    setSaving(true);
    try {
      let receiptPath = form.removeReceipt ? null : form.receiptPath;

      if (form.file) {
        const ext = form.file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${form.date.slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("receipts").upload(path, form.file, {
          contentType: form.file.type || "application/octet-stream",
        });
        if (upErr) throw new Error(`Gagal mengunggah nota: ${upErr.message}`);
        receiptPath = path;
      }

      const oldPath = form.receiptPath;
      const payload = {
        type: form.type,
        date: form.date,
        description: form.description.trim(),
        amount,
        receipt_path: receiptPath,
      };

      if (form.id) {
        const { error } = await supabase.from("transactions").update(payload).eq("id", form.id);
        if (error) throw error;
        toast.success("Transaksi diperbarui.");
      } else {
        const { error } = await supabase.from("transactions").insert({ ...payload, created_by: user.id });
        if (error) throw error;
        toast.success("Transaksi ditambahkan.");
      }

      if (oldPath && oldPath !== receiptPath) {
        await supabase.storage.from("receipts").remove([oldPath]);
      }

      setForm(emptyForm());
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(t: Transaction) {
    const { error } = await supabase.from("transactions").delete().eq("id", t.id);
    if (error) {
      toast.error(`Gagal menghapus: ${error.message}`);
      return;
    }
    if (t.receipt_path) await supabase.storage.from("receipts").remove([t.receipt_path]);
    toast.success("Transaksi dihapus.");
    if (form.id === t.id) setForm(emptyForm());
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <div className="flex justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="mx-auto max-w-md px-4 py-16 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-expense-soft text-expense">
            <ShieldAlert className="size-7" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold">Akun ini tidak terdaftar sebagai admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Anda masuk sebagai <b>{user?.email}</b>. Hanya guru kelas yang terdaftar yang dapat
            mencatat pemasukan dan pengeluaran.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link to="/">
              <ArrowLeft className="size-4" /> Kembali ke Dashboard
            </Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <section className="mb-6">
          <h1 className="text-2xl font-semibold sm:text-3xl">Pemasukan & Pengeluaran</h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Catat transaksi kas kelas dan unggah bukti nota. Semua perubahan langsung tampil di dashboard.
          </p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <Card className="h-fit rounded-3xl border-border/70 shadow-soft lg:sticky lg:top-20">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-display text-lg">
                {form.id ? "Ubah Transaksi" : "Tambah Transaksi"}
              </CardTitle>
              {form.id && (
                <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setForm(emptyForm())}>
                  <X className="size-4" /> Batal
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
                  {(["income", "expense"] as TxType[]).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => set("type", t)}
                      className={cn(
                        "rounded-xl py-2 text-sm font-semibold transition-colors",
                        form.type === t
                          ? t === "income"
                            ? "bg-income text-income-foreground shadow-soft"
                            : "bg-expense text-expense-foreground shadow-soft"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t === "income" ? "Pemasukan" : "Pengeluaran"}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="date">Tanggal</Label>
                  <Input id="date" type="date" required value={form.date} onChange={(e) => set("date", e.target.value)} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description">Keterangan</Label>
                  <Textarea
                    id="description"
                    rows={2}
                    placeholder={form.type === "income" ? "Iuran kas minggu ke-3" : "Beli spidol & penghapus"}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="amount">Jumlah (Rp)</Label>
                  <Input
                    id="amount"
                    inputMode="numeric"
                    placeholder="50000"
                    value={form.amount ? Number(form.amount.replace(/[^\d]/g, "") || 0).toLocaleString("id-ID") : ""}
                    onChange={(e) => set("amount", e.target.value.replace(/[^\d]/g, ""))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="receipt">Nota (foto atau PDF, opsional)</Label>
                  {form.receiptPath && !form.removeReceipt && !form.file ? (
                    <div className="flex items-center justify-between rounded-xl border bg-muted/50 px-3 py-2 text-sm">
                      <span className="flex items-center gap-1.5 truncate text-muted-foreground">
                        <Paperclip className="size-4" /> Nota tersimpan
                      </span>
                      <Button type="button" size="sm" variant="ghost" onClick={() => set("removeReceipt", true)}>
                        Hapus
                      </Button>
                    </div>
                  ) : null}
                  <Input
                    id="receipt"
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => set("file", e.target.files?.[0] ?? null)}
                  />
                  <p className="text-xs text-muted-foreground">Maks. 10 MB.</p>
                </div>

                <Button type="submit" size="lg" disabled={saving} className="w-full rounded-full">
                  {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  {form.id ? "Simpan Perubahan" : "Tambah Transaksi"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/70 shadow-soft">
            <CardHeader>
              <CardTitle className="font-display text-lg">Daftar Transaksi ({transactions.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">Belum ada transaksi. Tambahkan lewat form.</p>
              ) : (
                <ul className="divide-y">
                  {transactions.map((t) => (
                    <li key={t.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            className={cn(
                              "rounded-full border-0",
                              t.type === "income" ? "bg-income-soft text-accent-foreground" : "bg-expense-soft text-expense",
                            )}
                          >
                            {t.type === "income" ? "Pemasukan" : "Pengeluaran"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{formatDate(t.date)}</span>
                        </div>
                        <p className="mt-1 truncate font-medium">{t.description}</p>
                        <p className={cn("font-bold", t.type === "income" ? "text-income" : "text-expense")}>
                          {formatRupiah(Number(t.amount))}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <ReceiptDialog path={t.receipt_path} title={t.description} subtitle={formatDate(t.date)} />
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => startEdit(t)}>
                          <Pencil className="size-4" /> Ubah
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="outline" className="rounded-full text-destructive hover:text-destructive">
                              <Trash2 className="size-4" /> Hapus
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Hapus transaksi ini?</AlertDialogTitle>
                              <AlertDialogDescription>
                                "{t.description}" sebesar {formatRupiah(Number(t.amount))} akan dihapus permanen beserta notanya.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Batal</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(t)}>Hapus</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
