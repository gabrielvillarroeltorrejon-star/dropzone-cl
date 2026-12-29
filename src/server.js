import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  APPAREL_SIZE_GUIDE,
  BANK_DETAILS,
  SNEAKER_SIZE_GUIDE,
  calculateShippingCLP,
  createOrder,
  deductStockForOrder,
  deleteProduct,
  getAdminOverview,
  getOrderById,
  getOrderByToken,
  getProducts,
  toggleProductPublished,
  updateOrder,
  updateProductStock,
  upsertProduct,
  validateCartStock
} from './db.js';
import {
  commitWebpayTransaction,
  createWebpayTransaction,
  getTransbankConfig
} from './transbank.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'dropzone2026';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dropzone-cl-dev-secret-2026';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

function signSession(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySession(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isAdminAuthenticated(req) {
  const cookies = parseCookies(req);
  const session = verifySession(cookies.dz_admin);
  return Boolean(session && session.role === 'admin');
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const ct = req.headers['content-type'] || '';
      if (ct.includes('application/json')) {
        try {
          resolve(raw ? JSON.parse(raw) : {});
        } catch {
          reject(new Error('JSON inválido'));
        }
      } else if (ct.includes('application/x-www-form-urlencoded')) {
        const params = new URLSearchParams(raw);
        const obj = {};
        for (const [k, v] of params.entries()) obj[k] = v;
        resolve(obj);
      } else {
        resolve(raw);
      }
    });
    req.on('error', reject);
  });
}

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime });
  fs.createReadStream(filePath).pipe(res);
}

