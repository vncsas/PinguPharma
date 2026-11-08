import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Topbar } from "@/design-system/layout/Topbar";
import { Card } from "@/design-system/ui/GlassCard";
import { Button } from "@/design-system/ui/Button";
import { Input } from "@/design-system/ui/Input";
import { Table, TableShell, Td, Th, Tr } from "@/design-system/ui/Table";
import { Skeleton } from "@/design-system/ui/Skeleton";
import { portalApi, type ReservationView } from "@/features/portal/api";
import { CheckCircle2, Clock, Search } from "lucide-react";

const STATUS_TABS = [
  { key: "PENDING", label: "Pendentes" },
  { key: "FULFILLED", label: "Retiradas" },
  { key: "EXPIRED", label: "Expiradas" },
  { key: "CANCELED", label: "Canceladas" },
  { key: "ALL", label: "Todas" },
] as const;

function fmtCpf(cpf?: string) {
  if (!cpf) return "—";
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function statusChip(status: ReservationView["status"]) {
  const map: Record<ReservationView["status"], string> = {
    PENDING: "bg-amber-50 text-amber-700",
    FULFILLED: "bg-emerald-50 text-emerald-700",
    EXPIRED: "bg-surface-alt text-ink-muted",
    CANCELED: "bg-rose-50 text-rose-700",
  };
  const label: Record<ReservationView["status"], string> = {
    PENDING: "Aguardando",
    FULFILLED: "Retirada",
    EXPIRED: "Expirada",
    CANCELED: "Cancelada",
  };
  return <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${map[status]}`}>{label[status]}</span>;
}

export default function ReservationsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof STATUS_TABS)[number]["key"]>("PENDING");
  const [code, setCode] = useState("");
  const [fulfillMsg, setFulfillMsg] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ["reservations-admin", tab],
    queryFn: () => portalApi.listReservations(tab === "ALL" ? undefined : tab),
  });

  const fulfillMut = useMutation({
    mutationFn: () => portalApi.fulfillReservation(code.trim().toUpperCase()),
    onSuccess: (data) => {
      setFulfillMsg(`Retirada confirmada: ${data.reservation.code}`);
      setCode("");
      qc.invalidateQueries({ queryKey: ["reservations-admin"] });
      setTimeout(() => setFulfillMsg(null), 4000);
    },
    onError: (err: Error) => setFulfillMsg(err.message ?? "Erro"),
  });

  return (
    <div className="space-y-6">
      <Topbar
        title="Reservas de medicamentos"
        tabs={STATUS_TABS.map((t) => ({ key: t.key, label: t.label }))}
        activeTab={tab}
        onTabChange={(k: string) => setTab(k as typeof tab)}
      />

      <Card>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-sm font-medium text-ink mb-2">Confirmar retirada</p>
            <div className="flex gap-2">
              <Input
                placeholder="Código da reserva (ex: A2B3C4D5)"
                value={code}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCode(e.target.value.toUpperCase())}
                leadingIcon={<Search className="size-4" />}
              />
              <Button
                onClick={() => fulfillMut.mutate()}
                disabled={fulfillMut.isPending || code.length < 4}
              >
                <CheckCircle2 className="size-4" />
                Confirmar
              </Button>
            </div>
            {fulfillMsg && <p className="text-xs mt-2 text-brand-500">{fulfillMsg}</p>}
          </div>
        </div>
      </Card>

      <TableShell>
        <Table>
          <thead>
            <tr>
              <Th>Código</Th>
              <Th>Cidadão</Th>
              <Th>Medicamento</Th>
              <Th>UBS</Th>
              <Th>Qtd</Th>
              <Th>Válido até</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Tr key={i}><Td colSpan={7}><Skeleton className="h-4" /></Td></Tr>
              ))
            ) : (list.data?.items.length ?? 0) === 0 ? (
              <Tr>
                <Td colSpan={7} className="text-center text-ink-muted py-12">
                  Nenhuma reserva {tab === "ALL" ? "" : STATUS_TABS.find((s) => s.key === tab)?.label.toLowerCase()}.
                </Td>
              </Tr>
            ) : (
              list.data!.items.map((r) => (
                <Tr key={r.id}>
                  <Td className="font-mono text-xs">{r.code}</Td>
                  <Td>
                    <p className="text-sm font-medium">{r.citizenName}</p>
                    <p className="text-[11px] text-ink-muted font-mono">{fmtCpf(r.citizenCpf)}</p>
                  </Td>
                  <Td>
                    <p className="text-sm">{r.productName}</p>
                    {r.productGenericName && <p className="text-[11px] text-ink-muted">{r.productGenericName}</p>}
                  </Td>
                  <Td className="text-sm text-ink-muted">{r.ubsName}</Td>
                  <Td>{r.quantity}</Td>
                  <Td className="text-xs text-ink-muted inline-flex items-center gap-1">
                    <Clock className="size-3" /> {fmtDate(r.expiresAt)}
                  </Td>
                  <Td>{statusChip(r.status)}</Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </TableShell>
    </div>
  );
}
