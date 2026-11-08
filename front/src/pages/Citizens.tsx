import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Topbar } from "@/design-system/components/Topbar";
import { Card } from "@/design-system/components/GlassCard";
import { Input } from "@/design-system/components/Input";
import { Table, TableShell, Td, Th, Tr } from "@/design-system/components/Table";
import { Skeleton } from "@/design-system/components/Skeleton";
import { portalApi } from "@/features/portal/api";
import { Mail, Phone, Search } from "lucide-react";

function fmtCpf(cpf: string) {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR");
}

export default function CitizensPage() {
  const [search, setSearch] = useState("");
  const list = useQuery({
    queryKey: ["citizens-list", search],
    queryFn: () => portalApi.listCitizens(search),
  });

  return (
    <div className="space-y-6">
      <Topbar title="Cidadãos cadastrados" />

      <Card>
        <p className="text-sm text-ink-muted mb-3">
          Cadastros feitos pelo app público de consulta de medicamentos. Somente leitura — a gestão da conta é feita pelo próprio cidadão.
        </p>
        <Input
          leadingIcon={<Search className="size-4" />}
          placeholder="Buscar por nome, CPF ou e-mail"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      <TableShell>
        <Table>
          <thead>
            <tr>
              <Th>Nome</Th>
              <Th>CPF</Th>
              <Th>Contato</Th>
              <Th>Cadastrado em</Th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Tr key={i}>
                  <Td colSpan={4}><Skeleton className="h-4" /></Td>
                </Tr>
              ))
            ) : (list.data?.items.length ?? 0) === 0 ? (
              <Tr>
                <Td colSpan={4} className="text-center text-ink-muted py-12">
                  Nenhum cidadão cadastrado ainda.
                </Td>
              </Tr>
            ) : (
              list.data!.items.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-ink text-white grid place-items-center text-xs font-semibold">
                        {c.name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
                      </div>
                      <p className="text-sm font-medium">{c.name}</p>
                    </div>
                  </Td>
                  <Td className="font-mono text-xs text-ink-muted">{fmtCpf(c.cpf)}</Td>
                  <Td className="text-sm text-ink-muted">
                    <div className="flex flex-col">
                      {c.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="size-3" /> {c.phone}
                        </span>
                      )}
                      {c.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="size-3" /> {c.email}
                        </span>
                      )}
                      {!c.phone && !c.email && <span>—</span>}
                    </div>
                  </Td>
                  <Td className="text-sm text-ink-muted">{fmtDate(c.createdAt)}</Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </TableShell>
    </div>
  );
}
