import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const IS_VERCEL = Boolean(process.env.VERCEL);
const SEED_PATH = path.resolve(process.cwd(), 'data', 'store.json');
const DATA_DIR = IS_VERCEL ? '/tmp' : path.resolve(process.cwd(), 'data');
const STORE_PATH = IS_VERCEL ? '/tmp/dropzone-store.json' : path.join(DATA_DIR, 'store.json');

export const SNEAKER_SIZE_GUIDE = [
  { key: 'CL40', cl: '40 CL', eu: '41 EU', cm: '26.0 CM', us: '8 US' },
  { key: 'CL41', cl: '41 CL', eu: '42 EU', cm: '27.0 CM', us: '9 US' },
  { key: 'CL42', cl: '42 CL', eu: '43 EU', cm: '27.5 CM', us: '9.5 US' },
  { key: 'CL43', cl: '43 CL', eu: '44 EU', cm: '28.0 CM', us: '10 US' },
  { key: 'CL44', cl: '44 CL', eu: '45 EU', cm: '29.0 CM', us: '11 US' }
];

export const APPAREL_SIZE_GUIDE = [
  { key: 'S', cl: 'S', eu: 'S', cm: 'Pecho 112 cm / Largo 70 cm', us: 'S (Oversize USA)' },
  { key: 'M', cl: 'M', eu: 'M', cm: 'Pecho 118 cm / Largo 73 cm', us: 'M (Oversize USA)' },
  { key: 'L', cl: 'L', eu: 'L', cm: 'Pecho 124 cm / Largo 76 cm', us: 'L (Oversize USA)' },
  { key: 'XL', cl: 'XL', eu: 'XL', cm: 'Pecho 130 cm / Largo 79 cm', us: 'XL (Oversize USA)' }
];

export const BANK_DETAILS = {
  bank: 'Banco de Chile',
  accountType: 'Cuenta Corriente',
  accountNumber: '00-194-88271-04',
  holder: 'Dropzone CL Importaciones SpA',
  rut: '77.482.910-K',
  email: 'pagos@dropzone.cl'
};

