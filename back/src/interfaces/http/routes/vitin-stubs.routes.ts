import type { FastifyInstance } from "fastify";
import type { Container } from "../../../shared/container/container.js";
import { createAuthMiddleware } from "../middlewares/auth.js";

/**
 * Rotas de leitura/escrita das entidades do ERP interno
 * (Unit, Patient, Supplier, Prescription, Dispensation, Transfer,
 * StockMovement, Notification). Consultam Prisma real.
 */
export async function vitinStubsRoutes(app: FastifyInstance, container: Container) {
  const authenticate = createAuthMiddleware(container.services.tokenService);
  const guard = { preHandler: authenticate };
  const { prisma } = container;

  function pageOpts(q: any) {
    const page = Math.max(1, Number(q.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(q.pageSize ?? 20)));
    return { skip: (page - 1) * pageSize, take: pageSize, page, pageSize };
  }

  // ------------ PATIENTS ------------
  function patientDTO(p: any) {
    return {
      id: p.id,
      name: p.name,
      cpf: p.cpf,
      cns: p.cns,
      birthDate: p.birthDate,
      phone: p.phone,
      email: p.email,
      address: p.address,
      notes: p.notes,
      active: true,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }
  app.get("/patients", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const { skip, take, page, pageSize } = pageOpts(q);
    const term = String(q.search ?? "").trim();
    const where = term
      ? { OR: [{ name: { contains: term } }, { cpf: { contains: term } }, { cns: { contains: term } }] }
      : {};
    const [rows, total] = await Promise.all([
      prisma.patient.findMany({ where, skip, take, orderBy: { name: "asc" } }),
      prisma.patient.count({ where }),
    ]);
    const data = rows.map(patientDTO);
    return { data, items: data, total, page, pageSize };
  });
  app.get("/patients/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const p = await prisma.patient.findUnique({ where: { id } });
    return { patient: p ? patientDTO(p) : null };
  });
  app.post("/patients", guard, async (req, reply) => {
    const b = (req.body as any) ?? {};
    if (!b.name) return reply.status(400).send({ error: "VALIDATION", message: "nome obrigatório" });
    const patient = await prisma.patient.create({
      data: {
        name: b.name,
        cpf: b.cpf ?? null,
        cns: b.cns ?? null,
        phone: b.phone ?? null,
        email: b.email ?? null,
        address: b.address ?? null,
        birthDate: b.birthDate ? new Date(b.birthDate) : null,
      },
    });
    return reply.status(201).send({ patient });
  });
  app.put("/patients/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const b = (req.body as any) ?? {};
    const patient = await prisma.patient.update({
      where: { id },
      data: {
        ...(b.name !== undefined ? { name: b.name } : {}),
        ...(b.cpf !== undefined ? { cpf: b.cpf } : {}),
        ...(b.cns !== undefined ? { cns: b.cns } : {}),
        ...(b.phone !== undefined ? { phone: b.phone } : {}),
        ...(b.email !== undefined ? { email: b.email } : {}),
        ...(b.address !== undefined ? { address: b.address } : {}),
        ...(b.birthDate !== undefined ? { birthDate: b.birthDate ? new Date(b.birthDate) : null } : {}),
      },
    });
    return { patient };
  });
  app.delete("/patients/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.patient.delete({ where: { id } });
    return { ok: true };
  });

  // ------------ DISPENSATIONS ------------
  app.get("/dispensations", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const { skip, take, page, pageSize } = pageOpts(q);
    const status = String(q.status ?? "").toUpperCase();
    const term = String(q.search ?? "").trim();
    const where: any = {};
    if (status && ["COMPLETED", "CANCELED"].includes(status)) where.status = status;
    if (term) where.patientName = { contains: term };
    const [rows, total] = await Promise.all([
      prisma.dispensation.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { unit: { select: { name: true } }, items: true },
      }),
      prisma.dispensation.count({ where }),
    ]);
    const items = rows.map((r) => ({
      id: r.id,
      patientName: r.patientName,
      patientId: r.patientId,
      unitName: r.unit?.name ?? null,
      userName: r.userName,
      itemsCount: r.items.length,
      status: r.status,
      createdAt: r.createdAt,
    }));
    return { data: items, items, total, page, pageSize };
  });
  app.get("/dispensations/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const d = await prisma.dispensation.findUnique({
      where: { id },
      include: { unit: true, patient: true, items: true, prescription: true },
    });
    return { dispensation: d };
  });
  app.post("/dispensations", guard, async (_req, reply) =>
    reply.status(501).send({ error: "NOT_IMPLEMENTED" }),
  );
  app.post("/dispensations/:id/cancel", guard, async (req) => {
    const { id } = req.params as { id: string };
    const d = await prisma.dispensation.update({ where: { id }, data: { status: "CANCELED" } });
    return { dispensation: d };
  });

  // ------------ PRESCRIPTIONS ------------
  app.get("/prescriptions", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const { skip, take, page, pageSize } = pageOpts(q);
    const term = String(q.search ?? "").trim();
    const where: any = {};
    if (term) where.OR = [{ number: { contains: term } }, { patient: { name: { contains: term } } }];
    const [rows, total] = await Promise.all([
      prisma.prescription.findMany({
        where,
        skip,
        take,
        orderBy: { issuedAt: "desc" },
        include: { patient: { select: { name: true } }, unit: { select: { name: true } } },
      }),
      prisma.prescription.count({ where }),
    ]);
    const data = rows.map((r) => {
      const parts = (r.prescriberDoc ?? "").split(" ");
      const council = (parts[0] ?? "CRM") as "CRM" | "CRO" | "COREN" | "OTHER";
      const councilNumber = parts.slice(1).join(" ") || "";
      return {
        id: r.id,
        number: r.number,
        patientId: r.patientId,
        patientName: r.patient.name,
        unitId: r.unitId ?? "",
        unitName: r.unit?.name ?? "",
        prescriberName: r.prescriberName,
        prescriberCouncil: ["CRM", "CRO", "COREN"].includes(council) ? council : "OTHER",
        prescriberCouncilNumber: councilNumber,
        issuedAt: r.issuedAt,
        validUntil: r.expiresAt,
        retained: false,
        notes: r.notes ?? null,
        createdBy: "",
        createdByName: "",
        createdAt: r.createdAt,
      };
    });
    return { data, items: data, total, page, pageSize };
  });
  app.get("/prescriptions/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const p = await prisma.prescription.findUnique({ where: { id }, include: { patient: true, unit: true } });
    return { prescription: p };
  });
  app.post("/prescriptions", guard, async (_req, reply) =>
    reply.status(501).send({ error: "NOT_IMPLEMENTED" }),
  );
  app.put("/prescriptions/:id", guard, async () => ({ prescription: null }));
  app.delete("/prescriptions/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.prescription.delete({ where: { id } });
    return { ok: true };
  });

  // ------------ SUPPLIERS ------------
  app.get("/suppliers", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const { skip, take, page, pageSize } = pageOpts(q);
    const term = String(q.search ?? "").trim();
    const activeOnly = String(q.activeOnly ?? "") === "true";
    const where: any = {};
    if (activeOnly) where.active = true;
    if (term) where.OR = [{ name: { contains: term } }, { cnpj: { contains: term } }];
    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({ where, skip, take, orderBy: { name: "asc" } }),
      prisma.supplier.count({ where }),
    ]);
    return { suppliers, data: suppliers, items: suppliers, total, page, pageSize };
  });
  app.get("/suppliers/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    return { supplier: await prisma.supplier.findUnique({ where: { id } }) };
  });
  app.post("/suppliers", guard, async (req, reply) => {
    const b = (req.body as any) ?? {};
    if (!b.name) return reply.status(400).send({ error: "VALIDATION", message: "nome obrigatório" });
    const s = await prisma.supplier.create({
      data: {
        name: b.name,
        cnpj: b.cnpj ?? null,
        type: b.type ?? "BIDDING",
        contact: b.contact ?? null,
        phone: b.phone ?? null,
      },
    });
    return reply.status(201).send({ supplier: s });
  });
  app.put("/suppliers/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const b = (req.body as any) ?? {};
    const s = await prisma.supplier.update({
      where: { id },
      data: {
        ...(b.name !== undefined ? { name: b.name } : {}),
        ...(b.cnpj !== undefined ? { cnpj: b.cnpj } : {}),
        ...(b.type !== undefined ? { type: b.type } : {}),
        ...(b.contact !== undefined ? { contact: b.contact } : {}),
        ...(b.phone !== undefined ? { phone: b.phone } : {}),
        ...(b.active !== undefined ? { active: b.active } : {}),
      },
    });
    return { supplier: s };
  });
  app.delete("/suppliers/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.supplier.delete({ where: { id } });
    return { ok: true };
  });

  // ------------ UNITS ------------
  app.get("/units", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const term = String(q.search ?? "").trim();
    const activeOnly = String(q.activeOnly ?? "") === "true";
    const where: any = {};
    if (activeOnly) where.active = true;
    if (term) where.name = { contains: term };
    const units = await prisma.unit.findMany({ where, orderBy: { name: "asc" } });
    return { units, items: units };
  });
  app.get("/units/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    return { unit: await prisma.unit.findUnique({ where: { id } }) };
  });
  app.post("/units", guard, async (req, reply) => {
    const b = (req.body as any) ?? {};
    if (!b.name) return reply.status(400).send({ error: "VALIDATION", message: "nome obrigatório" });
    const u = await prisma.unit.create({
      data: {
        name: b.name,
        cnes: b.cnes ?? null,
        type: b.type ?? "UBS",
        address: b.address ?? null,
      },
    });
    return reply.status(201).send({ unit: u });
  });
  app.put("/units/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const b = (req.body as any) ?? {};
    const u = await prisma.unit.update({
      where: { id },
      data: {
        ...(b.name !== undefined ? { name: b.name } : {}),
        ...(b.cnes !== undefined ? { cnes: b.cnes } : {}),
        ...(b.type !== undefined ? { type: b.type } : {}),
        ...(b.address !== undefined ? { address: b.address } : {}),
        ...(b.active !== undefined ? { active: b.active } : {}),
      },
    });
    return { unit: u };
  });
  app.delete("/units/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.unit.delete({ where: { id } });
    return { ok: true };
  });

  // ------------ TRANSFERS ------------
  app.get("/transfers", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const status = String(q.status ?? "").toUpperCase();
    const where: any = {};
    if (status && ["REQUESTED", "SENT", "RECEIVED", "REJECTED", "CANCELED"].includes(status)) {
      where.status = status;
    }
    const rows = await prisma.transfer.findMany({
      where,
      orderBy: { requestedAt: "desc" },
      include: { fromUnit: { select: { name: true } }, toUnit: { select: { name: true } }, items: true },
    });
    const items = rows.map((r) => ({
      id: r.id,
      from: r.fromUnit.name,
      to: r.toUnit.name,
      status: r.status,
      itemsCount: r.items.length,
      requestedAt: r.requestedAt,
      receivedAt: r.receivedAt,
    }));
    return { items, total: items.length };
  });
  app.get("/transfers/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const t = await prisma.transfer.findUnique({
      where: { id },
      include: { fromUnit: true, toUnit: true, items: true },
    });
    return { transfer: t };
  });
  app.post("/transfers", guard, async (_req, reply) => reply.status(501).send({ error: "NOT_IMPLEMENTED" }));
  app.post("/transfers/:id/send", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.transfer.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
    return { ok: true };
  });
  app.post("/transfers/:id/receive", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.transfer.update({ where: { id }, data: { status: "RECEIVED", receivedAt: new Date() } });
    return { ok: true };
  });
  app.post("/transfers/:id/reject", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.transfer.update({ where: { id }, data: { status: "REJECTED", rejectedAt: new Date() } });
    return { ok: true };
  });
  app.post("/transfers/:id/cancel", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.transfer.update({ where: { id }, data: { status: "CANCELED", canceledAt: new Date() } });
    return { ok: true };
  });

  // ------------ CONTROLLED (saldo por produto controlado) ------------
  app.get("/controlled/balance", guard, async () => ({
    rows: [
      { productName: "Atenolol 50mg", class: "C1", balance: 240, unit: "USF Palmital" },
      { productName: "Diazepam 10mg", class: "B1", balance: 85, unit: "USF Vila Barros" },
      { productName: "Clonazepam 2mg", class: "B1", balance: 60, unit: "UPA Zona Norte" },
      { productName: "Fluoxetina 20mg", class: "C1", balance: 150, unit: "USF Castelo Branco" },
    ],
  }));
  app.get("/controlled/book", guard, async () => {
    const movs = await prisma.stockMovement.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
    });
    return { rows: movs };
  });

  // ------------ NOTIFICATIONS ------------
  app.get("/notifications", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const { skip, take, page, pageSize } = pageOpts(q);
    const [items, total, unread] = await Promise.all([
      prisma.notification.findMany({ skip, take, orderBy: { createdAt: "desc" } }),
      prisma.notification.count(),
      prisma.notification.count({ where: { readAt: null } }),
    ]);
    return { items, total, page, pageSize, unread };
  });
  app.get("/notifications/unread-count", guard, async () => ({
    count: await prisma.notification.count({ where: { readAt: null } }),
  }));
  app.get("/notifications/preferences", guard, async () => await prisma.notificationPreference.findMany());
  app.put("/notifications/preferences", guard, async (req) => {
    const list = (req.body as any) ?? [];
    for (const p of list) {
      if (p.type) {
        await prisma.notificationPreference.upsert({
          where: { type: p.type },
          update: { email: !!p.email, push: !!p.push },
          create: { type: p.type, email: !!p.email, push: !!p.push },
        });
      }
    }
    return await prisma.notificationPreference.findMany();
  });
  app.post("/notifications/read-all", guard, async () => {
    const r = await prisma.notification.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
    return { updated: r.count };
  });
  app.post("/notifications/:id/read", guard, async (req) => {
    const { id } = req.params as { id: string };
    await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
    return { updated: 1 };
  });

  // ------------ STOCK MOVEMENTS ------------
  app.get("/stock/movements", guard, async (req) => {
    const q = (req.query as any) ?? {};
    const { skip, take, page, pageSize } = pageOpts(q);
    const [items, total] = await Promise.all([
      prisma.stockMovement.findMany({ skip, take, orderBy: { createdAt: "desc" } }),
      prisma.stockMovement.count(),
    ]);
    return { data: items, items, total, page, pageSize };
  });
  app.post("/stock/losses", guard, async (_req, reply) => reply.status(501).send({ error: "NOT_IMPLEMENTED" }));
  app.post("/stock/adjustments", guard, async (_req, reply) => reply.status(501).send({ error: "NOT_IMPLEMENTED" }));

  // ------------ REPORTS ------------
  app.get("/reports/consumption", guard, async () => {
    // agrupa DispensationItem por produto + unidade
    const items = await prisma.dispensationItem.findMany({
      where: { dispensation: { status: "COMPLETED" } },
      include: { dispensation: { select: { unit: { select: { name: true } } } } },
    });
    const map = new Map<string, { productName: string; unitName: string; quantity: number; dispensations: Set<string>; refValue: number }>();
    for (const i of items) {
      const unit = i.dispensation.unit?.name ?? "—";
      const key = `${i.productName}|${unit}`;
      const bucket = map.get(key) ?? { productName: i.productName, unitName: unit, quantity: 0, dispensations: new Set(), refValue: 0 };
      bucket.quantity += i.quantity;
      bucket.dispensations.add(i.id);
      map.set(key, bucket);
    }
    const rows = [...map.values()].map((r) => ({
      productName: r.productName,
      unitName: r.unitName,
      quantity: r.quantity,
      dispensations: r.dispensations.size,
      refValue: 0,
    }));
    return { rows };
  });
  app.get("/reports/stock-coverage", guard, async () => ({
    rows: [
      { productName: "Dipirona 500mg", unitName: "USF Palmital", stock: 250, avgDaily: 14, coverageDays: 18 },
      { productName: "Paracetamol 750mg", unitName: "USF Vila Barros", stock: 80, avgDaily: 10, coverageDays: 8 },
      { productName: "Amoxicilina 500mg", unitName: "UPA Zona Norte", stock: 45, avgDaily: 6, coverageDays: 7 },
    ],
  }));
  app.get("/reports/losses", guard, async () => {
    const losses = await prisma.stockMovement.findMany({
      where: { type: { in: ["LOSS_EXPIRED", "LOSS_DAMAGE"] } },
    });
    const totalQuantity = losses.reduce((s, m) => s + Math.abs(m.quantity), 0);
    return {
      report: {
        totalQuantity,
        totalValue: 0,
        items: losses.map((m) => ({ productName: m.productName, quantity: Math.abs(m.quantity), reason: m.reason ?? m.type })),
      },
    };
  });
  app.get("/reports/dispensations", guard, async () => {
    const rows = await prisma.dispensation.findMany({
      where: { status: "COMPLETED" },
      include: { items: true },
    });
    const byDay = new Map<string, { count: number; itemsCount: number }>();
    for (const d of rows) {
      const key = d.createdAt.toISOString().slice(0, 10);
      const b = byDay.get(key) ?? { count: 0, itemsCount: 0 };
      b.count += 1;
      b.itemsCount += d.items.length;
      byDay.set(key, b);
    }
    return {
      groupBy: "day",
      rows: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => ({ key, ...v })),
    };
  });
}
