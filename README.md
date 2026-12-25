# 🔷 NIKER OS v5.0 - Sistema Comercial Empresarial

> **Zapatería Profesional** | Compras • Inventario • Ventas • Facturas | Sin modales, 100% funcional

## 📊 Características

✅ **Copilotitu**
- Modo comercial con contexto resumido de inventario y actividad
- Modo desarrollo con lectura de documentación y archivos de repositorios públicos de GitHub
- Clave del proveedor guardada únicamente en el backend
- Sin respuestas simuladas: requiere configurar proveedor y modelo

⚠️ **Estado del proyecto**
- El frontend incluye el acceso web a Copilotitu; los demás módulos comerciales todavía requieren implementación.
- No hay proyecto Android ni APK compilable en este repositorio.
- La facturación AFIP requiere integración y autorización reales; el endpoint actual no las proporciona.

## 🚀 Inicio Rápido

```bash
# 1. Clonar
git clone https://github.com/monfus13/niker-os-enterprise.git
cd niker-os-enterprise

# 2. Configurar y arrancar backend (Node.js 20.6+)
cd backend && npm install
cp .env.example .env
# Editar .env: definir un JWT_SECRET aleatorio de 32+ caracteres,
# GEMINI_API_KEY y GEMINI_MODEL disponibles para tu cuenta.
npm start
# → http://localhost:3000/api/health

# 3. Frontend (nueva terminal)
cd frontend && npm install && npm run dev
# → http://localhost:3001
```

El proveedor configurado es Gemini. La disponibilidad de modelos, límites y precios
depende de la cuenta y puede cambiar; verifica la cuota antes de usarlo. Las consultas
comerciales y el contexto enviado desde repositorios se envían al proveedor para generar
respuestas. El modo de desarrollo solo admite repositorios públicos de GitHub y está
sujeto a sus límites de lectura anónima.
La integración se basa en la API de Gemini y el SDK JavaScript público de
[Google Gen AI](https://github.com/googleapis/js-genai); el acceso a repositorios usa la
[API pública de GitHub](https://docs.github.com/en/rest/repos/contents).

## 🔑 Acceso local

```
Email: admin@niker.com
Password: admin
```

Estas cuentas se crean en una base nueva para pruebas locales; reemplázalas y gestiona
usuarios de producción antes de operar con datos reales.

## 🏗️ Estructura actual

```
niker-os-enterprise/
├── backend/          (API + persistencia JSON local)
└── frontend/         (Web de acceso a Copilotitu)
```

---

**v5.0** | 2026 | Sistema Comercial Profesional