function createSeedData() {
  const now = new Date().toISOString();
  return {
    products: [
      {
        id: 'dz-aj1-chicago',
        slug: 'air-retro-high-chicago-usa',
        name: 'Air Retro High OG "Chicago Drop"',
        brand: 'Jordan / Nike USA',
        category: 'Zapatillas',
        subCategory: 'High-Top',
        priceCLP: 189990,
        compareAtCLP: 219990,
        origin: 'Los Angeles, USA',
        badge: 'NUEVO DROP',
        published: true,
        description:
          'Silueta icónica importada directamente desde Los Angeles, California. Cuero premium de grano completo, unidad Air encapsulada y caja original USA verificada.',
        images: ['/images/sneaker-high-red.jpg'],
        variants: [
          { key: 'CL40', cl: '40 CL', eu: '41 EU', cm: '26.0 CM', label: '40 CL | 41 EU | 26 CM', stock: 3 },
          { key: 'CL41', cl: '41 CL', eu: '42 EU', cm: '27.0 CM', label: '41 CL | 42 EU | 27 CM', stock: 5 },
          { key: 'CL42', cl: '42 CL', eu: '43 EU', cm: '27.5 CM', label: '42 CL | 43 EU | 27.5 CM', stock: 2 },
          { key: 'CL43', cl: '43 CL', eu: '44 EU', cm: '28.0 CM', label: '43 CL | 44 EU | 28 CM', stock: 4 },
          { key: 'CL44', cl: '44 CL', eu: '45 EU', cm: '29.0 CM', label: '44 CL | 45 EU | 29 CM', stock: 0 }
        ],
        createdAt: now
      },
      {
        id: 'dz-dunk-panda',
        slug: 'court-low-monochrome-usa',
        name: 'Court Low "Black & White" USA',
        brand: 'Nike Sportswear USA',
        category: 'Zapatillas',
        subCategory: 'Low-Top',
        priceCLP: 129990,
        compareAtCLP: null,
        origin: 'New York, USA',
        badge: 'TOP VENTAS',
        published: true,
        description:
          'El clásico infaltable del streetwear neoyorquino. Construcción en cuero liso bicolor, entresuela de espuma ligera y tracción clásica de pivote.',
        images: ['/images/sneaker-low-panda.jpg'],
        variants: [
          { key: 'CL40', cl: '40 CL', eu: '41 EU', cm: '26.0 CM', label: '40 CL | 41 EU | 26 CM', stock: 6 },
          { key: 'CL41', cl: '41 CL', eu: '42 EU', cm: '27.0 CM', label: '41 CL | 42 EU | 27 CM', stock: 8 },
          { key: 'CL42', cl: '42 CL', eu: '43 EU', cm: '27.5 CM', label: '42 CL | 43 EU | 27.5 CM', stock: 4 },
          { key: 'CL43', cl: '43 CL', eu: '44 EU', cm: '28.0 CM', label: '43 CL | 44 EU | 28 CM', stock: 3 },
          { key: 'CL44', cl: '44 CL', eu: '45 EU', cm: '29.0 CM', label: '44 CL | 45 EU | 29 CM', stock: 2 }
        ],
        createdAt: now
      },
      {
        id: 'dz-runner-volt',
        slug: 'kinetic-runner-volt-usa',
        name: 'Kinetic Air Runner "Carbon Volt"',
        brand: 'Dropzone Lab USA',
        category: 'Zapatillas',
        subCategory: 'Tech Runner',
        priceCLP: 154990,
        compareAtCLP: 179990,
        origin: 'Miami, USA',
        badge: '-14% USA',
        published: true,
        description:
          'Zapatilla técnica de alto impacto con malla balística ripstop, cordones quick-lace y cápsulas de amortiguación en verde Volt. Diseñada para romper la calle.',
        images: ['/images/sneaker-runner-volt.jpg'],
        variants: [
          { key: 'CL40', cl: '40 CL', eu: '41 EU', cm: '26.0 CM', label: '40 CL | 41 EU | 26 CM', stock: 2 },
          { key: 'CL41', cl: '41 CL', eu: '42 EU', cm: '27.0 CM', label: '41 CL | 42 EU | 27 CM', stock: 4 },
          { key: 'CL42', cl: '42 CL', eu: '43 EU', cm: '27.5 CM', label: '42 CL | 43 EU | 27.5 CM', stock: 5 },
          { key: 'CL43', cl: '43 CL', eu: '44 EU', cm: '28.0 CM', label: '43 CL | 44 EU | 28 CM', stock: 1 },
          { key: 'CL44', cl: '44 CL', eu: '45 EU', cm: '29.0 CM', label: '44 CL | 45 EU | 29 CM', stock: 2 }
        ],
        createdAt: now
      },
      {
        id: 'dz-hoodie-washed',
        slug: 'heavyweight-boxy-hoodie-charcoal',
        name: 'Heavyweight Boxy Hoodie "Washed Carbon"',
        brand: 'Essentials / USA Street',
        category: 'Ropa',
        subCategory: 'Hoodies',
        priceCLP: 74990,
        compareAtCLP: 89990,
        origin: 'Los Angeles, USA',
        badge: '520 GSM',
        published: true,
        description:
          'Polerón de algodón americano de alto gramaje (520 GSM) con lavado vintage ácido y corte boxy oversize. Capucha doble sin costuras visibles.',
        images: ['/images/hoodie-black.jpg'],
        variants: [
          { key: 'S', cl: 'S', eu: 'S', cm: 'Pecho 112 cm', label: 'S (Calce Oversize USA)', stock: 4 },
          { key: 'M', cl: 'M', eu: 'M', cm: 'Pecho 118 cm', label: 'M (Calce Oversize USA)', stock: 7 },
          { key: 'L', cl: 'L', eu: 'L', cm: 'Pecho 124 cm', label: 'L (Calce Oversize USA)', stock: 5 },
          { key: 'XL', cl: 'XL', eu: 'XL', cm: 'Pecho 130 cm', label: 'XL (Calce Oversize USA)', stock: 2 }
        ],
        createdAt: now
      },
      {
        id: 'dz-tee-bauhaus',
        slug: 'heavy-tee-cream-archive',
        name: 'Archive Graphic Heavy Tee "Cream"',
        brand: 'Gallery Dept. Style USA',
        category: 'Ropa',
        subCategory: 'Poleras',
        priceCLP: 44990,
        compareAtCLP: null,
        origin: 'New York, USA',
        badge: 'LIMITED USA',
        published: true,
        description:
          'Polera heavyweight 300 GSM en tono crema hueso con estampado geométrico serigrafiado en espalda. Cuello acanalado grueso que no cede.',
        images: ['/images/tee-cream.jpg'],
        variants: [
          { key: 'S', cl: 'S', eu: 'S', cm: 'Pecho 110 cm', label: 'S (Calce Boxy USA)', stock: 6 },
          { key: 'M', cl: 'M', eu: 'M', cm: 'Pecho 116 cm', label: 'M (Calce Boxy USA)', stock: 9 },
          { key: 'L', cl: 'L', eu: 'L', cm: 'Pecho 122 cm', label: 'L (Calce Boxy USA)', stock: 4 },
          { key: 'XL', cl: 'XL', eu: 'XL', cm: 'Pecho 128 cm', label: 'XL (Calce Boxy USA)', stock: 0 }
        ],
        createdAt: now
      },
      {
        id: 'dz-court-shadow',
        slug: 'aero-court-85-shadow-mono-usa',
        name: 'Aero Court 85 "Shadow Mono" USA',
        brand: 'Nike Sportswear USA',
        category: 'Zapatillas',
        subCategory: 'Low-Top',
        priceCLP: 139990,
        compareAtCLP: 159990,
        origin: 'Los Angeles, USA',
        badge: 'DROP USA',
        published: true,
        description:
          'Edición importada de perfil bajo con cuero granulado de alta resistencia, lengüeta acolchada retro y suela cupsole cosida de máxima durabilidad.',
        images: ['/images/sneaker-low-panda.jpg'],
        variants: [
          { key: 'CL40', cl: '40 CL', eu: '41 EU', cm: '26.0 CM', label: '40 CL | 41 EU | 26 CM', stock: 4 },
          { key: 'CL41', cl: '41 CL', eu: '42 EU', cm: '27.0 CM', label: '41 CL | 42 EU | 27 CM', stock: 6 },
          { key: 'CL42', cl: '42 CL', eu: '43 EU', cm: '27.5 CM', label: '42 CL | 43 EU | 27.5 CM', stock: 5 },
          { key: 'CL43', cl: '43 CL', eu: '44 EU', cm: '28.0 CM', label: '43 CL | 44 EU | 28 CM', stock: 3 },
          { key: 'CL44', cl: '44 CL', eu: '45 EU', cm: '29.0 CM', label: '44 CL | 45 EU | 29 CM', stock: 2 }
        ],
        createdAt: now
      },
      {
        id: 'dz-zip-hoodie-obsidian',
        slug: 'heavyweight-zip-hoodie-obsidian-540g',
        name: 'Heavyweight Zip Hoodie "Obsidian 540G"',
        brand: 'Stüssy / USA Archive',
        category: 'Ropa',
        subCategory: 'Hoodies',
        priceCLP: 84990,
        compareAtCLP: 99990,
        origin: 'Chicago, USA',
        badge: '540 GSM',
        published: true,
        description:
          'Polerón con cierre metálico bidireccional YKK en algodón peinado americano de 540 GSM. Hombros caídos, pretina gruesa y lavado enzimático oscuro.',
        images: ['/images/hoodie-black.jpg'],
        variants: [
          { key: 'S', cl: 'S', eu: 'S', cm: 'Pecho 114 cm', label: 'S (Calce Oversize USA)', stock: 3 },
          { key: 'M', cl: 'M', eu: 'M', cm: 'Pecho 120 cm', label: 'M (Calce Oversize USA)', stock: 6 },
          { key: 'L', cl: 'L', eu: 'L', cm: 'Pecho 126 cm', label: 'L (Calce Oversize USA)', stock: 4 },
          { key: 'XL', cl: 'XL', eu: 'XL', cm: 'Pecho 132 cm', label: 'XL (Calce Oversize USA)', stock: 2 }
        ],
        createdAt: now
      },
      {
        id: 'dz-tee-boxy-heavy',
        slug: 'washed-boxy-pocket-tee-bone-usa',
        name: 'Washed Boxy Pocket Tee "Bone USA"',
        brand: 'Carhartt WIP / USA',
        category: 'Ropa',
        subCategory: 'Poleras',
        priceCLP: 39990,
        compareAtCLP: null,
        origin: 'Detroit, USA',
        badge: '310 GSM',
        published: true,
        description:
          'Polera boxy de jersey grueso 310 GSM con bolsillo frontal reforzado y costuras dobles. Algodón orgánico USA pre-encogido con caída estructurada.',
        images: ['/images/tee-cream.jpg'],
        variants: [
          { key: 'S', cl: 'S', eu: 'S', cm: 'Pecho 110 cm', label: 'S (Calce Boxy USA)', stock: 5 },
          { key: 'M', cl: 'M', eu: 'M', cm: 'Pecho 116 cm', label: 'M (Calce Boxy USA)', stock: 8 },
          { key: 'L', cl: 'L', eu: 'L', cm: 'Pecho 122 cm', label: 'L (Calce Boxy USA)', stock: 6 },
          { key: 'XL', cl: 'XL', eu: 'XL', cm: 'Pecho 128 cm', label: 'XL (Calce Boxy USA)', stock: 3 }
        ],
        createdAt: now
      },
      {
        id: 'dz-acc-crossbody',
        slug: 'utility-crossbody-bag-ballistic-black',
        name: 'Utility Crossbody Bag "Ballistic Black"',
        brand: 'Dropzone Lab USA',
        category: 'Accesorios',
        subCategory: 'Bolsos',
        priceCLP: 42990,
        compareAtCLP: 49990,
        origin: 'Los Angeles, USA',
        badge: 'CORDURA® USA',
        published: true,
        description:
          'Banano cruzado táctico fabricado en nylon balístico Cordura® repelente al agua. Cierres termosellados, hebilla anodizada de liberación rápida y compartimento acolchado.',
        images: ['/images/acc-crossbody.svg'],
        variants: [
          { key: 'UNICA', cl: 'Única', eu: 'One Size', cm: 'Ajustable', label: 'Talla Única USA', stock: 12 }
        ],
        createdAt: now
      },
      {
        id: 'dz-acc-beanie',
        slug: 'heavyweight-ribbed-beanie-charcoal',
        name: 'Heavyweight Ribbed Beanie "Charcoal"',
        brand: 'Carhartt / USA Street',
        category: 'Accesorios',
        subCategory: 'Gorros',
        priceCLP: 24990,
        compareAtCLP: null,
        origin: 'New York, USA',
        badge: 'TOP VENTAS',
        published: true,
        description:
          'Gorro tejido de punto acanalado grueso con doblez ancho y etiqueta tejida frontal. Calce térmico suave que mantiene su forma uso tras uso.',
        images: ['/images/acc-beanie.svg'],
        variants: [
          { key: 'UNICA', cl: 'Única', eu: 'One Size', cm: 'Ajustable', label: 'Talla Única USA', stock: 15 }
        ],
        createdAt: now
      },
      {
        id: 'dz-acc-cap',
        slug: 'ripstop-6-panel-cap-stealth-olive',
        name: 'Ripstop 6-Panel Cap "Stealth Olive"',
        brand: 'Dropzone Lab USA',
        category: 'Accesorios',
        subCategory: 'Gorros',
        priceCLP: 29990,
        compareAtCLP: 34990,
        origin: 'Miami, USA',
        badge: 'NUEVO DROP',
        published: true,
        description:
          'Jockey de 6 paneles en tela ripstop antidesgarro con visera pre-curvada, ojales bordados de ventilación y correa trasera ajustable con hebilla metálica.',
        images: ['/images/acc-cap.svg'],
        variants: [
          { key: 'UNICA', cl: 'Única', eu: 'One Size', cm: 'Ajustable', label: 'Talla Única USA', stock: 10 }
        ],
        createdAt: now
      },
      {
        id: 'dz-acc-socks',
        slug: 'heavyweight-crew-socks-3-pack-usa',
        name: 'Heavyweight Crew Socks 3-Pack USA',
        brand: 'Nike / USA Essentials',
        category: 'Accesorios',
        subCategory: 'Calcetines',
        priceCLP: 21990,
        compareAtCLP: null,
        origin: 'Portland, USA',
        badge: 'PACK X3',
        published: true,
        description:
          'Pack de 3 pares de calcetines altos deportivos (Bone, Charcoal y Obsidian) con planta acolchada de rizo, soporte en arco y puño acanalado de alta compresión.',
        images: ['/images/acc-socks.svg'],
        variants: [
          { key: 'UNICA', cl: 'Única', eu: 'One Size', cm: 'Ajustable', label: 'Talla Única USA', stock: 18 }
        ],
        createdAt: now
      }
    ],
    orders: [
      {
        id: 'ORD-2026-1001',
        buyOrder: 'DZ1001',
        customer: {
          name: 'Matías Valdivia',
          email: 'matias.valdivia@gmail.com',
          phone: '+56 9 8412 3390',
          rut: '19.482.110-4',
          region: 'Región Metropolitana',
          comuna: 'Providencia',
          address: 'Av. Nueva Providencia 1881, Depto 604'
        },
        items: [
          {
            productId: 'dz-aj1-chicago',
            name: 'Air Retro High OG "Chicago Drop"',
            variantKey: 'CL42',
            variantLabel: '42 CL | 43 EU | 27.5 CM',
            qty: 1,
            priceCLP: 189990,
            image: '/images/sneaker-high-red.jpg'
          }
        ],
        subtotalCLP: 189990,
        shippingCLP: 0,
        totalCLP: 189990,
        paymentMethod: 'WEBPAY_PLUS',
        status: 'PAGADO',
        stockDeducted: true,
        webpay: {
          authorizationCode: '1213',
          cardLast4: '6623',
          paymentTypeCode: 'VN',
          mode: 'INTEGRATION'
        },
        trackingCode: 'STX-9928174CL',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'ORD-2026-1002',
        buyOrder: 'DZ1002',
        customer: {
          name: 'Sofía Contreras',
          email: 'sofi.contreras@outlook.cl',
          phone: '+56 9 7721 9012',
          rut: '20.114.920-1',
          region: 'Valparaíso',
          comuna: 'Viña del Mar',
          address: 'Av. Libertad 940, Casa 3'
        },
        items: [
          {
            productId: 'dz-hoodie-washed',
            name: 'Heavyweight Boxy Hoodie "Washed Carbon"',
            variantKey: 'M',
            variantLabel: 'M (Calce Oversize USA)',
            qty: 1,
            priceCLP: 74990,
            image: '/images/hoodie-black.jpg'
          }
        ],
        subtotalCLP: 74990,
        shippingCLP: 5990,
        totalCLP: 80980,
        paymentMethod: 'TRANSFERENCIA',
        status: 'PENDIENTE_TRANSFERENCIA',
        stockDeducted: false,
        transferReceipt: {
          reference: 'TRF-88412 Banco Estado',
          submittedAt: new Date(Date.now() - 3600000 * 4).toISOString()
        },
        trackingCode: '',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 4).toISOString()
      }
    ]
  };
}

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    if (IS_VERCEL && fs.existsSync(SEED_PATH)) {
      fs.copyFileSync(SEED_PATH, STORE_PATH);
    } else {
      const seed = createSeedData();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    }
  }
}

