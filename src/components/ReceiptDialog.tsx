import { useEffect, useState } from "react";
import { FileText, Loader2, Receipt } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  path: string | null;
  title: string;
  subtitle?: string;
}

export function ReceiptDialog({ path, title, subtitle }: Props) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !path) return;
    let cancelled = false;
    setUrl(null);
    setError(null);
    supabase.storage
      .from("receipts")
      .createSignedUrl(path, 60 * 60)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) setError("Nota tidak dapat dimuat.");
        else setUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [open, path]);

  if (!path) {
    return <span className="text-xs text-muted-foreground">Tidak ada nota</span>;
  }

  const isPdf = path.toLowerCase().endsWith(".pdf");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary" className="rounded-full">
          <Receipt className="size-4" />
          Lihat Nota
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">{title}</DialogTitle>
          {subtitle && <DialogDescription>{subtitle}</DialogDescription>}
        </DialogHeader>
        <div className="flex min-h-64 items-center justify-center overflow-auto rounded-xl bg-muted">
          {error ? (
            <p className="p-6 text-sm text-muted-foreground">{error}</p>
          ) : !url ? (
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          ) : isPdf ? (
            <iframe src={url} title="Nota" className="h-[70vh] w-full rounded-xl" />
          ) : (
            <img src={url} alt={`Nota ${title}`} className="max-h-[70vh] w-auto rounded-xl object-contain" />
          )}
        </div>
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 self-end text-sm text-primary underline-offset-4 hover:underline"
          >
            <FileText className="size-4" /> Buka di tab baru
          </a>
        )}
      </DialogContent>
    </Dialog>
  );
}
