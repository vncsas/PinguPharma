import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
  console.error("SEED_ADMIN_PASSWORD ausente ou < 8 caracteres. Defina no .env antes de rodar o seed.");
  process.exit(1);
}

const CITIZEN_SEED_PASSWORD = process.env.SEED_CITIZEN_PASSWORD ?? SEED_PASSWORD;

async function main() {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD as string, 12);
  const citizenHash = await bcrypt.hash(CITIZEN_SEED_PASSWORD as string, 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@pingupharma.dev" },
    update: {},
    create: {
      name: "Admin PinguPharma",
      email: "admin@pingupharma.dev",
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { email: "gerente@pingupharma.dev" },
    update: {},
    create: {
      name: "Gerente Demo",
      email: "gerente@pingupharma.dev",
      passwordHash,
      role: "MANAGER",
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { email: "vendedor@pingupharma.dev" },
    update: {},
    create: {
      name: "Vendedor Demo",
      email: "vendedor@pingupharma.dev",
      passwordHash,
      role: "SELLER",
      status: "ACTIVE",
    },
  });

  const products = [
    { name: "Dipirona 500mg", genericName: "Dipirona sódica", sku: "DIP-500", price: 6.5, minStockAlert: 20 },
    { name: "Paracetamol 750mg", genericName: "Paracetamol", sku: "PAR-750", price: 8.9, minStockAlert: 15 },
    { name: "Amoxicilina 500mg", genericName: "Amoxicilina", sku: "AMX-500", price: 24.9, minStockAlert: 10 },
    { name: "Ibuprofeno 400mg", genericName: "Ibuprofeno", sku: "IBU-400", price: 12.75, minStockAlert: 12 },
    { name: "Omeprazol 20mg", genericName: "Omeprazol", sku: "OME-20", price: 18.4, minStockAlert: 10 },
    { name: "Losartana 50mg", genericName: "Losartana potássica", sku: "LOS-50", price: 14.2, minStockAlert: 15 },
    { name: "Metformina 850mg", genericName: "Cloridrato de metformina", sku: "MET-850", price: 9.9, minStockAlert: 15 },
    { name: "Sinvastatina 20mg", genericName: "Sinvastatina", sku: "SIN-20", price: 11.5, minStockAlert: 10 },
  ];

  const productRecords: { id: string; sku: string }[] = [];
  for (const p of products) {
    const prod = await prisma.product.upsert({
      where: { sku: p.sku },
      update: { genericName: p.genericName },
      create: { ...p },
    });
    productRecords.push({ id: prod.id, sku: prod.sku });
    const existingBatch = await prisma.batch.findFirst({ where: { productId: prod.id } });
    if (!existingBatch) {
      const in90 = new Date();
      in90.setDate(in90.getDate() + 90);
      await prisma.batch.create({
        data: {
          productId: prod.id,
          lotNumber: `L${Date.now().toString().slice(-6)}`,
          quantity: 40,
          costPrice: Number(p.price) * 0.6,
          expiresAt: in90,
        },
      });
    }
  }

  // ---------- UBS ----------
  const ubsList = [
    {
      id: "ubs-centro",
      name: "UBS Centro",
      address: "Rua das Flores, 100",
      city: "São Paulo",
      state: "SP",
      zip: "01001-000",
      latitude: -23.5505,
      longitude: -46.6333,
      phone: "(11) 3000-1000",
      openingHours: '{"seg-sex":"07:00-17:00","sab":"08:00-12:00"}',
    },
    {
      id: "ubs-vila-mariana",
      name: "UBS Vila Mariana",
      address: "Av. Domingos de Morais, 2500",
      city: "São Paulo",
      state: "SP",
      zip: "04036-100",
      latitude: -23.5875,
      longitude: -46.6343,
      phone: "(11) 3000-2000",
      openingHours: '{"seg-sex":"07:00-19:00"}',
    },
    {
      id: "ubs-pinheiros",
      name: "UBS Pinheiros",
      address: "Rua Cardeal Arcoverde, 950",
      city: "São Paulo",
      state: "SP",
      zip: "05407-002",
      latitude: -23.5629,
      longitude: -46.6825,
      phone: "(11) 3000-3000",
      openingHours: '{"seg-sex":"07:00-17:00"}',
    },
    {
      id: "ubs-tatuape",
      name: "UBS Tatuapé",
      address: "Rua Vilela, 700",
      city: "São Paulo",
      state: "SP",
      zip: "03314-000",
      latitude: -23.5406,
      longitude: -46.5762,
      phone: "(11) 3000-4000",
      openingHours: '{"seg-sex":"07:00-17:00"}',
    },
    {
      id: "ubs-santo-amaro",
      name: "UBS Santo Amaro",
      address: "Av. Adolfo Pinheiro, 1500",
      city: "São Paulo",
      state: "SP",
      zip: "04734-002",
      latitude: -23.6511,
      longitude: -46.7005,
      phone: "(11) 3000-5000",
      openingHours: '{"seg-sex":"07:00-19:00","sab":"08:00-12:00"}',
    },
    {
      id: "ubs-osasco",
      name: "UBS Osasco Centro",
      address: "Rua Antônio Agu, 300",
      city: "Osasco",
      state: "SP",
      zip: "06010-010",
      latitude: -23.5325,
      longitude: -46.7916,
      phone: "(11) 3000-6000",
      openingHours: '{"seg-sex":"07:00-17:00"}',
    },
    {
      id: "ubs-marilia-centro",
      name: "UBS Marília Centro",
      address: "Av. Sampaio Vidal, 500",
      city: "Marília",
      state: "SP",
      zip: "17500-070",
      latitude: -22.2174,
      longitude: -49.9501,
      phone: "(14) 3400-1000",
      openingHours: '{"seg-sex":"07:00-17:00","sab":"08:00-12:00"}',
    },
    {
      id: "ubs-marilia-sul",
      name: "UBS Marília Zona Sul",
      address: "Rua Bahia, 250",
      city: "Marília",
      state: "SP",
      zip: "17502-120",
      latitude: -22.2290,
      longitude: -49.9340,
      phone: "(14) 3400-2000",
      openingHours: '{"seg-sex":"07:00-19:00"}',
    },
    {
      id: "ubs-bauru",
      name: "UBS Bauru Vila Falcão",
      address: "Rua Araújo Leite, 1500",
      city: "Bauru",
      state: "SP",
      zip: "17043-004",
      latitude: -22.3147,
      longitude: -49.0608,
      phone: "(14) 3200-1000",
      openingHours: '{"seg-sex":"07:00-17:00"}',
    },
    {
      id: "ubs-presidente-prudente",
      name: "UBS Presidente Prudente",
      address: "Rua Quintino Bocaiúva, 400",
      city: "Presidente Prudente",
      state: "SP",
      zip: "19010-090",
      latitude: -22.1252,
      longitude: -51.3886,
      phone: "(18) 3200-1000",
      openingHours: '{"seg-sex":"07:00-17:00"}',
    },
    {
      id: "ubs-campinas",
      name: "UBS Campinas Centro",
      address: "Av. Anchieta, 1200",
      city: "Campinas",
      state: "SP",
      zip: "13010-110",
      latitude: -22.9099,
      longitude: -47.0626,
      phone: "(19) 3200-1000",
      openingHours: '{"seg-sex":"07:00-19:00","sab":"08:00-12:00"}',
    },
    {
      id: "ubs-ribeirao-preto",
      name: "UBS Ribeirão Preto",
      address: "Rua General Osório, 650",
      city: "Ribeirão Preto",
      state: "SP",
      zip: "14010-110",
      latitude: -21.1775,
      longitude: -47.8103,
      phone: "(16) 3200-1000",
      openingHours: '{"seg-sex":"07:00-17:00"}',
    },
  ];

  for (const ubs of ubsList) {
    await prisma.uBS.upsert({
      where: { id: ubs.id },
      update: {},
      create: ubs,
    });
  }

  // Estoque: distribui quantidades diferentes entre UBS
  const stockPlan: Record<string, Record<string, number>> = {
    "ubs-centro":       { "DIP-500": 120, "PAR-750": 80,  "AMX-500": 30,  "IBU-400": 60,  "OME-20": 25, "LOS-50": 40, "MET-850": 55, "SIN-20": 20 },
    "ubs-vila-mariana": { "DIP-500": 90,  "PAR-750": 15,  "AMX-500": 0,   "IBU-400": 45,  "OME-20": 30, "LOS-50": 60, "MET-850": 40, "SIN-20": 35 },
    "ubs-pinheiros":    { "DIP-500": 45,  "PAR-750": 100, "AMX-500": 20,  "IBU-400": 0,   "OME-20": 40, "LOS-50": 25, "MET-850": 10, "SIN-20": 50 },
    "ubs-tatuape":      { "DIP-500": 70,  "PAR-750": 60,  "AMX-500": 40,  "IBU-400": 30,  "OME-20": 0,  "LOS-50": 55, "MET-850": 65, "SIN-20": 15 },
    "ubs-santo-amaro":  { "DIP-500": 30,  "PAR-750": 45,  "AMX-500": 10,  "IBU-400": 25,  "OME-20": 55, "LOS-50": 0,  "MET-850": 30, "SIN-20": 40 },
    "ubs-osasco":       { "DIP-500": 60,  "PAR-750": 25,  "AMX-500": 50,  "IBU-400": 35,  "OME-20": 20, "LOS-50": 30, "MET-850": 0,  "SIN-20": 25 },
    "ubs-marilia-centro":    { "DIP-500": 80, "PAR-750": 45, "AMX-500": 25, "IBU-400": 30, "OME-20": 15, "LOS-50": 50, "MET-850": 35, "SIN-20": 20 },
    "ubs-marilia-sul":       { "DIP-500": 40, "PAR-750": 20, "AMX-500": 10, "IBU-400": 0,  "OME-20": 25, "LOS-50": 15, "MET-850": 20, "SIN-20": 30 },
    "ubs-bauru":             { "DIP-500": 55, "PAR-750": 30, "AMX-500": 40, "IBU-400": 25, "OME-20": 10, "LOS-50": 35, "MET-850": 45, "SIN-20": 0  },
    "ubs-presidente-prudente":{ "DIP-500": 35, "PAR-750": 25, "AMX-500": 15, "IBU-400": 20, "OME-20": 30, "LOS-50": 10, "MET-850": 25, "SIN-20": 15 },
    "ubs-campinas":          { "DIP-500": 95, "PAR-750": 70, "AMX-500": 60, "IBU-400": 45, "OME-20": 35, "LOS-50": 50, "MET-850": 55, "SIN-20": 40 },
    "ubs-ribeirao-preto":    { "DIP-500": 60, "PAR-750": 40, "AMX-500": 30, "IBU-400": 35, "OME-20": 25, "LOS-50": 40, "MET-850": 30, "SIN-20": 20 },
  };

  for (const [ubsId, sku2qty] of Object.entries(stockPlan)) {
    for (const [sku, qty] of Object.entries(sku2qty)) {
      const prod = productRecords.find((p) => p.sku === sku);
      if (!prod) continue;
      await prisma.uBSStock.upsert({
        where: { ubsId_productId: { ubsId, productId: prod.id } },
        update: { quantity: qty },
        create: { ubsId, productId: prod.id, quantity: qty },
      });
    }
  }

  // ---------- Cidadão demo ----------
  await prisma.citizen.upsert({
    where: { cpf: "00000000000" },
    update: {},
    create: {
      name: "Cidadão Demo",
      cpf: "00000000000",
      email: "cidadao@teste.dev",
      phone: "(11) 99999-0000",
      passwordHash: citizenHash,
    },
  });

  console.log(`Seed OK. Admin id: ${admin.id}. UBS: ${ubsList.length}. Produtos: ${products.length}. Cidadão demo: cidadao@teste.dev`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