export function readStore() {
  ensureStore();
  const raw = fs.readFileSync(STORE_PATH, 'utf8');
  return JSON.parse(raw);
}

export function writeStore(data) {
  ensureStore();
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getProducts(includeUnpublished = false) {
  const store = readStore();
  return includeUnpublished
    ? store.products
    : store.products.filter((p) => p.published);
}

export function getProductById(id) {
  const store = readStore();
  return store.products.find((p) => p.id === id) || null;
}

export function upsertProduct(payload) {
  const store = readStore();
  const id = payload.id || `dz-${crypto.randomBytes(4).toString('hex')}`;
  const existingIdx = store.products.findIndex((p) => p.id === id);
  const now = new Date().toISOString();

  const product = {
    id,
    slug:
      payload.slug ||
      payload.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, ''),
    name: payload.name,
    brand: payload.brand || 'Dropzone USA',
    category: payload.category || 'Zapatillas',
    subCategory: payload.subCategory || 'Drop USA',
    priceCLP: Number(payload.priceCLP) || 0,
    compareAtCLP: payload.compareAtCLP ? Number(payload.compareAtCLP) : null,
    origin: payload.origin || 'Los Angeles, USA',
    badge: payload.badge || '',
    published: payload.published !== undefined ? Boolean(payload.published) : true,
    description: payload.description || '',
    images:
      Array.isArray(payload.images) && payload.images.length > 0
        ? payload.images
        : ['/images/sneaker-low-panda.jpg'],
    variants: Array.isArray(payload.variants) ? payload.variants : [],
    createdAt: existingIdx >= 0 ? store.products[existingIdx].createdAt : now,
    updatedAt: now
  };

  if (existingIdx >= 0) {
    store.products[existingIdx] = product;
  } else {
    store.products.unshift(product);
  }
  writeStore(store);
  return product;
}

