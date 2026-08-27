const express = require('express')
const cors = require('cors')
const path = require('path')
const fs = require('fs')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const rateLimit = require('express-rate-limit')

const app = express()
const PORT = 3000
const JWT_SECRET = 'niker-enterprise-2026-secret'
const DB_PATH = path.join(__dirname, './db.json')

app.use(cors())
app.use(express.json({ limit: '50mb' }))

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })
app.use('/api/', limiter)

// ════════════════════════════════════════════════════════════
// DATABASE
// ════════════════════════════════════════════════════════════

class Database {
  constructor(path) { this.path = path; this.data = this.load() }
  
  load() {
    try {
      if (fs.existsSync(this.path)) return JSON.parse(fs.readFileSync(this.path, 'utf8'))
    } catch (e) { console.log('⚠️ DB corrupta, creando nueva...') }
    return this.default()
  }
  
  default() {
    return {
      users: [
        { id: '1', email: 'admin@niker.com', password: bcrypt.hashSync('admin', 10), nombre: 'Admin', rol: 'admin', estado: 'activo' },
        { id: '2', email: 'gerente@niker.com', password: bcrypt.hashSync('gerente', 10), nombre: 'Gerente', rol: 'gerente', estado: 'activo' },
        { id: '3', email: 'vendedor@niker.com', password: bcrypt.hashSync('vendedor', 10), nombre: 'Vendedor', rol: 'vendedor', estado: 'activo' }
      ],
      clientes: [],
      proveedores: [],
      productos: [],
      compras: [],
      inventario: [],
      facturas: [],
      auditoria: [],
      config: { empresa: 'NIKER CALZADOS S.A.', cuit: '20-12345678-9', puntoVenta: 1, proxNumeroFactura: 1, iva: 21 }
    }
  }
  
  save() {
    try {
      fs.writeFileSync(this.path, JSON.stringify(this.data, null, 2))
    } catch (e) {
      console.error('❌ Error guardando DB:', e.message)
    }
  }
}

const db = new Database(DB_PATH)
db.save()

// ════════════════════════════════════════════════════════════
// MIDDLEWARE
// ════════════════════════════════════════════════════════════

const verificarToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Token requerido' })
  try {
    req.usuario = jwt.verify(token, JWT_SECRET)
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido' })
  }
}

const registrarAuditoria = (accion, usuario_id, detalles) => {
  db.data.auditoria.push({
    id: Date.now().toString(),
    accion,
    usuario_id,
    detalles,
    timestamp: new Date().toISOString()
  })
  if (db.data.auditoria.length > 10000) db.data.auditoria = db.data.auditoria.slice(-5000)
  db.save()
}

// ════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body
    const user = db.data.users.find(u => u.email === email)
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Credenciales inválidas' })
    }
    const token = jwt.sign({ id: user.id, email, rol: user.rol, nombre: user.nombre }, JWT_SECRET, { expiresIn: '8h' })
    registrarAuditoria('LOGIN', user.id, { email })
    res.json({ success: true, token, usuario: { id: user.id, email, rol: user.rol, nombre: user.nombre } })
  } catch (err) {
    res.status(500).json({ error: 'Error interno' })
  }
})

app.get('/api/auth/me', verificarToken, (req, res) => {
  const user = db.data.users.find(u => u.id === req.usuario.id)
  res.json({ usuario: user })
})

// ════════════════════════════════════════════════════════════
// PROVEEDORES
// ════════════════════════════════════════════════════════════

app.get('/api/proveedores', verificarToken, (req, res) => {
  res.json({ data: db.data.proveedores, total: db.data.proveedores.length })
})

