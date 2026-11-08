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
    { name: "Ibuprofeno 400mg", genericName: "Ibuprofeno", sku: "IBU-400", price: 12.75, minStockAlert: 12 },
    { name: "Ibuprofeno 600mg", genericName: "Ibuprofeno", sku: "IBU-600", price: 15.9, minStockAlert: 12 },
    { name: "Diclofenaco Sódico 50mg", genericName: "Diclofenaco sódico", sku: "DIC-50", price: 7.2, minStockAlert: 20 },
    { name: "AAS 100mg", genericName: "Ácido acetilsalicílico", sku: "AAS-100", price: 4.5, minStockAlert: 25 },
    { name: "Amoxicilina 500mg", genericName: "Amoxicilina", sku: "AMX-500", price: 24.9, minStockAlert: 10 },
    { name: "Azitromicina 500mg", genericName: "Azitromicina", sku: "AZI-500", price: 32.9, minStockAlert: 8 },
    { name: "Cefalexina 500mg", genericName: "Cefalexina", sku: "CEF-500", price: 28.5, minStockAlert: 8 },
    { name: "Ciprofloxacino 500mg", genericName: "Ciprofloxacino", sku: "CIP-500", price: 22.0, minStockAlert: 10 },
    { name: "Metronidazol 500mg", genericName: "Metronidazol", sku: "MTZ-500", price: 18.5, minStockAlert: 10 },
    { name: "Sulfametoxazol + Trimetoprima", genericName: "SMX+TMP", sku: "SMX-TMP", price: 16.9, minStockAlert: 10 },
    { name: "Omeprazol 20mg", genericName: "Omeprazol", sku: "OME-20", price: 18.4, minStockAlert: 10 },
    { name: "Pantoprazol 40mg", genericName: "Pantoprazol", sku: "PAN-40", price: 22.0, minStockAlert: 10 },
    { name: "Ranitidina 150mg", genericName: "Ranitidina", sku: "RAN-150", price: 12.0, minStockAlert: 12 },
    { name: "Losartana 50mg", genericName: "Losartana potássica", sku: "LOS-50", price: 14.2, minStockAlert: 15 },
    { name: "Enalapril 20mg", genericName: "Maleato de enalapril", sku: "ENA-20", price: 11.9, minStockAlert: 15 },
    { name: "Captopril 25mg", genericName: "Captopril", sku: "CAP-25", price: 8.5, minStockAlert: 20 },
    { name: "Hidroclorotiazida 25mg", genericName: "Hidroclorotiazida", sku: "HCT-25", price: 7.2, minStockAlert: 20 },
    { name: "Anlodipino 5mg", genericName: "Besilato de anlodipino", sku: "ANL-5", price: 13.5, minStockAlert: 15 },
    { name: "Atenolol 50mg", genericName: "Atenolol", sku: "ATE-50", price: 10.9, minStockAlert: 15 },
    { name: "Propranolol 40mg", genericName: "Cloridrato de propranolol", sku: "PRO-40", price: 9.5, minStockAlert: 15 },
    { name: "Furosemida 40mg", genericName: "Furosemida", sku: "FUR-40", price: 8.9, minStockAlert: 15 },
    { name: "Espironolactona 25mg", genericName: "Espironolactona", sku: "ESP-25", price: 12.5, minStockAlert: 12 },
    { name: "Metformina 850mg", genericName: "Cloridrato de metformina", sku: "MET-850", price: 9.9, minStockAlert: 15 },
    { name: "Glibenclamida 5mg", genericName: "Glibenclamida", sku: "GLI-5", price: 7.5, minStockAlert: 15 },
    { name: "Sinvastatina 20mg", genericName: "Sinvastatina", sku: "SIN-20", price: 11.5, minStockAlert: 10 },
    { name: "Atorvastatina 20mg", genericName: "Atorvastatina cálcica", sku: "ATO-20", price: 19.5, minStockAlert: 10 },
    { name: "Levotiroxina 50mcg", genericName: "Levotiroxina sódica", sku: "LEV-50", price: 16.8, minStockAlert: 10 },
    { name: "Prednisona 20mg", genericName: "Prednisona", sku: "PRE-20", price: 13.0, minStockAlert: 10 },
    { name: "Fluoxetina 20mg", genericName: "Cloridrato de fluoxetina", sku: "FLU-20", price: 14.9, minStockAlert: 10 },
    { name: "Sertralina 50mg", genericName: "Cloridrato de sertralina", sku: "SER-50", price: 17.5, minStockAlert: 10 },
    { name: "Diazepam 10mg", genericName: "Diazepam", sku: "DIA-10", price: 11.0, minStockAlert: 8 },
    { name: "Carbamazepina 200mg", genericName: "Carbamazepina", sku: "CBZ-200", price: 15.5, minStockAlert: 10 },
    { name: "Ácido Fólico 5mg", genericName: "Ácido fólico", sku: "AFO-5", price: 5.9, minStockAlert: 20 },
    { name: "Sulfato Ferroso 40mg", genericName: "Sulfato ferroso", sku: "SFE-40", price: 6.5, minStockAlert: 20 },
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
    // ---------- Marília ----------
    { id: "ubsf-fragata", name: "UBSF Fragata", address: "Rua Paes Leme, 735 - Fragata", city: "Marília", state: "SP", zip: "17519-030", latitude: -22.2042, longitude: -49.9389, phone: "(14) 3402-6300", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-alto-cafezal", name: "UBSF Alto Cafezal", address: "Rua Mário de Andrade, 100 - Alto Cafezal", city: "Marília", state: "SP", zip: "17525-220", latitude: -22.2095, longitude: -49.9668, phone: "(14) 3402-6310", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-nova-marilia", name: "UBSF Nova Marília", address: "Av. Castro Alves, 1200 - Nova Marília", city: "Marília", state: "SP", zip: "17526-000", latitude: -22.2255, longitude: -49.9730, phone: "(14) 3402-6320", openingHours: '{"seg-sex":"07:00-17:00","sab":"08:00-12:00"}' },
    { id: "ubsf-bela-vista", name: "UBSF Bela Vista", address: "Rua Santa Mônica, 450 - Bela Vista", city: "Marília", state: "SP", zip: "17515-020", latitude: -22.2168, longitude: -49.9460, phone: "(14) 3402-6330", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-castelo-branco", name: "UBSF Castelo Branco", address: "Rua Padre Nóbrega, 215 - Castelo Branco", city: "Marília", state: "SP", zip: "17506-060", latitude: -22.2113, longitude: -49.9252, phone: "(14) 3402-6340", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-monte-castelo", name: "UBSF Monte Castelo", address: "Rua Monte Castelo, 980 - Monte Castelo", city: "Marília", state: "SP", zip: "17512-130", latitude: -22.2290, longitude: -49.9510, phone: "(14) 3402-6350", openingHours: '{"seg-sex":"07:00-19:00"}' },
    { id: "ubsf-jardim-araxa", name: "UBSF Jardim Araxá", address: "Rua Araxá, 85 - Jardim Araxá", city: "Marília", state: "SP", zip: "17514-390", latitude: -22.2360, longitude: -49.9420, phone: "(14) 3402-6360", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-palmital", name: "UBSF Palmital", address: "Av. República, 1800 - Palmital", city: "Marília", state: "SP", zip: "17501-100", latitude: -22.2010, longitude: -49.9180, phone: "(14) 3402-6370", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-vila-barros", name: "UBSF Vila Barros", address: "Rua Alfredo Guedes, 240 - Vila Barros", city: "Marília", state: "SP", zip: "17514-100", latitude: -22.2201, longitude: -49.9298, phone: "(14) 3402-6380", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-cascata", name: "UBSF Cascata", address: "Rua Cascata, 350 - Jardim Cascata", city: "Marília", state: "SP", zip: "17514-830", latitude: -22.2380, longitude: -49.9560, phone: "(14) 3402-6390", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-sao-judas", name: "UBSF São Judas", address: "Av. Rio Branco, 1550 - São Judas", city: "Marília", state: "SP", zip: "17501-200", latitude: -22.2130, longitude: -49.9355, phone: "(14) 3402-6400", openingHours: '{"seg-sex":"07:00-17:00","sab":"08:00-12:00"}' },
    { id: "ubsf-aniz-badra", name: "UBSF Aniz Badra", address: "Rua Aniz Badra, 310 - Aniz Badra", city: "Marília", state: "SP", zip: "17528-000", latitude: -22.2060, longitude: -49.9780, phone: "(14) 3402-6410", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-jardim-california", name: "UBSF Jardim Califórnia", address: "Rua Flórida, 95 - Jardim Califórnia", city: "Marília", state: "SP", zip: "17527-040", latitude: -22.2318, longitude: -49.9820, phone: "(14) 3402-6420", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubsf-cidade-universitaria", name: "UBSF Cidade Universitária", address: "Av. Hygino Muzzi Filho, 2200 - Cidade Universitária", city: "Marília", state: "SP", zip: "17525-000", latitude: -22.2220, longitude: -49.9930, phone: "(14) 3402-6430", openingHours: '{"seg-sex":"07:00-19:00"}' },
    { id: "ubsf-aeroporto", name: "UBSF Aeroporto", address: "Rua Oscar Thompson, 420 - Aeroporto", city: "Marília", state: "SP", zip: "17502-520", latitude: -22.2460, longitude: -49.9250, phone: "(14) 3402-6440", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ups-zona-norte", name: "UPA Zona Norte Marília", address: "Av. das Esmeraldas, 670 - Zona Norte", city: "Marília", state: "SP", zip: "17509-000", latitude: -22.1950, longitude: -49.9420, phone: "(14) 3402-7000", openingHours: '{"seg-dom":"00:00-23:59"}' },
    { id: "ups-zona-sul", name: "UPA Zona Sul Marília", address: "Av. das Nações, 2500 - Jardim Araxá", city: "Marília", state: "SP", zip: "17514-002", latitude: -22.2410, longitude: -49.9490, phone: "(14) 3402-7100", openingHours: '{"seg-dom":"00:00-23:59"}' },

    // ---------- Vizinhas ----------
    { id: "ubs-garca-centro", name: "UBS Garça Centro", address: "Rua 9 de Julho, 1230 - Centro", city: "Garça", state: "SP", zip: "17400-180", latitude: -22.2137, longitude: -49.6534, phone: "(14) 3471-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-garca-jardim", name: "UBS Garça Jardim América", address: "Av. Américo de Carvalho, 680 - Jd. América", city: "Garça", state: "SP", zip: "17400-500", latitude: -22.2210, longitude: -49.6610, phone: "(14) 3471-2000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-pompeia", name: "UBS Pompéia Centro", address: "Rua Paraná, 745 - Centro", city: "Pompéia", state: "SP", zip: "17580-032", latitude: -22.1037, longitude: -50.1724, phone: "(14) 3452-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-pompeia-vila", name: "UBS Pompéia Vila Nova", address: "Rua Minas Gerais, 210 - Vila Nova", city: "Pompéia", state: "SP", zip: "17580-120", latitude: -22.1085, longitude: -50.1680, phone: "(14) 3452-2000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-vera-cruz", name: "UBS Vera Cruz", address: "Praça da Matriz, 50 - Centro", city: "Vera Cruz", state: "SP", zip: "17560-000", latitude: -22.2185, longitude: -49.8197, phone: "(14) 3492-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-tupa-centro", name: "UBS Tupã Centro", address: "Av. Tamoios, 850 - Centro", city: "Tupã", state: "SP", zip: "17600-080", latitude: -21.9349, longitude: -50.5138, phone: "(14) 3496-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-tupa-jardim", name: "UBS Tupã Jardim América", address: "Rua Minas Gerais, 1100 - Jd. América", city: "Tupã", state: "SP", zip: "17605-180", latitude: -21.9280, longitude: -50.5210, phone: "(14) 3496-2000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-oriente", name: "UBS Oriente", address: "Rua 7 de Setembro, 95 - Centro", city: "Oriente", state: "SP", zip: "17715-000", latitude: -22.1586, longitude: -50.0872, phone: "(14) 3492-5000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-herculandia", name: "UBS Herculândia", address: "Av. Adhemar de Barros, 340 - Centro", city: "Herculândia", state: "SP", zip: "17660-000", latitude: -22.0128, longitude: -50.3867, phone: "(14) 3484-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-quintana", name: "UBS Quintana", address: "Praça São Francisco, 15 - Centro", city: "Quintana", state: "SP", zip: "17715-500", latitude: -22.0797, longitude: -50.3026, phone: "(14) 3484-3000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-alvinlandia", name: "UBS Alvinlândia", address: "Rua Minas Gerais, 230 - Centro", city: "Alvinlândia", state: "SP", zip: "17610-000", latitude: -22.3083, longitude: -49.7619, phone: "(14) 3471-4000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-gália", name: "UBS Gália", address: "Rua Barão de Rio Branco, 450 - Centro", city: "Gália", state: "SP", zip: "17450-000", latitude: -22.2914, longitude: -49.5500, phone: "(14) 3379-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-echapora", name: "UBS Echaporã", address: "Rua São Paulo, 780 - Centro", city: "Echaporã", state: "SP", zip: "17760-000", latitude: -22.4322, longitude: -50.2017, phone: "(14) 3437-1000", openingHours: '{"seg-sex":"07:00-17:00"}' },
    { id: "ubs-lutecia", name: "UBS Lutécia", address: "Praça da Bandeira, 90 - Centro", city: "Lutécia", state: "SP", zip: "17760-500", latitude: -22.3414, longitude: -50.3892, phone: "(14) 3437-5000", openingHours: '{"seg-sex":"07:00-17:00"}' },
  ];

  for (const ubs of ubsList) {
    await prisma.uBS.upsert({
      where: { id: ubs.id },
      update: {},
      create: ubs,
    });
  }

  // Estoque: gerador aleatorio determinístico (hash do ubsId+sku)
  // Garante distribuicao variada: 60% itens com estoque, 25% baixo (1-10),
  // 15% zerados para demonstrar watchlist.
  function hash(input: string): number {
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  function quantityFor(ubsId: string, sku: string): number {
    const h = hash(`${ubsId}:${sku}`);
    const bucket = h % 100;
    if (bucket < 15) return 0;
    if (bucket < 40) return 1 + (h % 10);
    const base = 15 + ((h >>> 3) % 85);
    const multiplier = sku.startsWith("DIP") || sku.startsWith("PAR") || sku.startsWith("AAS") ? 2 : 1;
    return base * multiplier;
  }

  let stockOps = 0;
  for (const ubs of ubsList) {
    for (const prod of productRecords) {
      const qty = quantityFor(ubs.id, prod.sku);
      await prisma.uBSStock.upsert({
        where: { ubsId_productId: { ubsId: ubs.id, productId: prod.id } },
        update: { quantity: qty },
        create: { ubsId: ubs.id, productId: prod.id, quantity: qty },
      });
      stockOps++;
    }
  }
  console.log(`Estoque: ${stockOps} registros (UBS x produtos)`);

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
