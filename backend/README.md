# Backend NIKER OS v5.0

## 🚀 Inicio Rápido

```bash
cd backend
npm install
npm start
```

**Puerto:** 3000
**URL:** http://localhost:3000/api

## 📚 Endpoints

### Autenticación
- `POST /api/auth/login` - Login con JWT
- `GET /api/auth/me` - Obtener usuario actual

### Proveedores
- `GET /api/proveedores` - Listar
- `POST /api/proveedores` - Crear
- `PUT /api/proveedores/:id` - Editar
- `DELETE /api/proveedores/:id` - Eliminar

### Productos
- `GET /api/productos` - Listar
- `POST /api/productos` - Crear
- `PUT /api/productos/:id` - Editar
- `DELETE /api/productos/:id` - Eliminar

### Compras
- `GET /api/compras` - Listar
- `POST /api/compras` - Crear con items

### Inventario
- `GET /api/inventario` - Stock disponible
- `GET /api/inventario/stats` - Estadísticas

### Facturas
- `GET /api/facturas` - Listar
- `POST /api/facturas` - Crear venta

### Health
- `GET /api/health` - Estado del sistema

## 🔑 Credenciales Demo

```
admin@niker.com / admin
gerente@niker.com / gerente
vendedor@niker.com / vendedor
```
