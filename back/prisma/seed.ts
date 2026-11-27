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

  // ---------- ERP interno: Unit, Patient, Supplier, Prescription, Dispensation, Transfer, StockMovement, Notification ----------
  const units = [
    { id: "unit-001", name: "USF Palmital", cnes: "2078123", type: "UBS", address: "Av. República, 1800 - Palmital, Marília/SP" },
    { id: "unit-002", name: "USF Vila Barros", cnes: "2078456", type: "UBS", address: "R. Amando de Oliveira Rocha Filho, 10 - Marília/SP" },
    { id: "unit-003", name: "UPA Zona Norte Santa Antonieta", cnes: "7654321", type: "UPA", address: "R. João Caliman, 110 - Parque das Nações" },
    { id: "unit-004", name: "USF Castelo Branco", cnes: "2078789", type: "UBS", address: "Rua Oriente - Castelo Branco, Marília/SP" },
    { id: "unit-005", name: "USF Aniz Badra / Leonel Brizola", cnes: "2079012", type: "UBS", address: "R. Urias Avelino de Morães, Marília/SP" },
    { id: "unit-006", name: "UBS Nova Marília Dr. Idreno Cavallari", cnes: "2079345", type: "UBS", address: "Av. Mem de Sá, 360 - Jardim Conquista" },
    { id: "unit-007", name: "UPA Sul Marília", cnes: "7654987", type: "UPA", address: "R. Antônio Pereira da Silva, 288 - Monte Castelo" },
    { id: "unit-008", name: "Farmácia Central de Marília", cnes: "9999001", type: "CENTRAL", address: "Av. Brigadeiro Eduardo Gomes, 1500 - Centro" },
  ];
  for (const u of units) {
    await prisma.unit.upsert({ where: { id: u.id }, update: u, create: u });
  }

  const patients = [
    { id: "pat-001", name: "Maria Silva Santos", cpf: "12345678901", cns: "700123456789012", phone: "(14) 98123-4567", birthDate: new Date("1965-03-14") },
    { id: "pat-002", name: "João Pereira Lima", cpf: "23456789012", cns: "700234567890123", phone: "(14) 98234-5678", birthDate: new Date("1978-07-22") },
    { id: "pat-003", name: "Ana Carolina Souza", cpf: "34567890123", cns: "700345678901234", phone: "(14) 98345-6789", birthDate: new Date("1992-11-05") },
    { id: "pat-004", name: "Carlos Eduardo Nunes", cpf: "45678901234", cns: "700456789012345", phone: "(14) 98456-7890", birthDate: new Date("1955-01-30") },
    { id: "pat-005", name: "Beatriz Rodrigues", cpf: "56789012345", cns: "700567890123456", phone: "(14) 98567-8901", birthDate: new Date("1988-09-18") },
    { id: "pat-006", name: "Pedro Henrique Alves", cpf: "67890123456", cns: "700678901234567", phone: "(14) 98678-9012", birthDate: new Date("1972-04-11") },
    { id: "pat-007", name: "Fernanda Oliveira", cpf: "78901234567", cns: "700789012345678", phone: "(14) 98789-0123", birthDate: new Date("1995-12-25") },
    { id: "pat-008", name: "Rafael Mendes Costa", cpf: "89012345678", cns: "700890123456789", phone: "(14) 98890-1234", birthDate: new Date("1983-06-07") },
    { id: "pat-009", name: "Juliana Barbosa", cpf: "90123456789", cns: "700901234567890", phone: "(14) 98901-2345", birthDate: new Date("1969-02-19") },
    { id: "pat-010", name: "Marcos Ribeiro Dias", cpf: "01234567890", cns: "700012345678901", phone: "(14) 99012-3456", birthDate: new Date("1990-08-03") },
    { id: "pat-011", name: "Patricia Lopes", cpf: "12323434510", cns: "700112233445566", phone: "(14) 99123-4567", birthDate: new Date("1975-05-14") },
    { id: "pat-012", name: "Roberto Carvalho", cpf: "23434545611", cns: "700223344556677", phone: "(14) 99234-5678", birthDate: new Date("1963-10-28") },
    { id: "pat-013", name: "Sandra Araujo", cpf: "34545656712", cns: "700334455667788", phone: "(14) 99345-6789", birthDate: new Date("1981-03-06") },
    { id: "pat-014", name: "Lucas Fernandes", cpf: "45656767813", cns: "700445566778899", phone: "(14) 99456-7890", birthDate: new Date("1998-07-21") },
    { id: "pat-015", name: "Isabela Rocha", cpf: "56767878914", cns: "700556677889900", phone: "(14) 99567-8901", birthDate: new Date("1986-01-09") },
  ];
  for (const p of patients) {
    await prisma.patient.upsert({ where: { id: p.id }, update: p, create: p });
  }

  const suppliers = [
    { id: "sup-001", name: "Laboratório EMS S/A", cnpj: "08345678000190", type: "BIDDING", contact: "comercial@ems.com.br", phone: "(19) 3881-1200" },
    { id: "sup-002", name: "Medley Farmacêutica", cnpj: "10588595000101", type: "BIDDING", contact: "contato@medley.com.br", phone: "(11) 4169-0000" },
    { id: "sup-003", name: "Eurofarma Laboratórios", cnpj: "61190096000192", type: "BIDDING", contact: "sac@eurofarma.com.br", phone: "(11) 5090-9500" },
    { id: "sup-004", name: "Central de Abastecimento SP", cnpj: "46395000000139", type: "MUNICIPAL_CENTRAL", contact: "distribuicao@saude.sp.gov.br", phone: "(11) 3066-8000" },
    { id: "sup-005", name: "Fundação Rotary Marília", cnpj: "52123456000178", type: "DONATION", contact: "doacoes@rotarymarilia.org", phone: "(14) 3422-1000" },
    { id: "sup-006", name: "Hypera Pharma", cnpj: "02932074000191", type: "BIDDING", contact: "institucional@hypera.com.br", phone: "(11) 3345-5555" },
    { id: "sup-007", name: "Aché Laboratórios", cnpj: "60659463000191", type: "BIDDING", contact: "sac@ache.com.br", phone: "(11) 4166-3000", active: false },
  ];
  for (const s of suppliers) {
    await prisma.supplier.upsert({ where: { id: s.id }, update: s, create: s });
  }

  const daysAgo = (n: number) => {
    const d = new Date();
    d.setHours(10, 0, 0, 0);
    d.setDate(d.getDate() - n);
    return d;
  };
  const inDays = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d;
  };

  const prescriptions = [
    { id: "pres-001", number: "RX-2026-000123", patientId: "pat-001", unitId: "unit-001", prescriberName: "Dr. Augusto Carvalho", prescriberDoc: "CRM 123456-SP", issuedAt: daysAgo(2), expiresAt: inDays(28), status: "VALID" },
    { id: "pres-002", number: "RX-2026-000124", patientId: "pat-002", unitId: "unit-002", prescriberName: "Dra. Fernanda Marques", prescriberDoc: "CRM 234567-SP", issuedAt: daysAgo(3), expiresAt: inDays(27), status: "VALID" },
    { id: "pres-003", number: "RX-2026-000125", patientId: "pat-003", unitId: "unit-003", prescriberName: "Dr. Roberto Silva", prescriberDoc: "CRM 345678-SP", issuedAt: daysAgo(5), expiresAt: inDays(25), status: "PARTIAL" },
    { id: "pres-004", number: "RX-2026-000126", patientId: "pat-004", unitId: "unit-004", prescriberName: "Dra. Maria Angela", prescriberDoc: "CRM 456789-SP", issuedAt: daysAgo(10), expiresAt: inDays(20), status: "VALID" },
    { id: "pres-005", number: "RX-2026-000127", patientId: "pat-005", unitId: "unit-005", prescriberName: "Dr. Augusto Carvalho", prescriberDoc: "CRM 123456-SP", issuedAt: daysAgo(15), expiresAt: inDays(15), status: "DISPENSED" },
    { id: "pres-006", number: "RX-2026-000128", patientId: "pat-006", unitId: "unit-006", prescriberName: "Dra. Fernanda Marques", prescriberDoc: "CRM 234567-SP", issuedAt: daysAgo(20), expiresAt: inDays(10), status: "VALID" },
    { id: "pres-007", number: "RX-2026-000129", patientId: "pat-007", unitId: "unit-007", prescriberName: "Dr. Roberto Silva", prescriberDoc: "CRM 345678-SP", issuedAt: daysAgo(35), expiresAt: daysAgo(5), status: "EXPIRED" },
  ];
  for (const p of prescriptions) {
    await prisma.prescription.upsert({ where: { id: p.id }, update: p, create: p });
  }

  const dispList = [
    { id: "disp-001", patientId: "pat-001", unitId: "unit-001", userName: "Dr. Carlos Lima", createdAt: daysAgo(0), items: [{ productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }, { productName: "Paracetamol 750mg", productSku: "PAR-750", quantity: 10 }] },
    { id: "disp-002", patientId: "pat-002", unitId: "unit-002", userName: "Dra. Ana Souza", createdAt: daysAgo(0), items: [{ productName: "Amoxicilina 500mg", productSku: "AMX-500", quantity: 21 }] },
    { id: "disp-003", patientId: "pat-003", unitId: "unit-003", userName: "Dr. Carlos Lima", createdAt: daysAgo(0), items: [{ productName: "Losartana 50mg", productSku: "LOS-50", quantity: 30 }, { productName: "Omeprazol 20mg", productSku: "OME-20", quantity: 30 }, { productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 10 }] },
    { id: "disp-004", patientId: "pat-004", unitId: "unit-004", userName: "Farm. Beatriz", createdAt: daysAgo(1), items: [{ productName: "Metformina 500mg", productSku: "MET-500", quantity: 60 }, { productName: "Losartana 50mg", productSku: "LOS-50", quantity: 30 }] },
    { id: "disp-005", patientId: "pat-005", unitId: "unit-005", userName: "Dra. Ana Souza", createdAt: daysAgo(1), items: [{ productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }] },
    { id: "disp-006", patientId: "pat-006", unitId: "unit-006", userName: "Farm. Beatriz", createdAt: daysAgo(2), items: [{ productName: "Amoxicilina 500mg", productSku: "AMX-500", quantity: 21 }, { productName: "Paracetamol 750mg", productSku: "PAR-750", quantity: 10 }, { productName: "Omeprazol 20mg", productSku: "OME-20", quantity: 30 }, { productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }] },
    { id: "disp-007", patientId: "pat-007", unitId: "unit-007", userName: "Dr. Carlos Lima", createdAt: daysAgo(2), items: [{ productName: "Losartana 50mg", productSku: "LOS-50", quantity: 30 }, { productName: "Metformina 500mg", productSku: "MET-500", quantity: 60 }] },
    { id: "disp-008", patientId: "pat-008", unitId: "unit-001", userName: "Farm. Beatriz", createdAt: daysAgo(3), status: "CANCELED", items: [{ productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }] },
    { id: "disp-009", patientId: "pat-009", unitId: "unit-002", userName: "Dra. Ana Souza", createdAt: daysAgo(3), items: [{ productName: "Omeprazol 20mg", productSku: "OME-20", quantity: 30 }, { productName: "Losartana 50mg", productSku: "LOS-50", quantity: 30 }, { productName: "Paracetamol 750mg", productSku: "PAR-750", quantity: 10 }] },
    { id: "disp-010", patientId: "pat-010", unitId: "unit-003", userName: "Dr. Carlos Lima", createdAt: daysAgo(4), items: [{ productName: "Metformina 500mg", productSku: "MET-500", quantity: 60 }, { productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }] },
    { id: "disp-011", patientId: "pat-011", unitId: "unit-004", userName: "Farm. Beatriz", createdAt: daysAgo(4), items: [{ productName: "Amoxicilina 500mg", productSku: "AMX-500", quantity: 21 }] },
    { id: "disp-012", patientId: "pat-012", unitId: "unit-005", userName: "Dra. Ana Souza", createdAt: daysAgo(5), items: [{ productName: "Losartana 50mg", productSku: "LOS-50", quantity: 30 }, { productName: "Paracetamol 750mg", productSku: "PAR-750", quantity: 10 }] },
    { id: "disp-013", patientId: "pat-013", unitId: "unit-006", userName: "Dr. Carlos Lima", createdAt: daysAgo(5), items: [{ productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }, { productName: "Omeprazol 20mg", productSku: "OME-20", quantity: 30 }, { productName: "Metformina 500mg", productSku: "MET-500", quantity: 60 }] },
    { id: "disp-014", patientId: "pat-014", unitId: "unit-007", userName: "Farm. Beatriz", createdAt: daysAgo(6), items: [{ productName: "Dipirona 500mg", productSku: "DIP-500", quantity: 20 }] },
    { id: "disp-015", patientId: "pat-015", unitId: "unit-001", userName: "Dra. Ana Souza", createdAt: daysAgo(6), items: [{ productName: "Losartana 50mg", productSku: "LOS-50", quantity: 30 }, { productName: "Amoxicilina 500mg", productSku: "AMX-500", quantity: 21 }] },
  ];
  for (const d of dispList) {
    const patient = patients.find((p) => p.id === d.patientId);
    await prisma.dispensation.upsert({
      where: { id: d.id },
      update: {},
      create: {
        id: d.id,
        patientId: d.patientId,
        patientName: patient?.name ?? "—",
        unitId: d.unitId,
        userName: d.userName,
        status: (d as any).status ?? "COMPLETED",
        createdAt: d.createdAt,
        items: { create: d.items.map((i) => ({ productId: i.productSku, productName: i.productName, productSku: i.productSku, quantity: i.quantity })) },
      },
    });
  }

  const transfers = [
    { id: "trf-001", fromUnitId: "unit-008", toUnitId: "unit-001", status: "RECEIVED", requestedAt: daysAgo(10), receivedAt: daysAgo(7) },
    { id: "trf-002", fromUnitId: "unit-008", toUnitId: "unit-002", status: "SENT", requestedAt: daysAgo(4), sentAt: daysAgo(2) },
    { id: "trf-003", fromUnitId: "unit-005", toUnitId: "unit-003", status: "REQUESTED", requestedAt: daysAgo(1) },
    { id: "trf-004", fromUnitId: "unit-008", toUnitId: "unit-004", status: "RECEIVED", requestedAt: daysAgo(15), receivedAt: daysAgo(12) },
    { id: "trf-005", fromUnitId: "unit-006", toUnitId: "unit-007", status: "REJECTED", requestedAt: daysAgo(3), rejectedAt: daysAgo(2) },
  ];
  for (const t of transfers) {
    await prisma.transfer.upsert({
      where: { id: t.id },
      update: {},
      create: {
        ...t,
        items: { create: [{ productId: "DIP-500", productName: "Dipirona 500mg", quantity: 100 }, { productId: "PAR-750", productName: "Paracetamol 750mg", quantity: 50 }] },
      },
    });
  }

  const movements = [
    { type: "ENTRY_PURCHASE", productId: "DIP-500", productName: "Dipirona 500mg", unitId: "unit-001", unitName: "USF Palmital", userName: "Farm. Beatriz", quantity: 500, batchLot: "L2026-010" },
    { type: "DISPENSATION", productId: "PAR-750", productName: "Paracetamol 750mg", unitId: "unit-002", unitName: "USF Vila Barros", userName: "Dra. Ana Souza", quantity: -20 },
    { type: "LOSS_EXPIRED", productId: "AMX-500", productName: "Amoxicilina 500mg", unitId: "unit-004", unitName: "USF Castelo Branco", userName: "Farm. Beatriz", quantity: -15, reason: "Lote vencido", batchLot: "L2025-120" },
    { type: "ENTRY_TRANSFER", productId: "LOS-50", productName: "Losartana 50mg", unitId: "unit-007", unitName: "UPA Sul", userName: "Dr. Carlos Lima", quantity: 100, batchLot: "L2026-045" },
    { type: "ADJUSTMENT", productId: "OME-20", productName: "Omeprazol 20mg", unitId: "unit-005", unitName: "USF Aniz Badra", userName: "Farm. Beatriz", quantity: -3, reason: "Correção inventário" },
    { type: "ENTRY_DONATION", productId: "MET-500", productName: "Metformina 500mg", unitId: "unit-001", unitName: "USF Palmital", userName: "Farm. Beatriz", quantity: 200, batchLot: "L2026-050" },
  ];
  for (const m of movements) {
    await prisma.stockMovement.create({ data: m });
  }

  const notifications = [
    { type: "LOW_STOCK", title: "Estoque baixo", body: "Dipirona 500mg: 25 unidades na USF Palmital" },
    { type: "EXPIRING_SOON", title: "Lote próximo de vencer", body: "Lote L2026-045 (Amoxicilina) vence em 18 dias" },
    { type: "TRANSFER_PENDING", title: "Transferência pendente", body: "Solicitação de 3 itens para USF Vila Barros" },
    { type: "STOCK_CRITICAL", title: "Estoque crítico", body: "Losartana 50mg: cobertura 4 dias na UPA Sul", readAt: new Date() },
    { type: "SYSTEM", title: "Backup concluído", body: "Backup diário realizado às 02:00", readAt: new Date() },
  ];
  for (const n of notifications) {
    await prisma.notification.create({ data: n });
  }

  const prefs = [
    { type: "LOW_STOCK", email: true, push: true },
    { type: "EXPIRING_SOON", email: true, push: false },
    { type: "TRANSFER_PENDING", email: false, push: true },
    { type: "STOCK_CRITICAL", email: true, push: true },
    { type: "SYSTEM", email: false, push: false },
  ];
  for (const p of prefs) {
    await prisma.notificationPreference.upsert({ where: { type: p.type }, update: p, create: p });
  }

  console.log(`Seed OK. Admin id: ${admin.id}. UBS: ${ubsList.length}. Produtos: ${products.length}. Unidades: ${units.length}. Pacientes: ${patients.length}. Dispensações: ${dispList.length}. Cidadão demo: cidadao@teste.dev`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