export function toggleProductPublished(id) {
  const store = readStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) return null;
  product.published = !product.published;
  product.updatedAt = new Date().toISOString();
  writeStore(store);
  return product;
}

export function updateProductStock(id, variantStocks) {
  const store = readStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) return null;
  product.variants = product.variants.map((v) => {
    if (Object.prototype.hasOwnProperty.call(variantStocks, v.key)) {
      return { ...v, stock: Math.max(0, Number(variantStocks[v.key]) || 0) };
    }
    return v;
  });
  product.updatedAt = new Date().toISOString();
  writeStore(store);
  return product;
}

export function deleteProduct(id) {
  const store = readStore();
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  if (store.products.length === before) return false;
  writeStore(store);
  return true;
}

export function validateCartStock(items) {
  const store = readStore();
  const resolvedItems = [];
  let subtotalCLP = 0;

  for (const item of items) {
    const product = store.products.find((p) => p.id === item.productId && p.published);
    if (!product) {
      throw new Error(`Producto no disponible: ${item.productId}`);
    }
    const variant = product.variants.find((v) => v.key === item.variantKey);
    if (!variant) {
      throw new Error(`Talla no válida para ${product.name}`);
    }
    const qty = Math.max(1, Number(item.qty) || 1);
    if (variant.stock < qty) {
      throw new Error(
        `Stock insuficiente para ${product.name} (${variant.label}). Disponible: ${variant.stock}`
      );
    }
    subtotalCLP += product.priceCLP * qty;
    resolvedItems.push({
      productId: product.id,
      name: product.name,
      variantKey: variant.key,
      variantLabel: variant.label,
      qty,
      priceCLP: product.priceCLP,
      image: product.images[0]
    });
  }

  return { resolvedItems, subtotalCLP };
}