export default async function handleRequest(req, res) {
  try {
    const parsedUrl = new URL(req.url, getBaseUrl(req));
    const pathname = parsedUrl.pathname;
    const method = req.method || 'GET';

    // --- PUBLIC API ---
    if (pathname === '/api/products' && method === 'GET') {
      return sendJson(res, 200, {
        products: getProducts(false),
        sizeGuides: {
          sneakers: SNEAKER_SIZE_GUIDE,
          apparel: APPAREL_SIZE_GUIDE
        },
        bankDetails: BANK_DETAILS
      });
    }

    if (pathname === '/api/orders/webpay' && method === 'POST') {
      const body = await readBody(req);
      const { customer, items } = body;
      if (!customer?.name || !customer?.email || !customer?.region || !customer?.address) {
        return sendJson(res, 400, { error: 'Completa tus datos de despacho y contacto.' });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return sendJson(res, 400, { error: 'Tu carrito está vacío.' });
      }

      const { resolvedItems, subtotalCLP } = validateCartStock(items);
      const shippingCLP = calculateShippingCLP(subtotalCLP, customer.region);
      const totalCLP = subtotalCLP + shippingCLP;

      const order = createOrder({
        customer,
        items: resolvedItems,
        subtotalCLP,
        shippingCLP,
        totalCLP,
        paymentMethod: 'WEBPAY_PLUS',
        status: 'PENDIENTE_WEBPAY'
      });

      const baseUrl = getBaseUrl(req);
      const tbk = await createWebpayTransaction({
        buyOrder: order.buyOrder,
        sessionId: order.id,
        amount: totalCLP,
        returnUrl: `${baseUrl}/api/webpay/return`,
        baseUrl
      });

      updateOrder(order.id, {
        webpay: {
          token: tbk.token,
          mode: tbk.mode
        }
      });

      return sendJson(res, 200, {
        orderId: order.id,
        url: tbk.url,
        token: tbk.token,
        mode: tbk.mode
      });
    }

    if (pathname === '/api/webpay/return' && (method === 'POST' || method === 'GET')) {
      const params =
        method === 'POST' ? await readBody(req) : Object.fromEntries(parsedUrl.searchParams.entries());

      const tokenWs = params.token_ws;
      const tbkToken = params.TBK_TOKEN;

      // Usuario anuló en el formulario de Webpay
      if (!tokenWs && tbkToken) {
        const cancelledOrder = getOrderByToken(tbkToken);
        if (cancelledOrder) {
          updateOrder(cancelledOrder.id, { status: 'ANULADO' });
          return redirect(res, `/checkout/result?order=${encodeURIComponent(cancelledOrder.id)}&status=cancelled`);
        }
        return redirect(res, '/checkout/result?status=cancelled');
      }

      if (!tokenWs) {
        return redirect(res, '/checkout/result?status=error');
      }

      const order = getOrderByToken(tokenWs);
      if (!order) {
        return redirect(res, '/checkout/result?status=not_found');
      }

      if (params.sandboxAction === 'reject') {
        updateOrder(order.id, { status: 'RECHAZADO' });
        return redirect(res, `/checkout/result?order=${encodeURIComponent(order.id)}&status=rejected`);
      }

      const commit = await commitWebpayTransaction(tokenWs);
      const authorized = commit.response_code === 0 && commit.status === 'AUTHORIZED';

      if (authorized) {
        updateOrder(order.id, (prev) => ({
          ...prev,
          status: 'PAGADO',
          webpay: {
            ...prev.webpay,
            authorizationCode: commit.authorization_code,
            cardLast4: commit.card_detail?.card_number || '6623',
            paymentTypeCode: commit.payment_type_code || 'VN',
            mode: commit.mode || prev.webpay?.mode
          }
        }));
        deductStockForOrder(order.id);
        return redirect(res, `/checkout/result?order=${encodeURIComponent(order.id)}&status=success`);
      }

      updateOrder(order.id, { status: 'RECHAZADO' });
      return redirect(res, `/checkout/result?order=${encodeURIComponent(order.id)}&status=rejected`);
    }

    if (pathname === '/api/orders/transfer' && method === 'POST') {
      const body = await readBody(req);
      const { customer, items } = body;
      if (!customer?.name || !customer?.email || !customer?.region || !customer?.address) {
        return sendJson(res, 400, { error: 'Completa tus datos de despacho y contacto.' });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return sendJson(res, 400, { error: 'Tu carrito está vacío.' });
      }

      const { resolvedItems, subtotalCLP } = validateCartStock(items);
      const shippingCLP = calculateShippingCLP(subtotalCLP, customer.region);
      const totalCLP = subtotalCLP + shippingCLP;

      const order = createOrder({
        customer,
        items: resolvedItems,
        subtotalCLP,
        shippingCLP,
        totalCLP,
        paymentMethod: 'TRANSFERENCIA',
        status: 'PENDIENTE_TRANSFERENCIA'
      });

      return sendJson(res, 200, {
        order,
        bankDetails: BANK_DETAILS
      });
    }

    if (pathname.startsWith('/api/orders/') && pathname.endsWith('/receipt') && method === 'POST') {
      const orderId = pathname.split('/')[3];
      const body = await readBody(req);
      const updated = updateOrder(orderId, {
        transferReceipt: {
          reference: String(body.reference || '').trim(),
          submittedAt: new Date().toISOString()
        }
      });
      if (!updated) return sendJson(res, 404, { error: 'Orden no encontrada' });
      return sendJson(res, 200, { ok: true, order: updated });
    }

    if (pathname.startsWith('/api/orders/') && method === 'GET') {
      const orderId = pathname.split('/')[3];
      const order = getOrderById(orderId);
      if (!order) return sendJson(res, 404, { error: 'Orden no encontrada' });
      return sendJson(res, 200, { order, bankDetails: BANK_DETAILS });
    }

    // --- ADMIN AUTH ---
    if (pathname === '/api/admin/login' && method === 'POST') {
      const body = await readBody(req);
      if (body.password !== ADMIN_PASSWORD) {
        return sendJson(res, 401, { error: 'Contraseña incorrecta' });
      }
      const token = signSession({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 24 });
      return sendJson(
        res,
        200,
        { ok: true },
        {
          'Set-Cookie': `dz_admin=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`
        }
      );
    }

    if (pathname === '/api/admin/logout' && method === 'POST') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': 'dz_admin=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0' }
      );
    }

    if (pathname === '/api/admin/me' && method === 'GET') {
      return sendJson(res, 200, { authenticated: isAdminAuthenticated(req) });
    }

    // --- PROTECTED ADMIN API ---
    if (pathname.startsWith('/api/admin/')) {
      if (!isAdminAuthenticated(req)) {
        return sendJson(res, 401, { error: 'No autorizado' });
      }

      if (pathname === '/api/admin/overview' && method === 'GET') {
        const overview = getAdminOverview();
        const tbk = getTransbankConfig();
        return sendJson(res, 200, {
          ...overview,
          transbank: {
            environment: tbk.environment,
            commerceCode: tbk.commerceCode
          },
          bankDetails: BANK_DETAILS
        });
      }

      if (pathname === '/api/admin/products' && method === 'POST') {
        const body = await readBody(req);
        if (!body.name || !body.priceCLP) {
          return sendJson(res, 400, { error: 'Nombre y precio en CLP son obligatorios' });
        }
        const product = upsertProduct(body);
        return sendJson(res, 200, { product });
      }

      if (pathname.match(/^\/api\/admin\/products\/[^/]+\/toggle$/) && method === 'PATCH') {
        const id = pathname.split('/')[4];
        const product = toggleProductPublished(id);
        if (!product) return sendJson(res, 404, { error: 'Producto no encontrado' });
        return sendJson(res, 200, { product });
      }

      if (pathname.match(/^\/api\/admin\/products\/[^/]+\/stock$/) && method === 'PATCH') {
        const id = pathname.split('/')[4];
        const body = await readBody(req);
        const product = updateProductStock(id, body.stocks || {});
        if (!product) return sendJson(res, 404, { error: 'Producto no encontrado' });
        return sendJson(res, 200, { product });
      }

      if (pathname.match(/^\/api\/admin\/products\/[^/]+$/) && method === 'DELETE') {
        const id = pathname.split('/')[4];
        const ok = deleteProduct(id);
        if (!ok) return sendJson(res, 404, { error: 'Producto no encontrado' });
        return sendJson(res, 200, { ok: true });
      }

      if (pathname.match(/^\/api\/admin\/orders\/[^/]+\/status$/) && method === 'PATCH') {
        const id = pathname.split('/')[4];
        const body = await readBody(req);
        const allowed = new Set([
          'PENDIENTE_TRANSFERENCIA',
          'PAGADO',
          'ENVIADO',
          'ENTREGADO',
          'ANULADO'
        ]);
        if (!allowed.has(body.status)) {
          return sendJson(res, 400, { error: 'Estado inválido' });
        }
        let order = updateOrder(id, (prev) => ({
          ...prev,
          status: body.status,
          trackingCode: body.trackingCode !== undefined ? body.trackingCode : prev.trackingCode
        }));
        if (!order) return sendJson(res, 404, { error: 'Orden no encontrada' });

        if ((body.status === 'PAGADO' || body.status === 'ENVIADO') && !order.stockDeducted) {
          order = deductStockForOrder(order.id);
        }
        return sendJson(res, 200, { order });
      }
    }

    // --- FRONTEND ROUTES & STATIC ASSETS ---
    if (pathname === '/' || pathname === '/index.html') {
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
    }
    if (pathname === '/admin' || pathname === '/admin.html') {
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'admin.html'));
    }
    if (pathname === '/checkout/result') {
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'result.html'));
    }
    if (pathname === '/webpay-sandbox') {
      if (method === 'POST') {
        const params = await readBody(req);
        const tokenWs = params.token_ws || '';
        return redirect(res, `/webpay-sandbox?token_ws=${encodeURIComponent(tokenWs)}`);
      }
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'webpay-sandbox.html'));
    }

    if (pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Prevent path traversal for static files
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(PUBLIC_DIR, safePath);
    if (fullPath.startsWith(PUBLIC_DIR)) {
      return serveStaticFile(res, fullPath);
    }

    res.writeHead(404);
    res.end('Not Found');
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: err.message || 'Error interno del servidor' });
  }
}

if (!process.env.VERCEL) {
  const server = http.createServer(handleRequest);
  server.listen(PORT, '0.0.0.0', () => {
    const tbk = getTransbankConfig();
    console.log(`Dropzone CL corriendo en http://localhost:${PORT}`);
    console.log(`Transbank Webpay Plus modo: ${tbk.environment.toUpperCase()} (${tbk.commerceCode})`);
  });
}
