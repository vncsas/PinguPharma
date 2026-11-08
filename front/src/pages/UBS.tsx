import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Topbar } from "@/design-system/components/Topbar";
import { Card } from "@/design-system/components/GlassCard";
import { Button } from "@/design-system/components/Button";
import { Field, Input, Label } from "@/design-system/components/Input";
import { Table, TableShell, Td, Th, Tr } from "@/design-system/components/Table";
import { Skeleton } from "@/design-system/components/Skeleton";
import { portalApi, type UBSDTO, type UBSInput, type UBSStockRow } from "@/features/portal/api";
import { Building2, MapPin, PackagePlus, Phone, Trash2, X } from "lucide-react";

export default function UBSPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<UBSDTO | null>(null);
  const [managingStock, setManagingStock] = useState<UBSDTO | null>(null);

  const list = useQuery({
    queryKey: ["ubs-list"],
    queryFn: () => portalApi.listUBS(),
  });

  const removeMut = useMutation({
    mutationFn: (id: string) => portalApi.deleteUBS(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ubs-list"] }),
  });

  return (
    <div className="space-y-6">
      <Topbar
        title="UBS"
        actions={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Building2 className="size-4" /> Nova UBS
          </Button>
        }
      />

      <TableShell>
        <Table>
          <thead>
            <tr>
              <Th>Nome</Th>
              <Th>Endereço</Th>
              <Th>Cidade/UF</Th>
              <Th>Coord.</Th>
              <Th>Status</Th>
              <Th className="text-right">Ações</Th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Tr key={i}><Td colSpan={6}><Skeleton className="h-4" /></Td></Tr>
              ))
            ) : (list.data?.items.length ?? 0) === 0 ? (
              <Tr>
                <Td colSpan={6} className="text-center text-ink-muted py-12">
                  Nenhuma UBS cadastrada.
                </Td>
              </Tr>
            ) : (
              list.data!.items.map((u) => (
                <Tr key={u.id}>
                  <Td>
                    <p className="text-sm font-medium">{u.name}</p>
                    {u.phone && (
                      <p className="text-xs text-ink-muted inline-flex items-center gap-1">
                        <Phone className="size-3" /> {u.phone}
                      </p>
                    )}
                  </Td>
                  <Td className="text-sm text-ink-muted">{u.address}</Td>
                  <Td className="text-sm text-ink-muted">{u.city}/{u.state}</Td>
                  <Td className="text-xs font-mono text-ink-muted">
                    {u.latitude.toFixed(4)}, {u.longitude.toFixed(4)}
                  </Td>
                  <Td>
                    <span className={`text-xs font-medium ${u.active ? "text-emerald-600" : "text-ink-muted"}`}>
                      {u.active ? "Ativa" : "Inativa"}
                    </span>
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    <button
                      onClick={() => setManagingStock(u)}
                      className="text-xs font-medium text-brand-500 hover:underline mr-3"
                    >
                      Estoque
                    </button>
                    <button
                      onClick={() => setEditing(u)}
                      className="text-xs font-medium text-ink hover:underline mr-3"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Excluir ${u.name}? Isso apaga o estoque desta UBS.`))
                          removeMut.mutate(u.id);
                      }}
                      className="text-xs font-medium text-accent-rose hover:underline"
                    >
                      <Trash2 className="inline size-3.5" />
                    </button>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </TableShell>

      {showCreate && (
        <UBSFormModal
          onClose={() => setShowCreate(false)}
          onSuccess={() => {
            setShowCreate(false);
            qc.invalidateQueries({ queryKey: ["ubs-list"] });
          }}
        />
      )}
      {editing && (
        <UBSFormModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSuccess={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["ubs-list"] });
          }}
        />
      )}
      {managingStock && (
        <UBSStockModal
          ubs={managingStock}
          onClose={() => setManagingStock(null)}
        />
      )}
    </div>
  );
}

function UBSFormModal({
  initial,
  onClose,
  onSuccess,
}: {
  initial?: UBSDTO;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState<UBSInput>({
    name: initial?.name ?? "",
    address: initial?.address ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "SP",
    zip: initial?.zip ?? "",
    latitude: initial?.latitude ?? -23.55,
    longitude: initial?.longitude ?? -46.63,
    phone: initial?.phone ?? "",
    openingHours: initial?.openingHours ?? "",
  });
  const [error, setError] = useState<string | null>(null);

  const mut = useMutation({
    mutationFn: () =>
      isEdit
        ? portalApi.updateUBS(initial!.id, form)
        : portalApi.createUBS(form),
    onSuccess,
    onError: (err: any) => setError(err.message ?? "Erro"),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 backdrop-blur-sm p-4">
      <div className="card w-full max-w-2xl !p-0 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <h3 className="text-base font-semibold text-ink">
            {isEdit ? `Editar ${initial!.name}` : "Nova UBS"}
          </h3>
          <button onClick={onClose} className="grid size-8 place-items-center rounded hover:bg-surface-alt">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-6 grid gap-4 md:grid-cols-2">
          <Field className="md:col-span-2">
            <Label>Nome</Label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </Field>
          <Field className="md:col-span-2">
            <Label>Endereço</Label>
            <Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
          </Field>
          <Field>
            <Label>Cidade</Label>
            <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
          </Field>
          <Field>
            <Label>UF</Label>
            <Input value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value.toUpperCase() }))} maxLength={3} />
          </Field>
          <Field>
            <Label>CEP</Label>
            <Input value={form.zip ?? ""} onChange={(e) => setForm((f) => ({ ...f, zip: e.target.value }))} />
          </Field>
          <Field>
            <Label>Telefone</Label>
            <Input value={form.phone ?? ""} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
          </Field>
          <Field>
            <Label>Latitude</Label>
            <Input
              type="number"
              step="0.0001"
              value={form.latitude}
              onChange={(e) => setForm((f) => ({ ...f, latitude: Number(e.target.value) }))}
            />
          </Field>
          <Field>
            <Label>Longitude</Label>
            <Input
              type="number"
              step="0.0001"
              value={form.longitude}
              onChange={(e) => setForm((f) => ({ ...f, longitude: Number(e.target.value) }))}
            />
          </Field>
          <Field className="md:col-span-2">
            <Label>Horários (livre)</Label>
            <Input
              placeholder='ex: {"seg-sex":"07:00-17:00"}'
              value={form.openingHours ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
            />
          </Field>

          {error && <p className="text-sm text-accent-rose md:col-span-2">{error}</p>}
          <div className="flex justify-end gap-2 pt-2 md:col-span-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button
              onClick={() => { setError(null); mut.mutate(); }}
              disabled={mut.isPending || form.name.length < 2}
            >
              {mut.isPending ? "Salvando..." : isEdit ? "Salvar" : "Cadastrar"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UBSStockModal({ ubs, onClose }: { ubs: UBSDTO; onClose: () => void }) {
  const qc = useQueryClient();
  const stock = useQuery({
    queryKey: ["ubs-stock", ubs.id],
    queryFn: () => portalApi.listStock(ubs.id),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 backdrop-blur-sm p-4">
      <div className="card w-full max-w-3xl !p-0 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h3 className="text-base font-semibold text-ink flex items-center gap-2">
              <PackagePlus className="size-4 text-brand-500" />
              Estoque — {ubs.name}
            </h3>
            <p className="text-xs text-ink-muted inline-flex items-center gap-1 mt-0.5">
              <MapPin className="size-3" /> {ubs.address}, {ubs.city}/{ubs.state}
            </p>
          </div>
          <button onClick={onClose} className="grid size-8 place-items-center rounded hover:bg-surface-alt">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          <p className="text-xs text-ink-muted mb-4">
            Ao aumentar de 0 para uma quantidade &gt; 0, o sistema dispara push notification aos cidadãos com watchlist do produto.
          </p>
          <div className="space-y-2">
            {stock.isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)
            ) : (stock.data?.items.length ?? 0) === 0 ? (
              <p className="text-sm text-ink-muted text-center py-6">Nenhum produto associado a esta UBS.</p>
            ) : (
              stock.data!.items.map((row) => (
                <StockRow key={row.product.id} ubsId={ubs.id} row={row} onUpdated={() => qc.invalidateQueries({ queryKey: ["ubs-stock", ubs.id] })} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StockRow({
  ubsId,
  row,
  onUpdated,
}: {
  ubsId: string;
  row: UBSStockRow;
  onUpdated: () => void;
}) {
  const [qty, setQty] = useState(row.quantity);
  const [msg, setMsg] = useState<string | null>(null);
  const mut = useMutation({
    mutationFn: () => portalApi.updateStock(ubsId, row.product.id, qty),
    onSuccess: (data) => {
      onUpdated();
      if (data.pushed > 0) setMsg(`Salvo. ${data.pushed} push notifications enviadas.`);
      else setMsg("Salvo.");
      setTimeout(() => setMsg(null), 3000);
    },
    onError: (err: any) => setMsg(err.message ?? "Erro ao salvar"),
  });

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-line px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{row.product.name}</p>
        {row.product.genericName && (
          <p className="text-xs text-ink-muted">{row.product.genericName}</p>
        )}
        <p className="text-[11px] font-mono text-ink-muted">{row.product.sku}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {msg && <span className="text-xs text-brand-500">{msg}</span>}
        <Input
          type="number"
          min={0}
          className="w-24 !h-9"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
        />
        <Button
          size="sm"
          onClick={() => mut.mutate()}
          disabled={mut.isPending || qty === row.quantity}
        >
          {mut.isPending ? "..." : "Salvar"}
        </Button>
      </div>
    </div>
  );
}