export function calculateShippingCLP(subtotalCLP, region) {
  if (subtotalCLP >= 150000) return 0;
  if (region === 'Región Metropolitana') return 3990;
  return 5990;
}

export function createOrder(orderData) {
  const store = readStore();
  const seq = 1001 + store.orders.length;
  const order = {
    id: `ORD-2026-${seq}`,
    buyOrder: `DZ${seq}${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    ...orderData,
    stockDeducted: false,
    trackingCode: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  store.orders.unshift(order);
  writeStore(store);
  return order;
}

export function getOrderById(id) {
  const store = readStore();
  return store.orders.find((o) => o.id === id) || null;
}

export function getOrderByToken(token) {
  const store = readStore();
  return store.orders.find((o) => o.webpay?.token === token) || null;
}

export function updateOrder(id, updater) {
  const store = readStore();
  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx < 0) return null;
  const updated = typeof updater === 'function' ? updater(store.orders[idx]) : { ...store.orders[idx], ...updater };
  updated.updatedAt = new Date().toISOString();
  store.orders[idx] = updated;
  writeStore(store);
  return updated;
}

export function deductStockForOrder(orderId) {
  const store = readStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order || order.stockDeducted) return order;

  for (const item of order.items) {
    const product = store.products.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant = product.variants.find((v) => v.key === item.variantKey);
    if (variant) {
      variant.stock = Math.max(0, variant.stock - item.qty);
    }
  }
  order.stockDeducted = true;
  order.updatedAt = new Date().toISOString();
  writeStore(store);
  return order;
}

export function getAdminOverview() {
  const store = readStore();
  const paidStatuses = new Set(['PAGADO', 'ENVIADO', 'ENTREGADO']);
  const confirmedRevenueCLP = store.orders
    .filter((o) => paidStatuses.has(o.status))
    .reduce((sum, o) => sum + o.totalCLP, 0);

  const pendingTransfers = store.orders.filter((o) => o.status === 'PENDIENTE_TRANSFERENCIA').length;
  const toShipCount = store.orders.filter((o) => o.status === 'PAGADO').length;

  const lowStockAlerts = [];
  for (const p of store.products) {
    for (const v of p.variants) {
      if (v.stock <= 2) {
        lowStockAlerts.push({
          productId: p.id,
          productName: p.name,
          variantKey: v.key,
          variantLabel: v.label,
          stock: v.stock
        });
      }
    }
  }

  return {
    stats: {
      confirmedRevenueCLP,
      totalOrders: store.orders.length,
      pendingTransfers,
      toShipCount,
      publishedProducts: store.products.filter((p) => p.published).length,
      totalProducts: store.products.length,
      lowStockCount: lowStockAlerts.length
    },
    lowStockAlerts,
    orders: store.orders,
    products: store.products
  };
}