app.post('/api/proveedores', verificarToken, (req, res) => {
  try {
    const { nombre, email, telefono, cuit } = req.body
    if (!nombre) return res.status(400).json({ error: 'Nombre requerido' })
    const proveedor = {
      id: Date.now().toString(),
      nombre, email, telefono, cuit,
      estado: 'activo',
      fecha_creacion: new Date().toISOString()
    }
    db.data.proveedores.push(proveedor)
    registrarAuditoria('CREAR_PROVEEDOR', req.usuario.id, { proveedor_id: proveedor.id, nombre })
    db.save()
    res.status(201).json({ success: true, proveedor })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/proveedores/:id', verificarToken, (req, res) => {
  try {
    const proveedor = db.data.proveedores.find(p => p.id === req.params.id)
    if (!proveedor) return res.status(404).json({ error: 'Proveedor no encontrado' })
    Object.assign(proveedor, req.body)
    registrarAuditoria('EDITAR_PROVEEDOR', req.usuario.id, { proveedor_id: proveedor.id })
    db.save()
    res.json({ success: true, proveedor })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.delete('/api/proveedores/:id', verificarToken, (req, res) => {
  try {
    const idx = db.data.proveedores.findIndex(p => p.id === req.params.id)
    if (idx === -1) return res.status(404).json({ error: 'Proveedor no encontrado' })
    const proveedor = db.data.proveedores.splice(idx, 1)[0]
    registrarAuditoria('ELIMINAR_PROVEEDOR', req.usuario.id, { proveedor_id: proveedor.id })
    db.save()
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ════════════════════════════════════════════════════════════
// PRODUCTOS
// ════════════════════════════════════════════════════════════

app.get('/api/productos', verificarToken, (req, res) => {
  res.json({ data: db.data.productos, total: db.data.productos.length })
})

app.post('/api/productos', verificarToken, (req, res) => {
  try {
    const { nombre, sku, colores, talles, precio_lista, precio_sugerido } = req.body
    if (!nombre || !sku) return res.status(400).json({ error: 'Nombre y SKU obligatorios' })
    const producto = {
      id: Date.now().toString(),
      nombre, sku,
      colores: Array.isArray(colores) ? colores : [],
      talles: Array.isArray(talles) ? talles : [],
      precio_lista: parseFloat(precio_lista) || 0,
      precio_sugerido: parseFloat(precio_sugerido) || 0,
      estado: 'activo',
      fecha_creacion: new Date().toISOString()
    }
    db.data.productos.push(producto)
    registrarAuditoria('CREAR_PRODUCTO', req.usuario.id, { producto_id: producto.id, nombre })
    db.save()
    res.status(201).json({ success: true, producto })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/productos/:id', verificarToken, (req, res) => {
  try {
    const producto = db.data.productos.find(p => p.id === req.params.id)
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' })
    Object.assign(producto, req.body)
    registrarAuditoria('EDITAR_PRODUCTO', req.usuario.id, { producto_id: producto.id })
    db.save()
    res.json({ success: true, producto })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.delete('/api/productos/:id', verificarToken, (req, res) => {
  try {
    const idx = db.data.productos.findIndex(p => p.id === req.params.id)
    if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' })
    const producto = db.data.productos.splice(idx, 1)[0]
    registrarAuditoria('ELIMINAR_PRODUCTO', req.usuario.id, { producto_id: producto.id })
    db.save()
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ════════════════════════════════════════════════════════════
// COMPRAS
// ════════════════════════════════════════════════════════════

app.get('/api/compras', verificarToken, (req, res) => {
  const { fecha_inicio, fecha_fin } = req.query
  let compras = db.data.compras
  if (fecha_inicio && fecha_fin) {
    compras = compras.filter(c =>
      new Date(c.fecha_compra) >= new Date(fecha_inicio) &&
      new Date(c.fecha_compra) <= new Date(fecha_fin)
    )
  }
  res.json({ data: compras.reverse().slice(0, 50), total: compras.length })
})

app.post('/api/compras', verificarToken, (req, res) => {
  try {
    const { proveedor_id, items } = req.body
    if (!proveedor_id || !items || items.length === 0) {
      return res.status(400).json({ error: 'Proveedor e items requeridos' })
    }
    const proveedor = db.data.proveedores.find(p => p.id === proveedor_id)
    if (!proveedor) return res.status(404).json({ error: 'Proveedor no encontrado' })

    const compra = {
      id: `COMPRA-${Date.now()}`,
      fecha_compra: new Date().toISOString(),
      proveedor_id,
      proveedor_nombre: proveedor.nombre,
      items: [],
      total_pares: 0,
      total_compra: 0,
      estado: 'recibida',
      usuario_id: req.usuario.id
    }
    let totalCompra = 0, totalPares = 0

    for (const item of items) {
      const producto = db.data.productos.find(p => p.id === item.producto_id)
      if (!producto) return res.status(404).json({ error: 'Producto no encontrado' })
      const subtotal = item.cantidad_pares * item.precio_compra_final
      totalCompra += subtotal
      totalPares += item.cantidad_pares
      const numeroLote = `LOT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

      compra.items.push({
        id_linea: `LIN-${Date.now()}`,
        producto_id: item.producto_id,
        nombre: producto.nombre,
        color: item.color,
        talle: item.talle,
        cantidad_pares: item.cantidad_pares,
        precio_compra_final: item.precio_compra_final,
        subtotal,
        numero_lote: numeroLote
      })

      // Agregar a inventario
      db.data.inventario.push({
        id: `INV-${Date.now()}`,
        producto_id: item.producto_id,
        nombre: producto.nombre,
        color: item.color,
        talle: item.talle,
        cantidad_pares: item.cantidad_pares,
        costo_total: subtotal,
        numero_lote: numeroLote,
        fecha_entrada: new Date().toISOString(),
        precio_venta_lista: producto.precio_lista,
        precio_venta_sugerido: producto.precio_sugerido,
        estado: 'disponible'
      })
    }

    compra.total_pares = totalPares
    compra.total_compra = parseFloat(totalCompra.toFixed(2))
    db.data.compras.push(compra)
    registrarAuditoria('CREAR_COMPRA', req.usuario.id, { compra_id: compra.id, total: compra.total_compra })
    db.save()
    res.status(201).json({ success: true, compra })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ════════════════════════════════════════════════════════════
// INVENTARIO
// ════════════════════════════════════════════════════════════

app.get('/api/inventario', verificarToken, (req, res) => {
  const { color, talle } = req.query
  let inv = db.data.inventario.filter(i => i.estado === 'disponible')
  if (color) inv = inv.filter(i => i.color === color)
  if (talle) inv = inv.filter(i => i.talle === parseInt(talle))
  res.json({ data: inv, total: inv.length })
})

app.get('/api/inventario/stats', verificarToken, (req, res) => {
  const disponible = db.data.inventario.filter(i => i.estado === 'disponible').length
  const colores = [...new Set(db.data.inventario.map(i => i.color))]
  const pares = db.data.inventario.reduce((sum, i) => sum + i.cantidad_pares, 0)
  res.json({ items: disponible, colores_unicos: colores.length, pares_totales: pares })
})

// ════════════════════════════════════════════════════════════
// FACTURAS/VENTAS
// ════════════════════════════════════════════════════════════

app.get('/api/facturas', verificarToken, (req, res) => {
  const { fecha_inicio, fecha_fin } = req.query
  let facturas = db.data.facturas
  if (fecha_inicio && fecha_fin) {
    facturas = facturas.filter(f =>
      new Date(f.fecha_creacion) >= new Date(fecha_inicio) &&
      new Date(f.fecha_creacion) <= new Date(fecha_fin)
    )
  }
  res.json({ data: facturas.reverse().slice(0, 50), total: facturas.length })
})

app.post('/api/facturas', verificarToken, (req, res) => {
  try {
    const { cliente_id, items, tipo_venta = 'retail', descuento = 0 } = req.body
    if (!items || items.length === 0) return res.status(400).json({ error: 'Items requeridos' })

    let subtotal = 0
    const itemsDetalle = []

    for (const item of items) {
      const inv = db.data.inventario.find(i =>
        i.producto_id === item.producto_id &&
        i.color === item.color &&
        i.talle === item.talle &&
        i.estado === 'disponible'
      )
      if (!inv || inv.cantidad_pares < item.cantidad) {
        return res.status(400).json({ error: `Stock insuficiente: ${item.nombre}` })
      }
      const precio = tipo_venta === 'mayorista' ? inv.precio_venta_lista : inv.precio_venta_sugerido
      const linea_total = precio * item.cantidad
      subtotal += linea_total
      itemsDetalle.push({
        producto_id: item.producto_id,
        nombre: item.nombre,
        color: item.color,
        talle: item.talle,
        cantidad: item.cantidad,
        precio,
        total: parseFloat(linea_total.toFixed(2))
      })
      inv.cantidad_pares -= item.cantidad
    }

    subtotal -= descuento
    const config = db.data.config
    const ivaCalc = (subtotal * config.iva) / 100
    const total = subtotal + ivaCalc

    const factura = {
      id: Date.now().toString(),
      numero_afip: `${String(config.puntoVenta).padStart(4, '0')}-${String(config.proxNumeroFactura).padStart(8, '0')}`,
      cliente_id,
      cliente_nombre: cliente_id ? (db.data.clientes.find(c => c.id === cliente_id)?.nombre || 'Anónimo') : 'Anónimo',
      tipo_venta,
      items: itemsDetalle,
      subtotal: parseFloat(subtotal.toFixed(2)),
      descuento: parseFloat(descuento.toFixed(2)),
      iva: parseFloat(ivaCalc.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      estado: 'autorizada',
      usuario_id: req.usuario.id,
      fecha_creacion: new Date().toISOString()
    }
    config.proxNumeroFactura++
    db.data.facturas.push(factura)
    registrarAuditoria('CREAR_FACTURA', req.usuario.id, { factura_id: factura.id, total: factura.total })
    db.save()
    res.status(201).json({ success: true, factura })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ════════════════════════════════════════════════════════════
// HEALTH CHECK
// ════════════════════════════════════════════════════════════

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '5.0.0',
    database: {
      usuarios: db.data.users.length,
      clientes: db.data.clientes.length,
      proveedores: db.data.proveedores.length,
      productos: db.data.productos.length,
      compras: db.data.compras.length,
      inventario: db.data.inventario.length,
      facturas: db.data.facturas.length
    }
  })
})

app.listen(PORT, () => {
  console.log('\n╔════════════════════════════════════════╗')
  console.log('║   ✅ NIKER OS v5.0 - BACKEND LISTO   ║')
  console.log('╚════════════════════════════════════════╝\n')
  console.log(`📍 API: http://localhost:${PORT}/api/health`)
  console.log(`📍 Red: http://192.168.0.4:${PORT}/api/health\n`)
})

module.exports = app
