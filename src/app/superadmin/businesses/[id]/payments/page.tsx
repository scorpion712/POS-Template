import Link from "next/link";
import { ArrowLeft, ChevronLeft, History } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { requireSuperAdminPage } from "@/lib/superadmin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatPaymentAmount,
  formatPaymentDateTime,
  formatPaymentEndDate,
} from "@/lib/payment-format";
import type { BusinessPaymentRecord } from "@/types/payments";

type ApiBusiness = {
  id: string;
  name: string;
  slug: string;
  account_status: string;
  plan_name: string | null;
  payment_ends_at?: string | null;
};

interface BusinessPaymentsPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ from?: string }>;
}

export default async function BusinessPaymentsPage({
  params,
  searchParams,
}: BusinessPaymentsPageProps) {
  await requireSuperAdminPage();
  const { id } = await params;
  const { from } = (await searchParams) ?? {};
  const backHref =
    from === "admins"
      ? `/superadmin/businesses?open=${encodeURIComponent(id)}`
      : "/superadmin/businesses";

  let business: ApiBusiness | null = null;
  let payments: BusinessPaymentRecord[] = [];
  let error: string | null = null;

  try {
    [business, payments] = await Promise.all([
      apiFetch<ApiBusiness>(`/admin/businesses/${encodeURIComponent(id)}`),
      apiFetch<BusinessPaymentRecord[]>(
        `/admin/businesses/${encodeURIComponent(id)}/payments`,
      ),
    ]);
  } catch (cause) {
    console.error("Unable to load business payments", {
      phase: "api",
      name: cause instanceof Error ? cause.name : "UnknownError",
    });
    error = "No se pudo cargar el historial de pagos.";
  }

  if (error || !business) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline">
          <Link href={backHref}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Negocios
          </Link>
        </Button>
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error || "Negocio no encontrado."}
        </p>
      </div>
    );
  }

  const statusClass =
    business.account_status === "ACTIVO"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
      : business.account_status === "MOROSO"
        ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300"
        : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" title="Volver">
            <Link href={backHref}>
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <History className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Pagos del negocio
            </p>
            <h1 className="text-2xl font-black tracking-tight">Historial de pagos</h1>
            <p className="text-sm text-muted-foreground">
              {business.name}
              {business.slug ? ` · ${business.slug}` : ""}
            </p>
          </div>
        </div>
        <Badge variant="outline" className={statusClass}>
          {business.account_status}
        </Badge>
      </header>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-primary" />
                Pagos registrados
              </CardTitle>
              <CardDescription>
                {payments.length === 0
                  ? "Este negocio todavía no tiene pagos registrados."
                  : `${payments.length} pago${payments.length === 1 ? "" : "s"} registrado${payments.length === 1 ? "" : "s"}.`}
              </CardDescription>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>Plan actual: <span className="font-semibold text-foreground">{business.plan_name || "Fallback"}</span></p>
              <p>
                Vigente hasta:{" "}
                <span className="font-semibold text-foreground">
                  {business.payment_ends_at
                    ? formatPaymentEndDate(business.payment_ends_at)
                    : "Sin fecha de fin"}
                </span>
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha de pago</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Vigente hasta</TableHead>
                <TableHead>Detalle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    No hay pagos registrados para este negocio.
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="text-sm">
                      {formatPaymentDateTime(payment.paid_at)}
                    </TableCell>
                    <TableCell className="text-right text-sm font-semibold tabular-nums">
                      {formatPaymentAmount(payment.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300">
                        {payment.plan_name || "Sin plan"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {payment.period_end ? formatPaymentEndDate(payment.period_end) : "—"}
                    </TableCell>
                    <TableCell className="max-w-[320px] text-xs text-muted-foreground">
                      {[payment.method, payment.reference, payment.notes].filter(Boolean).join(" · ") || "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
