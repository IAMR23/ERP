import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { ArrowRightLeft, Banknote, BookOpen, Building2, ClipboardCheck, ClipboardList, Boxes, CreditCard, FolderTree, Home, ImagePlus, KeyRound, Landmark, LogOut, MapPin, PackagePlus, Plus, ReceiptText, Scale, ShieldCheck, Split, Trash2, Truck, UsersRound, WalletCards, Warehouse as WarehouseIcon } from "lucide-react";
import { api, getSession, setSession, } from "./api";
function useSessionState() {
    const [session, update] = useState(() => getSession());
    const set = (value) => {
        setSession(value);
        update(value);
    };
    return [session, set];
}
export function App() {
    const [session, setSessionValue] = useSessionState();
    return (_jsxs(Routes, { children: [_jsx(Route, { path: "/login", element: _jsx(LoginPage, { onLogin: setSessionValue }) }), _jsx(Route, { path: "/*", element: session ? _jsx(Shell, { session: session, onLogout: () => setSessionValue(null) }) : _jsx(Navigate, { to: "/login" }) })] }));
}
function LoginPage({ onLogin }) {
    const [email, setEmail] = useState(import.meta.env.VITE_DEMO_EMAIL ?? "admin@example.com");
    const [password, setPassword] = useState(import.meta.env.VITE_DEMO_PASSWORD ?? "");
    const [error, setError] = useState("");
    const navigate = useNavigate();
    async function submit(event) {
        event.preventDefault();
        setError("");
        try {
            const session = await api("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });
            onLogin(session);
            navigate("/");
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "No se pudo iniciar sesion.");
        }
    }
    return (_jsx("main", { className: "login-page", children: _jsxs("form", { className: "login-card form", onSubmit: submit, children: [_jsxs("div", { children: [_jsx("h1", { className: "login-title", children: "POS Administrativo" }), _jsx("p", { className: "muted", children: "Acceso seguro por tenant" })] }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsx(Field, { label: "Correo", children: _jsx("input", { className: "input", value: email, type: "email", required: true, onChange: (e) => setEmail(e.target.value) }) }), _jsx(Field, { label: "Contrasena", children: _jsx("input", { className: "input", value: password, type: "password", required: true, onChange: (e) => setPassword(e.target.value) }) }), _jsxs("button", { className: "btn btn--brand", type: "submit", children: [_jsx(KeyRound, { size: 18 }), " Entrar"] })] }) }));
}
function Shell({ session, onLogout }) {
    const links = [
        ["/", "Dashboard", Home],
        ["/payment-methods", "Formas de pago", WalletCards],
        ["/customer-types", "Tipos de cliente", UsersRound],
        ["/companies", "Empresas", Building2],
        ["/branches", "Sucursales", MapPin],
        ["/roles", "Roles", ShieldCheck],
        ["/categories", "Categorias", FolderTree],
        ["/subcategories", "Subcategorias", FolderTree],
        ["/items", "Productos y servicios", PackagePlus],
        ["/people", "Personas", UsersRound],
        ["/sales", "Ventas", ReceiptText],
        ["/suppliers", "Proveedores", UsersRound],
        ["/warehouses", "Bodegas", WarehouseIcon],
        ["/inventory", "Existencias", Boxes],
        ["/stock-entries", "Ingresos", ClipboardList],
        ["/kardex", "Kardex", BookOpen],
        ["/transfers", "Transferencias", ArrowRightLeft],
        ["/adjustments", "Ajustes", Scale],
        ["/counts", "Conteos", ClipboardCheck]
    ];
    return (_jsxs("div", { className: "app-shell", children: [_jsxs("aside", { className: "sidebar", children: [_jsx("div", { className: "sidebar__brand", children: "MASCOTA URBANA POS" }), _jsx("nav", { className: "sidebar__nav", children: links.map(([to, label, Icon]) => (_jsxs(NavLink, { to: to, className: ({ isActive }) => `sidebar__link${isActive ? " sidebar__link--active" : ""}`, children: [_jsx(Icon, { size: 18 }), " ", label] }, to))) })] }), _jsxs("div", { className: "main-area", children: [_jsxs("header", { className: "topbar", children: [_jsxs("div", { children: [_jsx("strong", { children: session.user.name }), _jsx("div", { className: "muted", children: session.user.email })] }), _jsxs("button", { className: "btn btn--secondary", type: "button", onClick: onLogout, children: [_jsx(LogOut, { size: 18 }), " Salir"] })] }), _jsx("main", { className: "page", children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Dashboard, {}) }), _jsx(Route, { path: "payment-methods", element: _jsx(PaymentMethodsPage, {}) }), _jsx(Route, { path: "customer-types", element: _jsx(CustomerTypesPage, {}) }), _jsx(Route, { path: "companies", element: _jsx(CompaniesPage, {}) }), _jsx(Route, { path: "branches", element: _jsx(BranchesPage, {}) }), _jsx(Route, { path: "roles", element: _jsx(RolesPage, {}) }), _jsx(Route, { path: "categories", element: _jsx(CategoriesPage, {}) }), _jsx(Route, { path: "subcategories", element: _jsx(SubcategoriesPage, {}) }), _jsx(Route, { path: "items", element: _jsx(ItemsPage, {}) }), _jsx(Route, { path: "items/:id", element: _jsx(ItemDetailPage, {}) }), _jsx(Route, { path: "people", element: _jsx(PeoplePage, {}) }), _jsx(Route, { path: "sales", element: _jsx(SalesPage, {}) }), _jsx(Route, { path: "suppliers", element: _jsx(SuppliersPage, {}) }), _jsx(Route, { path: "warehouses", element: _jsx(WarehousesPage, {}) }), _jsx(Route, { path: "inventory", element: _jsx(InventoryBalancesPage, {}) }), _jsx(Route, { path: "stock-entries", element: _jsx(StockEntriesPage, {}) }), _jsx(Route, { path: "kardex", element: _jsx(KardexPage, {}) }), _jsx(Route, { path: "transfers", element: _jsx(TransfersPage, {}) }), _jsx(Route, { path: "adjustments", element: _jsx(AdjustmentsPage, {}) }), _jsx(Route, { path: "counts", element: _jsx(CountsPage, {}) }), _jsx(Route, { path: "403", element: _jsx(SimplePage, { title: "403", text: "No tienes permisos para esta pagina." }) }), _jsx(Route, { path: "*", element: _jsx(SimplePage, { title: "404", text: "La pagina solicitada no existe." }) })] }) })] })] }));
}
function PageHeader({ title, action }) {
    return (_jsxs("div", { className: "page-header", children: [_jsxs("div", { children: [_jsxs("div", { className: "breadcrumbs", children: ["Inicio / ", title] }), _jsx("h1", { className: "page-title", children: title })] }), action] }));
}
function Field({ label, children }) {
    return (_jsxs("label", { className: "field", children: [_jsx("span", { children: label }), children] }));
}
function StatusBadge({ status }) {
    return _jsx("span", { className: `badge ${status === "ACTIVE" ? "badge--active" : "badge--inactive"}`, children: status === "ACTIVE" ? "Activo" : "Inactivo" });
}
function Dashboard() {
    return (_jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Dashboard" }), _jsxs("div", { className: "stat-grid", children: [_jsxs("div", { className: "card", children: [_jsx("strong", { children: "Base funcional" }), _jsx("p", { className: "muted", children: "Auth, tenant, empresas, sucursales, roles, catalogo, proveedores e inventario." })] }), _jsxs("div", { className: "card", children: [_jsx("strong", { children: "Inventario" }), _jsx("p", { className: "muted", children: "Ingresos, kardex, transferencias, ajustes, conteos y costo promedio movil." })] })] })] }));
}
const paymentMethods = [
    {
        code: "TRANSFER",
        name: "Transferencia",
        Icon: Landmark,
        settlement: "Conciliacion bancaria",
        proof: "Numero de comprobante",
        availability: "Activo en caja y ventas"
    },
    {
        code: "CASH",
        name: "Efectivo",
        Icon: Banknote,
        settlement: "Cierre de caja",
        proof: "No requiere comprobante",
        availability: "Activo en caja"
    },
    {
        code: "CREDIT_CARD",
        name: "Tarjeta de credito",
        Icon: CreditCard,
        settlement: "Voucher / lote POS",
        proof: "Numero de autorizacion",
        availability: "Activo en caja y ventas"
    },
    {
        code: "DEBIT_CARD",
        name: "Tarjeta de debito",
        Icon: CreditCard,
        settlement: "Voucher / lote POS",
        proof: "Numero de autorizacion",
        availability: "Activo en caja y ventas"
    },
    {
        code: "SPLIT",
        name: "Pagos compartidos",
        Icon: Split,
        settlement: "Detalle por forma aplicada",
        proof: "Multiples comprobantes",
        availability: "Activo en ventas"
    }
];
function PaymentMethodsPage() {
    return (_jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Formas de pago" }), _jsx("div", { className: "payment-method-grid", children: paymentMethods.map((method) => (_jsxs("article", { className: "payment-method-card", children: [_jsx("div", { className: "payment-method-card__icon", children: _jsx(method.Icon, { size: 22 }) }), _jsxs("div", { children: [_jsx("strong", { children: method.name }), _jsx("p", { className: "muted", children: method.availability })] })] }, method.code))) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Codigo" }), _jsx("th", { children: "Forma de pago" }), _jsx("th", { children: "Validacion" }), _jsx("th", { children: "Conciliacion" }), _jsx("th", { children: "Estado" })] }) }), _jsx("tbody", { children: paymentMethods.map((method) => (_jsxs("tr", { children: [_jsx("td", { children: method.code }), _jsx("td", { children: method.name }), _jsx("td", { children: method.proof }), _jsx("td", { children: method.settlement }), _jsx("td", { children: _jsx(StatusBadge, { status: "ACTIVE" }) })] }, method.code))) })] }) })] }));
}
const customerTypes = [
    {
        code: "WHOLESALE",
        name: "Mayorista",
        Icon: Building2,
        pricing: "Precio por volumen",
        scope: "Clientes con compras recurrentes o por cantidad",
        availability: "Activo en ventas"
    },
    {
        code: "RETAIL",
        name: "Minorista",
        Icon: UsersRound,
        pricing: "Precio regular",
        scope: "Clientes de compra ocasional o por unidad",
        availability: "Activo en ventas"
    },
    {
        code: "FINAL_CONSUMER",
        name: "Consumidor final",
        Icon: Home,
        pricing: "Precio final",
        scope: "Ventas sin datos fiscales completos",
        availability: "Activo en caja y ventas"
    }
];
function CustomerTypesPage() {
    return (_jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Tipos de cliente" }), _jsx("div", { className: "payment-method-grid", children: customerTypes.map((type) => (_jsxs("article", { className: "payment-method-card", children: [_jsx("div", { className: "payment-method-card__icon", children: _jsx(type.Icon, { size: 22 }) }), _jsxs("div", { children: [_jsx("strong", { children: type.name }), _jsx("p", { className: "muted", children: type.scope })] })] }, type.code))) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Codigo" }), _jsx("th", { children: "Tipo de cliente" }), _jsx("th", { children: "Aplicacion" }), _jsx("th", { children: "Precio" }), _jsx("th", { children: "Estado" })] }) }), _jsx("tbody", { children: customerTypes.map((type) => (_jsxs("tr", { children: [_jsx("td", { children: type.code }), _jsx("td", { children: type.name }), _jsx("td", { children: type.availability }), _jsx("td", { children: type.pricing }), _jsx("td", { children: _jsx(StatusBadge, { status: "ACTIVE" }) })] }, type.code))) })] }) })] }));
}
function SimplePage({ title, text }) {
    return (_jsxs("div", { className: "card", children: [_jsx("h1", { children: title }), _jsx("p", { children: text })] }));
}
function CompaniesPage() {
    const [data, setData] = useState([]);
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const load = () => api("/companies").then((page) => setData(page.data));
    useEffect(() => void load(), []);
    return (_jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Empresas", action: _jsxs("button", { className: "btn btn--primary", onClick: () => { setEditing(null); setOpen(true); }, children: [_jsx(Plus, { size: 18 }), " Nueva empresa"] }) }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Razon social" }), _jsx("th", { children: "RUC" }), _jsx("th", { children: "Correo" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: data.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.legalName, _jsx("div", { className: "muted", children: row.tradeName })] }), _jsx("td", { children: row.ruc }), _jsx("td", { children: row.email }), _jsx("td", { children: _jsx(StatusBadge, { status: row.status }) }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { className: "btn btn--secondary", onClick: () => { setEditing(row); setOpen(true); }, children: "Editar" }), _jsx("button", { className: "btn btn--danger", onClick: () => api(`/companies/${row.id}/disable`, { method: "PATCH" }).then(load).catch((err) => setError(String(err))), children: "Desactivar" })] })] }, row.id))) })] }) }), open ? _jsx(CompanyModal, { company: editing, onClose: () => setOpen(false), onSaved: () => { setOpen(false); void load(); } }) : null] }));
}
function CompanyModal({ company, onClose, onSaved }) {
    const [form, setForm] = useState({
        legalName: company?.legalName ?? "",
        tradeName: company?.tradeName ?? "",
        ruc: company?.ruc ?? "",
        mainAddress: company?.mainAddress ?? "",
        email: company?.email ?? "",
        phone: company?.phone ?? "",
        sriEnvironment: company?.sriEnvironment ?? "TEST",
        currency: company?.currency ?? "USD",
        timezone: company?.timezone ?? "America/Guayaquil"
    });
    const submit = async (event) => {
        event.preventDefault();
        await api(company ? `/companies/${company.id}` : "/companies", { method: company ? "PATCH" : "POST", body: JSON.stringify(form) });
        onSaved();
    };
    return _jsx(Modal, { title: company ? "Editar empresa" : "Crear empresa", onClose: onClose, children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsx("div", { className: "form-grid", children: Object.entries(form).map(([key, value]) => _jsx(Field, { label: labelFor(key), children: _jsx("input", { className: "input", value: value, required: true, onChange: (e) => setForm({ ...form, [key]: e.target.value }) }) }, key)) }), _jsx(ModalActions, { onClose: onClose })] }) });
}
function BranchesPage() {
    const [companies, setCompanies] = useState([]);
    const [data, setData] = useState([]);
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const load = () => Promise.all([api("/branches"), api("/companies")]).then(([branches, companyPage]) => { setData(branches.data); setCompanies(companyPage.data); });
    useEffect(() => void load(), []);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Sucursales", action: _jsxs("button", { className: "btn btn--primary", onClick: () => { setEditing(null); setOpen(true); }, children: [_jsx(Plus, { size: 18 }), " Nueva sucursal"] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Codigo" }), _jsx("th", { children: "Nombre" }), _jsx("th", { children: "Empresa" }), _jsx("th", { children: "Responsable" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: data.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.code }), _jsx("td", { children: row.name }), _jsx("td", { children: row.company?.tradeName }), _jsx("td", { children: row.managerName }), _jsx("td", { children: _jsx(StatusBadge, { status: row.status }) }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { className: "btn btn--secondary", onClick: () => { setEditing(row); setOpen(true); }, children: "Editar" }), _jsx("button", { className: "btn btn--danger", onClick: () => api(`/branches/${row.id}/disable`, { method: "PATCH" }).then(load), children: "Desactivar" })] })] }, row.id)) })] }) }), open ? _jsx(BranchModal, { branch: editing, companies: companies, onClose: () => setOpen(false), onSaved: () => { setOpen(false); void load(); } }) : null] });
}
function BranchModal({ branch, companies, onClose, onSaved }) {
    const [form, setForm] = useState({ companyId: branch?.companyId ?? companies[0]?.id ?? "", code: branch?.code ?? "", name: branch?.name ?? "", address: branch?.address ?? "", phone: branch?.phone ?? "", email: branch?.email ?? "", managerName: branch?.managerName ?? "", sriEstablishmentCode: branch?.sriEstablishmentCode ?? "001" });
    const submit = async (event) => { event.preventDefault(); await api(branch ? `/branches/${branch.id}` : "/branches", { method: branch ? "PATCH" : "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id }) }); onSaved(); };
    return _jsx(Modal, { title: branch ? "Editar sucursal" : "Crear sucursal", onClose: onClose, children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsx(Field, { label: "Empresa", children: _jsx("select", { className: "select", value: form.companyId, onChange: (e) => setForm({ ...form, companyId: e.target.value }), children: companies.map((c) => _jsx("option", { value: c.id, children: c.tradeName }, c.id)) }) }), _jsx("div", { className: "form-grid", children: ["code", "name", "address", "phone", "email", "managerName", "sriEstablishmentCode"].map((key) => _jsx(Field, { label: labelFor(key), children: _jsx("input", { className: "input", value: form[key], required: true, onChange: (e) => setForm({ ...form, [key]: e.target.value }) }) }, key)) }), _jsx(ModalActions, { onClose: onClose })] }) });
}
function RolesPage() {
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [name, setName] = useState("");
    const load = () => Promise.all([api("/roles"), api("/permissions")]).then(([r, p]) => { setRoles(r); setPermissions(p); });
    useEffect(() => void load(), []);
    const create = async (event) => { event.preventDefault(); await api("/roles", { method: "POST", body: JSON.stringify({ name }) }); setName(""); await load(); };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Roles" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "cluster", onSubmit: create, children: [_jsx("input", { className: "input", value: name, required: true, placeholder: "Nombre del rol", onChange: (e) => setName(e.target.value) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(Plus, { size: 18 }), " Crear rol"] })] }) }), _jsx("div", { className: "stack", children: roles.map((role) => _jsxs("div", { className: "card", children: [_jsx("strong", { children: role.name }), _jsx("div", { className: "cluster", children: permissions.map((permission) => _jsxs("label", { children: [_jsx("input", { type: "checkbox", defaultChecked: role.permissions?.some((row) => row.permission.code === permission.code), onChange: async (e) => { const current = new Set(role.permissions?.map((row) => row.permission.code)); if (e.target.checked)
                                            current.add(permission.code);
                                        else
                                            current.delete(permission.code); await api(`/roles/${role.id}/permissions`, { method: "POST", body: JSON.stringify({ permissionCodes: [...current] }) }); await load(); } }), " ", permission.code] }, permission.id)) })] }, role.id)) })] });
}
function CategoriesPage() {
    const [data, setData] = useState([]);
    const [form, setForm] = useState({ type: "PRODUCT", name: "", description: "" });
    const load = () => api("/catalog/categories").then(setData);
    useEffect(() => void load(), []);
    const submit = async (event) => { event.preventDefault(); await api("/catalog/categories", { method: "POST", body: JSON.stringify(form) }); setForm({ ...form, name: "", description: "" }); await load(); };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Categorias" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "form-grid", onSubmit: submit, children: [_jsx(Field, { label: "Tipo", children: _jsxs("select", { className: "select", value: form.type, onChange: (e) => setForm({ ...form, type: e.target.value }), children: [_jsx("option", { value: "PRODUCT", children: "Producto" }), _jsx("option", { value: "SERVICE", children: "Servicio" })] }) }), _jsx(Field, { label: "Nombre", children: _jsx("input", { className: "input", value: form.name, required: true, onChange: (e) => setForm({ ...form, name: e.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(Plus, { size: 18 }), " Crear categoria"] })] }) }), _jsx(SimpleCatalogTable, { rows: data, disablePath: "/catalog/categories", reload: load })] });
}
function SubcategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [data, setData] = useState([]);
    const [form, setForm] = useState({ categoryId: "", name: "", description: "" });
    const load = () => Promise.all([api("/catalog/categories"), api("/catalog/subcategories")]).then(([c, s]) => { setCategories(c); setData(s); setForm((old) => ({ ...old, categoryId: old.categoryId || c[0]?.id || "" })); });
    useEffect(() => void load(), []);
    const submit = async (event) => { event.preventDefault(); await api("/catalog/subcategories", { method: "POST", body: JSON.stringify(form) }); setForm({ ...form, name: "", description: "" }); await load(); };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Subcategorias" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "form-grid", onSubmit: submit, children: [_jsx(Field, { label: "Categoria", children: _jsx("select", { className: "select", value: form.categoryId, onChange: (e) => setForm({ ...form, categoryId: e.target.value }), children: categories.map((c) => _jsxs("option", { value: c.id, children: [c.type, " - ", c.name] }, c.id)) }) }), _jsx(Field, { label: "Nombre", children: _jsx("input", { className: "input", value: form.name, required: true, onChange: (e) => setForm({ ...form, name: e.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(Plus, { size: 18 }), " Crear subcategoria"] })] }) }), _jsx(SimpleCatalogTable, { rows: data, disablePath: "/catalog/subcategories", reload: load })] });
}
function SimpleCatalogTable({ rows, disablePath, reload }) {
    return _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nombre" }), _jsx("th", { children: "Tipo/Categoria" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: rows.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.name }), _jsx("td", { children: row.type ?? row.category?.name }), _jsx("td", { children: _jsx(StatusBadge, { status: row.status }) }), _jsx("td", { className: "row-actions", children: _jsx("button", { className: "btn btn--danger", onClick: () => api(`${disablePath}/${row.id}/disable`, { method: "PATCH" }).then(reload), children: "Desactivar" }) })] }, row.id)) })] }) });
}
function formatDateTime(value) {
    return new Date(value).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" });
}
async function compressProductImage(file) {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1200;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
        bitmap.close();
        return file;
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("No se pudo comprimir la imagen."))), "image/jpeg", 0.78);
    });
    if (blob.size >= file.size) {
        return file;
    }
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
}
function ItemsPage() {
    const [items, setItems] = useState([]);
    const [branches, setBranches] = useState([]);
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [taxRates, setTaxRates] = useState([]);
    const [file, setFile] = useState(null);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const [form, setForm] = useState({ branchId: "", categoryId: "", subcategoryId: "", taxRateId: "", name: "", description: "", internalCode: "", barcode: "", model: "", unitPrice: "0.00", pvp: "0.00", finalPrice: "0.00", status: "ACTIVE" });
    const productCategories = categories.filter((category) => category.type === "PRODUCT");
    const filteredSubcategories = subcategories.filter((subcategory) => subcategory.categoryId === form.categoryId);
    const load = () => Promise.all([api("/catalog/items?type=PRODUCT"), api("/branches"), api("/catalog/categories?type=PRODUCT"), api("/catalog/subcategories"), api("/catalog/tax-rates")]).then(([itemPage, branchPage, categoryRows, subcategoryRows, taxRateRows]) => {
        setItems(itemPage.data);
        setBranches(branchPage.data);
        setCategories(categoryRows);
        setSubcategories(subcategoryRows);
        setTaxRates(taxRateRows);
        setForm((old) => {
            const categoryId = old.categoryId || categoryRows[0]?.id || "";
            const validSubcategories = subcategoryRows.filter((subcategory) => subcategory.categoryId === categoryId);
            return {
                ...old,
                branchId: old.branchId || branchPage.data[0]?.id || "",
                categoryId,
                taxRateId: old.taxRateId || taxRateRows[0]?.id || "",
                subcategoryId: validSubcategories.some((subcategory) => subcategory.id === old.subcategoryId) ? old.subcategoryId : validSubcategories[0]?.id || ""
            };
        });
    });
    useEffect(() => void load(), []);
    const submit = async (event) => {
        event.preventDefault();
        setError("");
        try {
            const payload = {
                branchId: form.branchId,
                subcategoryId: form.subcategoryId,
                name: form.name,
                description: form.description,
                internalCode: form.internalCode,
                barcode: form.barcode,
                model: form.model,
                unitPrice: form.unitPrice,
                pvp: form.pvp,
                finalPrice: form.finalPrice,
                taxRateId: form.taxRateId || undefined,
                cost: form.unitPrice,
                salePrice: form.finalPrice,
                status: form.status
            };
            const item = await api("/catalog/items", { method: "POST", body: JSON.stringify(payload) });
            if (file) {
                const compressed = await compressProductImage(file);
                const data = new FormData();
                data.set("file", compressed);
                data.set("position", "0");
                data.set("isPrimary", "true");
                await api(`/catalog/items/${item.id}/images`, { method: "POST", body: data });
            }
            navigate(`/items/${item.id}`);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Productos" }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsx("div", { className: "card", children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsxs("div", { className: "form-grid", children: [_jsx(LookupSelect, { label: "Sucursal", value: form.branchId, rows: branches, onChange: (value) => setForm({ ...form, branchId: value }) }), _jsx(Field, { label: "Categoria", children: _jsx("select", { className: "select", value: form.categoryId, required: true, onChange: (e) => { const categoryId = e.target.value; const nextSubcategory = subcategories.find((subcategory) => subcategory.categoryId === categoryId); setForm({ ...form, categoryId, subcategoryId: nextSubcategory?.id ?? "" }); }, children: productCategories.map((category) => _jsx("option", { value: category.id, children: category.name }, category.id)) }) }), _jsx(Field, { label: "Subcategoria", children: _jsx("select", { className: "select", value: form.subcategoryId, required: true, onChange: (e) => setForm({ ...form, subcategoryId: e.target.value }), children: filteredSubcategories.map((subcategory) => _jsx("option", { value: subcategory.id, children: subcategory.name }, subcategory.id)) }) }), _jsx(Field, { label: "Estado", children: _jsxs("select", { className: "select", value: form.status, onChange: (e) => setForm({ ...form, status: e.target.value }), children: [_jsx("option", { value: "ACTIVE", children: "Activo" }), _jsx("option", { value: "INACTIVE", children: "Inactivo" })] }) }), _jsx(Field, { label: "Codigo ID", children: _jsx("input", { className: "input", value: form.internalCode, required: true, onChange: (e) => setForm({ ...form, internalCode: e.target.value }) }) }), _jsx(Field, { label: "Nombre", children: _jsx("input", { className: "input", value: form.name, required: true, onChange: (e) => setForm({ ...form, name: e.target.value }) }) }), _jsx(Field, { label: "Modelo", children: _jsx("input", { className: "input", value: form.model, onChange: (e) => setForm({ ...form, model: e.target.value }) }) }), _jsx(Field, { label: "Codigo de barras", children: _jsx("input", { className: "input", value: form.barcode, onChange: (e) => setForm({ ...form, barcode: e.target.value }) }) }), _jsx(Field, { label: "Precio unitario", children: _jsx("input", { className: "input", value: form.unitPrice, required: true, inputMode: "decimal", onChange: (e) => setForm({ ...form, unitPrice: e.target.value }) }) }), _jsx(Field, { label: "PVP", children: _jsx("input", { className: "input", value: form.pvp, required: true, inputMode: "decimal", onChange: (e) => setForm({ ...form, pvp: e.target.value }) }) }), _jsx(Field, { label: "Precio final", children: _jsx("input", { className: "input", value: form.finalPrice, required: true, inputMode: "decimal", onChange: (e) => setForm({ ...form, finalPrice: e.target.value }) }) }), _jsx(Field, { label: "IVA", children: _jsx("select", { className: "select", value: form.taxRateId, onChange: (e) => setForm({ ...form, taxRateId: e.target.value }), children: taxRates.map((taxRate) => _jsx("option", { value: taxRate.id, children: taxRate.name }, taxRate.id)) }) }), _jsx(Field, { label: "Imagen referencial", children: _jsx("input", { className: "input", type: "file", accept: "image/png,image/jpeg,image/webp", onChange: (e) => setFile(e.target.files?.[0] ?? null) }) })] }), _jsx(Field, { label: "Descripcion", children: _jsx("textarea", { className: "input", value: form.description, rows: 3, onChange: (e) => setForm({ ...form, description: e.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(PackagePlus, { size: 18 }), " Crear producto"] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Codigo ID" }), _jsx("th", { children: "Nombre" }), _jsx("th", { children: "Sucursal" }), _jsx("th", { children: "Categoria" }), _jsx("th", { children: "Modelo" }), _jsx("th", { children: "Precio final" }), _jsx("th", { children: "IVA" }), _jsx("th", { children: "Estado" }), _jsx("th", { children: "Actualizado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: items.map((item) => _jsxs("tr", { children: [_jsx("td", { children: item.internalCode }), _jsxs("td", { children: [item.name, _jsx("div", { className: "muted", children: item.description })] }), _jsx("td", { children: item.branch?.name }), _jsxs("td", { children: [item.subcategory.category.name, " / ", item.subcategory.name] }), _jsx("td", { children: item.model }), _jsx("td", { children: item.finalPrice }), _jsx("td", { children: item.taxRate?.name }), _jsx("td", { children: _jsx(StatusBadge, { status: item.status }) }), _jsx("td", { children: formatDateTime(item.updatedAt) }), _jsxs("td", { className: "row-actions", children: [_jsx(Link, { className: "btn btn--secondary", to: `/items/${item.id}`, children: "Ver" }), _jsx("button", { className: "btn btn--danger", onClick: () => api(`/catalog/items/${item.id}/disable`, { method: "PATCH" }).then(load), children: "Desactivar" })] })] }, item.id)) })] }) })] });
}
function ItemDetailPage() {
    const { id } = useParams();
    const [item, setItem] = useState(null);
    const [file, setFile] = useState(null);
    const [error, setError] = useState("");
    const load = () => api(`/catalog/items/${id}`).then(setItem);
    useEffect(() => {
        void load();
        // The id is the route boundary for this detail view.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    const upload = async (event) => { event.preventDefault(); if (!file || !item)
        return; setError(""); try {
        const compressed = await compressProductImage(file);
        const data = new FormData();
        data.set("file", compressed);
        data.set("position", String(item.images.length));
        data.set("isPrimary", String(item.images.length === 0));
        await api(`/catalog/items/${item.id}/images`, { method: "POST", body: data });
        setFile(null);
        await load();
    }
    catch (err) {
        setError(err instanceof Error ? err.message : String(err));
    } };
    if (!item)
        return _jsx("div", { className: "card", children: "Cargando..." });
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: item.name }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsxs("div", { className: "card stack", children: [_jsxs("div", { children: [_jsx("strong", { children: item.internalCode }), _jsxs("p", { className: "muted", children: [item.branch?.name, " / ", item.subcategory.category.name, " / ", item.subcategory.name] })] }), _jsx("div", { className: "table-wrap", children: _jsx("table", { className: "table", children: _jsxs("tbody", { children: [_jsxs("tr", { children: [_jsx("th", { children: "Descripcion" }), _jsx("td", { children: item.description })] }), _jsxs("tr", { children: [_jsx("th", { children: "Modelo" }), _jsx("td", { children: item.model })] }), _jsxs("tr", { children: [_jsx("th", { children: "Precio unitario" }), _jsx("td", { children: item.unitPrice })] }), _jsxs("tr", { children: [_jsx("th", { children: "PVP" }), _jsx("td", { children: item.pvp })] }), _jsxs("tr", { children: [_jsx("th", { children: "Precio final" }), _jsx("td", { children: item.finalPrice })] }), _jsxs("tr", { children: [_jsx("th", { children: "Estado" }), _jsx("td", { children: _jsx(StatusBadge, { status: item.status }) })] }), _jsxs("tr", { children: [_jsx("th", { children: "Fecha de creacion" }), _jsx("td", { children: formatDateTime(item.createdAt) })] }), _jsxs("tr", { children: [_jsx("th", { children: "Fecha de actualizacion" }), _jsx("td", { children: formatDateTime(item.updatedAt) })] })] }) }) }), item.subcategory.category.type === "PRODUCT" ? _jsxs("form", { className: "cluster", onSubmit: upload, children: [_jsx("input", { className: "input", type: "file", accept: "image/png,image/jpeg,image/webp", required: true, onChange: (e) => setFile(e.target.files?.[0] ?? null) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(ImagePlus, { size: 18 }), " Subir imagen"] })] }) : _jsx("div", { className: "alert alert--info", children: "Los servicios no administran imagenes de producto." }), _jsx("div", { className: "image-grid", children: item.images.map((image) => _jsxs("div", { className: "image-card", children: [_jsx("div", { className: "image-card__preview", children: "Imagen" }), _jsxs("div", { className: "image-card__body", children: [_jsx("strong", { children: image.originalFileName }), _jsxs("span", { className: "muted", children: [image.width, "x", image.height, " / ", (image.sizeBytes / 1024).toFixed(0), " KB"] }), image.isPrimary ? _jsx(StatusBadge, { status: "ACTIVE" }) : null, _jsx("button", { className: "btn btn--secondary", onClick: () => api(`/catalog/items/${item.id}/images/${image.id}/primary`, { method: "PATCH" }).then(load), children: "Principal" })] })] }, image.id)) })] })] });
}
function PeoplePage() {
    const [companies, setCompanies] = useState([]);
    const [data, setData] = useState([]);
    const [editing, setEditing] = useState(null);
    const [category, setCategory] = useState("");
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const load = () => Promise.all([api(category ? `/people?category=${category}` : "/people"), api("/companies")]).then(([people, companyPage]) => { setData(people.data); setCompanies(companyPage.data); });
    // The category state is the filter boundary for this listing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => void load(), [category]);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Personas", action: _jsxs("button", { className: "btn btn--primary", onClick: () => { setEditing(null); setOpen(true); }, children: [_jsx(Plus, { size: 18 }), " Nueva persona"] }) }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsx("div", { className: "card", children: _jsx("form", { className: "cluster", children: _jsx(Field, { label: "Categoria", children: _jsxs("select", { className: "select", value: category, onChange: (event) => setCategory(event.target.value), children: [_jsx("option", { value: "", children: "Todas" }), _jsx("option", { value: "CLIENT", children: "Clientes" }), _jsx("option", { value: "SUPPLIER", children: "Proveedores" }), _jsx("option", { value: "EMPLOYEE", children: "Empleados" })] }) }) }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nombre" }), _jsx("th", { children: "Categoria" }), _jsx("th", { children: "Cedula/RUC" }), _jsx("th", { children: "Empresa" }), _jsx("th", { children: "Contacto" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: data.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.name }), _jsx("td", { children: personCategoryLabel(row.category) }), _jsxs("td", { children: [row.identificationNumber, _jsx("div", { className: "muted", children: personIdentificationLabel(row.identificationType) })] }), _jsx("td", { children: row.company?.tradeName }), _jsxs("td", { children: [row.email, _jsx("div", { className: "muted", children: row.phone })] }), _jsx("td", { children: _jsx(StatusBadge, { status: row.status }) }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { className: "btn btn--secondary", onClick: () => { setEditing(row); setOpen(true); }, children: "Editar" }), _jsx("button", { className: "btn btn--danger", onClick: () => api(`/people/${row.id}/disable`, { method: "PATCH" }).then(load).catch((err) => setError(String(err))), children: "Desactivar" })] })] }, row.id)) })] }) }), open ? _jsx(PersonModal, { person: editing, companies: companies, onClose: () => setOpen(false), onSaved: () => { setOpen(false); void load(); } }) : null] });
}
function PersonModal({ person, companies, onClose, onSaved }) {
    const [form, setForm] = useState({ companyId: person?.companyId ?? companies[0]?.id ?? "", category: person?.category ?? "CLIENT", customerType: person?.customerType ?? "FINAL_CONSUMER", identificationType: person?.identificationType ?? "CEDULA", identificationNumber: person?.identificationNumber ?? "", name: person?.name ?? "", email: person?.email ?? "", phone: person?.phone ?? "" });
    const submit = async (event) => { event.preventDefault(); await api(person ? `/people/${person.id}` : "/people", { method: person ? "PATCH" : "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id }) }); onSaved(); };
    return _jsx(Modal, { title: person ? "Editar persona" : "Crear persona", onClose: onClose, children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Empresa", children: _jsx("select", { className: "select", value: form.companyId, required: true, onChange: (event) => setForm({ ...form, companyId: event.target.value }), children: companies.map((company) => _jsx("option", { value: company.id, children: company.tradeName }, company.id)) }) }), _jsx(Field, { label: "Categoria", children: _jsxs("select", { className: "select", value: form.category, onChange: (event) => setForm({ ...form, category: event.target.value }), children: [_jsx("option", { value: "CLIENT", children: "Cliente" }), _jsx("option", { value: "SUPPLIER", children: "Proveedor" }), _jsx("option", { value: "EMPLOYEE", children: "Empleado" })] }) }), _jsx(Field, { label: "Tipo cliente", children: _jsxs("select", { className: "select", value: form.customerType, onChange: (event) => setForm({ ...form, customerType: event.target.value }), children: [_jsx("option", { value: "FINAL_CONSUMER", children: "Consumidor final" }), _jsx("option", { value: "RETAIL", children: "Minorista" }), _jsx("option", { value: "WHOLESALE", children: "Mayorista" })] }) }), _jsx(Field, { label: "Tipo ID", children: _jsxs("select", { className: "select", value: form.identificationType, onChange: (event) => setForm({ ...form, identificationType: event.target.value }), children: [_jsx("option", { value: "CEDULA", children: "Cedula" }), _jsx("option", { value: "RUC", children: "RUC" }), _jsx("option", { value: "PASSPORT", children: "Pasaporte" }), _jsx("option", { value: "OTHER", children: "Otro" })] }) }), ["identificationNumber", "name", "email", "phone"].map((key) => _jsx(Field, { label: labelFor(key), children: _jsx("input", { className: "input", value: form[key], type: key === "email" ? "email" : "text", required: ["identificationNumber", "name"].includes(key), onChange: (event) => setForm({ ...form, [key]: event.target.value }) }) }, key))] }), _jsx(ModalActions, { onClose: onClose })] }) });
}
function SalesPage() {
    const [companies, setCompanies] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [people, setPeople] = useState([]);
    const [balances, setBalances] = useState([]);
    const [taxRates, setTaxRates] = useState([]);
    const [sales, setSales] = useState([]);
    const [warehouseId, setWarehouseId] = useState("");
    const [customerSearch, setCustomerSearch] = useState("");
    const [customerId, setCustomerId] = useState("");
    const [customerType, setCustomerType] = useState("FINAL_CONSUMER");
    const [description, setDescription] = useState("");
    const [lines, setLines] = useState([]);
    const [showPersonForm, setShowPersonForm] = useState(false);
    const [personForm, setPersonForm] = useState({ identificationType: "CEDULA", identificationNumber: "", name: "", email: "", phone: "", customerType: "FINAL_CONSUMER" });
    const [error, setError] = useState("");
    const load = () => Promise.all([api("/companies"), api("/warehouses"), api("/people?category=CLIENT"), api("/inventory/balances"), api("/catalog/tax-rates"), api("/sales")]).then(([companyPage, warehousePage, peoplePage, balancePage, taxRateRows, salePage]) => {
        setCompanies(companyPage.data);
        setWarehouses(warehousePage.data);
        setPeople(peoplePage.data);
        setBalances(balancePage.data);
        setTaxRates(taxRateRows);
        setSales(salePage.data);
        setWarehouseId((old) => old || warehousePage.data[0]?.id || "");
    });
    useEffect(() => void load(), []);
    const selectedWarehouse = warehouses.find((warehouse) => warehouse.id === warehouseId);
    const warehouseBalances = balances.filter((balance) => balance.warehouseId === warehouseId && Number(balance.available) > 0 && balance.catalogItem.subcategory.category.type === "PRODUCT");
    const filteredPeople = people.filter((person) => {
        const needle = customerSearch.trim().toLowerCase();
        return !needle || person.name.toLowerCase().includes(needle) || person.identificationNumber.toLowerCase().includes(needle);
    }).slice(0, 8);
    const discountRate = customerDiscountRate(customerType);
    const totals = lines.reduce((acc, line) => {
        const quantity = Number(line.quantity || 0);
        const unitPrice = Number(line.unitPrice || 0);
        const subtotal = quantity * unitPrice;
        const discount = subtotal * discountRate / 100;
        const net = subtotal - discount;
        const taxRate = taxRates.find((rate) => rate.id === line.taxRateId);
        const taxPercent = line.applyTax ? Number(taxRate?.ratePercent ?? 0) : 0;
        const tax = net * taxPercent / 100;
        return { subtotal: acc.subtotal + subtotal, discount: acc.discount + discount, taxable: acc.taxable + (taxPercent > 0 ? net : 0), tax: acc.tax + tax, total: acc.total + net + tax };
    }, { subtotal: 0, discount: 0, taxable: 0, tax: 0, total: 0 });
    const selectCustomer = (person) => {
        setCustomerId(person.id);
        setCustomerSearch(`${person.identificationNumber} - ${person.name}`);
        setCustomerType(person.customerType ?? "FINAL_CONSUMER");
    };
    const createCustomer = async () => {
        setError("");
        if (!selectedWarehouse && companies.length === 0) {
            setError("Debes tener una empresa activa para crear el cliente.");
            return;
        }
        if (!personForm.identificationNumber.trim() || !personForm.name.trim()) {
            setError("Cedula/RUC y nombre son requeridos para crear el cliente.");
            return;
        }
        try {
            const person = await api("/people", {
                method: "POST",
                body: JSON.stringify({ companyId: selectedWarehouse?.companyId || companies[0]?.id, category: "CLIENT", ...personForm })
            });
            setPeople((old) => [person, ...old]);
            selectCustomer(person);
            setShowPersonForm(false);
            setPersonForm({ identificationType: "CEDULA", identificationNumber: "", name: "", email: "", phone: "", customerType: "FINAL_CONSUMER" });
        }
        catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };
    const setProduct = (index, catalogItemId) => {
        const balance = warehouseBalances.find((row) => row.catalogItemId === catalogItemId);
        const taxRateId = balance?.catalogItem.taxRateId ?? taxRates[0]?.id ?? "";
        setLines((old) => old.map((line, lineIndex) => lineIndex === index ? { ...line, catalogItemId, quantity: clampQuantity(line.quantity || "1", balance?.available), unitPrice: balance?.catalogItem.finalPrice ?? line.unitPrice, taxRateId, applyTax: Number(balance?.catalogItem.taxRate?.ratePercent ?? 0) > 0 } : line));
    };
    const updateQuantity = (index, value) => {
        setLines((old) => old.map((line, lineIndex) => {
            if (lineIndex !== index)
                return line;
            const balance = warehouseBalances.find((row) => row.catalogItemId === line.catalogItemId);
            return { ...line, quantity: clampQuantity(value, balance?.available) };
        }));
    };
    const addLine = () => {
        const balance = warehouseBalances[0];
        setLines((old) => [...old, { catalogItemId: balance?.catalogItemId ?? "", quantity: balance ? clampQuantity("1", balance.available) : "1", unitPrice: balance?.catalogItem.finalPrice ?? "0.00", taxRateId: balance?.catalogItem.taxRateId ?? taxRates[0]?.id ?? "", applyTax: Number(balance?.catalogItem.taxRate?.ratePercent ?? 0) > 0 }]);
    };
    const submit = async (event) => {
        event.preventDefault();
        setError("");
        if (lines.some((line) => !line.catalogItemId || Number(line.quantity) <= 0)) {
            setError("Cada detalle debe tener producto y cantidad mayor que cero.");
            return;
        }
        try {
            await api("/sales", {
                method: "POST",
                body: JSON.stringify({ warehouseId, customerId: customerId || undefined, customerType, description, lines })
            });
            setLines([]);
            setDescription("");
            await load();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Ventas" }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsx("div", { className: "card", children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Bodega", children: _jsx("select", { className: "select", value: warehouseId, required: true, onChange: (event) => { setWarehouseId(event.target.value); setLines([]); }, children: warehouses.map((warehouse) => _jsx("option", { value: warehouse.id, children: warehouse.name }, warehouse.id)) }) }), _jsx(Field, { label: "Cliente", children: _jsx("input", { className: "input", value: customerSearch, placeholder: "Cedula o nombre", onChange: (event) => { setCustomerSearch(event.target.value); setCustomerId(""); } }) }), _jsx(Field, { label: "Tipo cliente", children: _jsxs("select", { className: "select", value: customerType, onChange: (event) => setCustomerType(event.target.value), children: [_jsx("option", { value: "FINAL_CONSUMER", children: "Consumidor final" }), _jsx("option", { value: "RETAIL", children: "Minorista" }), _jsx("option", { value: "WHOLESALE", children: "Mayorista" })] }) }), _jsx(Field, { label: "Descuento", children: _jsx("input", { className: "input", value: `${discountRate}%`, readOnly: true }) })] }), _jsxs("div", { className: "cluster", children: [filteredPeople.map((person) => _jsxs("button", { className: "btn btn--secondary", type: "button", onClick: () => selectCustomer(person), children: [person.identificationNumber, " - ", person.name] }, person.id)), _jsxs("button", { className: "btn btn--secondary", type: "button", onClick: () => setShowPersonForm(!showPersonForm), children: [_jsx(Plus, { size: 18 }), " Nuevo cliente"] })] }), showPersonForm ? _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Tipo ID", children: _jsxs("select", { className: "select", value: personForm.identificationType, onChange: (event) => setPersonForm({ ...personForm, identificationType: event.target.value }), children: [_jsx("option", { value: "CEDULA", children: "Cedula" }), _jsx("option", { value: "RUC", children: "RUC" }), _jsx("option", { value: "PASSPORT", children: "Pasaporte" }), _jsx("option", { value: "OTHER", children: "Otro" })] }) }), _jsx(Field, { label: "Cedula/RUC", children: _jsx("input", { className: "input", value: personForm.identificationNumber, required: true, onChange: (event) => setPersonForm({ ...personForm, identificationNumber: event.target.value }) }) }), _jsx(Field, { label: "Nombre", children: _jsx("input", { className: "input", value: personForm.name, required: true, onChange: (event) => setPersonForm({ ...personForm, name: event.target.value }) }) }), _jsx(Field, { label: "Tipo cliente", children: _jsxs("select", { className: "select", value: personForm.customerType, onChange: (event) => setPersonForm({ ...personForm, customerType: event.target.value }), children: [_jsx("option", { value: "FINAL_CONSUMER", children: "Consumidor final" }), _jsx("option", { value: "RETAIL", children: "Minorista" }), _jsx("option", { value: "WHOLESALE", children: "Mayorista" })] }) }), _jsx(Field, { label: "Correo", children: _jsx("input", { className: "input", value: personForm.email, type: "email", onChange: (event) => setPersonForm({ ...personForm, email: event.target.value }) }) }), _jsx(Field, { label: "Telefono", children: _jsx("input", { className: "input", value: personForm.phone, onChange: (event) => setPersonForm({ ...personForm, phone: event.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", type: "button", onClick: createCustomer, children: [_jsx(Plus, { size: 18 }), " Guardar cliente"] })] }) : null, _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Cant." }), _jsx("th", { children: "Producto" }), _jsx("th", { children: "Stock" }), _jsx("th", { children: "Precio U." }), _jsx("th", { children: "IVA" }), _jsx("th", { children: "Desc." }), _jsx("th", { children: "Subtotal" }), _jsx("th", {})] }) }), _jsx("tbody", { children: lines.map((line, index) => { const balance = warehouseBalances.find((row) => row.catalogItemId === line.catalogItemId); const quantity = Number(line.quantity || 0); const unitPrice = Number(line.unitPrice || 0); const subtotal = quantity * unitPrice; const discount = subtotal * discountRate / 100; const taxRate = taxRates.find((rate) => rate.id === line.taxRateId); const tax = line.applyTax ? (subtotal - discount) * Number(taxRate?.ratePercent ?? 0) / 100 : 0; return _jsxs("tr", { children: [_jsx("td", { children: _jsx("input", { className: "input", value: line.quantity, inputMode: "decimal", onChange: (event) => updateQuantity(index, event.target.value) }) }), _jsx("td", { children: _jsx("select", { className: "select", value: line.catalogItemId, onChange: (event) => setProduct(index, event.target.value), children: warehouseBalances.map((row) => _jsxs("option", { value: row.catalogItemId, children: [row.catalogItem.internalCode, " - ", row.catalogItem.name] }, row.id)) }) }), _jsx("td", { children: balance?.available ?? "0" }), _jsx("td", { children: _jsx("input", { className: "input", value: line.unitPrice, inputMode: "decimal", onChange: (event) => setLines((old) => old.map((row, lineIndex) => lineIndex === index ? { ...row, unitPrice: normalizeMoneyInput(event.target.value) } : row)) }) }), _jsx("td", { children: _jsxs("label", { className: "cluster", children: [_jsx("input", { type: "checkbox", checked: line.applyTax, onChange: (event) => setLines((old) => old.map((row, lineIndex) => lineIndex === index ? { ...row, applyTax: event.target.checked } : row)) }), _jsx("select", { className: "select", value: line.taxRateId, disabled: !line.applyTax, onChange: (event) => setLines((old) => old.map((row, lineIndex) => lineIndex === index ? { ...row, taxRateId: event.target.value } : row)), children: taxRates.map((rate) => _jsx("option", { value: rate.id, children: rate.name }, rate.id)) })] }) }), _jsx("td", { children: formatMoney(discount) }), _jsx("td", { children: formatMoney(subtotal - discount + tax) }), _jsx("td", { children: _jsx("button", { className: "btn btn--danger", type: "button", onClick: () => setLines((old) => old.filter((_, lineIndex) => lineIndex !== index)), children: _jsx(Trash2, { size: 16 }) }) })] }, index); }) })] }) }), _jsxs("div", { className: "cluster", children: [_jsxs("button", { className: "btn btn--secondary", type: "button", onClick: addLine, children: [_jsx(Plus, { size: 18 }), " Agregar detalle"] }), _jsxs("button", { className: "btn btn--primary", disabled: !warehouseId || lines.length === 0, children: [_jsx(ReceiptText, { size: 18 }), " Guardar venta"] })] }), _jsx(Field, { label: "Descripcion", children: _jsx("textarea", { className: "input", value: description, rows: 3, onChange: (event) => setDescription(event.target.value) }) })] }) }), _jsx("div", { className: "table-wrap", children: _jsx("table", { className: "table", children: _jsxs("tbody", { children: [_jsxs("tr", { children: [_jsx("th", { children: "Subtotal" }), _jsx("td", { children: formatMoney(totals.subtotal) })] }), _jsxs("tr", { children: [_jsx("th", { children: "Descuento" }), _jsx("td", { children: formatMoney(totals.discount) })] }), _jsxs("tr", { children: [_jsx("th", { children: "Base IVA" }), _jsx("td", { children: formatMoney(totals.taxable) })] }), _jsxs("tr", { children: [_jsx("th", { children: "IVA" }), _jsx("td", { children: formatMoney(totals.tax) })] }), _jsxs("tr", { children: [_jsx("th", { children: "Total" }), _jsx("td", { children: formatMoney(totals.total) })] })] }) }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha" }), _jsx("th", { children: "Cliente" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Bodega" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Estado" })] }) }), _jsx("tbody", { children: sales.map((sale) => _jsxs("tr", { children: [_jsx("td", { children: formatDateTime(sale.createdAt) }), _jsx("td", { children: sale.customer?.name ?? "Consumidor final" }), _jsx("td", { children: customerTypeLabel(sale.customerType) }), _jsx("td", { children: sale.warehouse?.name }), _jsx("td", { children: formatMoney(Number(sale.total)) }), _jsx("td", { children: sale.status })] }, sale.id)) })] }) })] });
}
function SuppliersPage() {
    const [companies, setCompanies] = useState([]);
    const [data, setData] = useState([]);
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const load = () => Promise.all([api("/suppliers"), api("/companies")]).then(([suppliers, companyPage]) => { setData(suppliers.data); setCompanies(companyPage.data); });
    useEffect(() => void load(), []);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Proveedores", action: _jsxs("button", { className: "btn btn--primary", onClick: () => setOpen(true), children: [_jsx(Plus, { size: 18 }), " Nuevo proveedor"] }) }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Identificacion" }), _jsx("th", { children: "Razon social" }), _jsx("th", { children: "Empresa" }), _jsx("th", { children: "Contacto" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: data.map((row) => _jsxs("tr", { children: [_jsxs("td", { children: [row.fiscalId, _jsx("div", { className: "muted", children: row.identificationType })] }), _jsxs("td", { children: [row.legalName, _jsx("div", { className: "muted", children: row.tradeName })] }), _jsx("td", { children: row.company?.tradeName }), _jsxs("td", { children: [row.email, _jsx("div", { className: "muted", children: row.phone })] }), _jsx("td", { children: _jsx(StatusBadge, { status: row.status }) }), _jsx("td", { className: "row-actions", children: _jsx("button", { className: "btn btn--danger", onClick: () => api(`/suppliers/${row.id}/disable`, { method: "PATCH" }).then(load).catch((err) => setError(String(err))), children: "Desactivar" }) })] }, row.id)) })] }) }), open ? _jsx(SupplierModal, { companies: companies, onClose: () => setOpen(false), onSaved: () => { setOpen(false); void load(); } }) : null] });
}
function SupplierModal({ companies, onClose, onSaved }) {
    const [form, setForm] = useState({ companyId: companies[0]?.id ?? "", fiscalId: "", identificationType: "RUC", legalName: "", tradeName: "", email: "", phone: "", address: "" });
    const submit = async (event) => { event.preventDefault(); await api("/suppliers", { method: "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id }) }); onSaved(); };
    return _jsx(Modal, { title: "Crear proveedor", onClose: onClose, children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Empresa", children: _jsx("select", { className: "select", value: form.companyId, onChange: (e) => setForm({ ...form, companyId: e.target.value }), children: companies.map((company) => _jsx("option", { value: company.id, children: company.tradeName }, company.id)) }) }), _jsx(Field, { label: "Tipo ID", children: _jsxs("select", { className: "select", value: form.identificationType, onChange: (e) => setForm({ ...form, identificationType: e.target.value }), children: [_jsx("option", { value: "RUC", children: "RUC" }), _jsx("option", { value: "CEDULA", children: "Cedula" }), _jsx("option", { value: "PASSPORT", children: "Pasaporte" }), _jsx("option", { value: "OTHER", children: "Otro" })] }) }), ["fiscalId", "legalName", "tradeName", "email", "phone", "address"].map((key) => _jsx(Field, { label: labelFor(key), children: _jsx("input", { className: "input", value: form[key], required: ["fiscalId", "legalName"].includes(key), onChange: (e) => setForm({ ...form, [key]: e.target.value }) }) }, key))] }), _jsx(ModalActions, { onClose: onClose })] }) });
}
function WarehousesPage() {
    const [companies, setCompanies] = useState([]);
    const [branches, setBranches] = useState([]);
    const [data, setData] = useState([]);
    const [open, setOpen] = useState(false);
    const load = () => Promise.all([api("/warehouses"), api("/companies"), api("/branches")]).then(([warehouses, companyPage, branchPage]) => { setData(warehouses.data); setCompanies(companyPage.data); setBranches(branchPage.data); });
    useEffect(() => void load(), []);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Bodegas", action: _jsxs("button", { className: "btn btn--primary", onClick: () => setOpen(true), children: [_jsx(Plus, { size: 18 }), " Nueva bodega"] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Codigo" }), _jsx("th", { children: "Nombre" }), _jsx("th", { children: "Sucursal" }), _jsx("th", { children: "Principal" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: data.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.code }), _jsxs("td", { children: [row.name, _jsx("div", { className: "muted", children: row.description })] }), _jsx("td", { children: row.branch?.name }), _jsx("td", { children: row.isMain ? "Si" : "No" }), _jsx("td", { children: _jsx(StatusBadge, { status: row.status }) }), _jsx("td", { className: "row-actions", children: _jsx("button", { className: "btn btn--danger", onClick: () => api(`/warehouses/${row.id}/disable`, { method: "PATCH" }).then(load), children: "Desactivar" }) })] }, row.id)) })] }) }), open ? _jsx(WarehouseModal, { companies: companies, branches: branches, onClose: () => setOpen(false), onSaved: () => { setOpen(false); void load(); } }) : null] });
}
function WarehouseModal({ companies, branches, onClose, onSaved }) {
    const [form, setForm] = useState({ companyId: companies[0]?.id ?? "", branchId: branches[0]?.id ?? "", code: "", name: "", description: "", isMain: false });
    const submit = async (event) => { event.preventDefault(); await api("/warehouses", { method: "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id, branchId: form.branchId || branches[0]?.id }) }); onSaved(); };
    return _jsx(Modal, { title: "Crear bodega", onClose: onClose, children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Empresa", children: _jsx("select", { className: "select", value: form.companyId, onChange: (e) => setForm({ ...form, companyId: e.target.value }), children: companies.map((company) => _jsx("option", { value: company.id, children: company.tradeName }, company.id)) }) }), _jsx(Field, { label: "Sucursal", children: _jsx("select", { className: "select", value: form.branchId, onChange: (e) => setForm({ ...form, branchId: e.target.value }), children: branches.filter((branch) => !form.companyId || branch.companyId === form.companyId).map((branch) => _jsx("option", { value: branch.id, children: branch.name }, branch.id)) }) }), _jsx(Field, { label: "Codigo", children: _jsx("input", { className: "input", value: form.code, required: true, onChange: (e) => setForm({ ...form, code: e.target.value }) }) }), _jsx(Field, { label: "Nombre", children: _jsx("input", { className: "input", value: form.name, required: true, onChange: (e) => setForm({ ...form, name: e.target.value }) }) }), _jsx(Field, { label: "Descripcion", children: _jsx("input", { className: "input", value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }) }) }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Principal" }), _jsx("input", { type: "checkbox", checked: form.isMain, onChange: (e) => setForm({ ...form, isMain: e.target.checked }) })] })] }), _jsx(ModalActions, { onClose: onClose })] }) });
}
function InventoryBalancesPage() {
    const [rows, setRows] = useState([]);
    const load = () => api("/inventory/balances").then((page) => setRows(page.data));
    useEffect(() => void load(), []);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Existencias" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Producto" }), _jsx("th", { children: "Bodega" }), _jsx("th", { children: "Disponible" }), _jsx("th", { children: "Fisico" }), _jsx("th", { children: "Reservado" }), _jsx("th", { children: "Costo promedio" })] }) }), _jsx("tbody", { children: rows.map((row) => _jsxs("tr", { children: [_jsxs("td", { children: [row.catalogItem.name, _jsx("div", { className: "muted", children: row.catalogItem.internalCode })] }), _jsx("td", { children: row.warehouse.name }), _jsx("td", { children: row.available }), _jsx("td", { children: row.onHand }), _jsx("td", { children: row.reserved }), _jsx("td", { children: row.averageCost })] }, row.id)) })] }) })] });
}
function StockEntriesPage() {
    const [entries, setEntries] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [items, setItems] = useState([]);
    const [form, setForm] = useState({ warehouseId: "", supplierId: "", type: "PURCHASE_INVOICE", documentNumber: "", documentDate: new Date().toISOString().slice(0, 10), reason: "", reference: "", catalogItemId: "", quantity: "1", unitCost: "0.00" });
    const load = () => Promise.all([api("/inventory/entries"), api("/warehouses"), api("/suppliers"), api("/catalog/items?type=PRODUCT")]).then(([entryPage, warehousePage, supplierPage, itemPage]) => { setEntries(entryPage.data); setWarehouses(warehousePage.data); setSuppliers(supplierPage.data); setItems(itemPage.data); setForm((old) => ({ ...old, warehouseId: old.warehouseId || warehousePage.data[0]?.id || "", supplierId: old.supplierId || supplierPage.data[0]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
    useEffect(() => void load(), []);
    const warehouse = warehouses.find((row) => row.id === form.warehouseId);
    const submit = async (event) => { event.preventDefault(); await api("/inventory/entries", { method: "POST", body: JSON.stringify({ companyId: warehouse?.companyId, warehouseId: form.warehouseId, supplierId: form.type === "PURCHASE_INVOICE" ? form.supplierId : undefined, type: form.type, documentNumber: form.documentNumber, documentDate: form.documentDate, reason: form.reason, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, quantity: form.quantity, unitCost: form.unitCost }] }) }); await load(); };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Ingresos de inventario" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "form", onSubmit: submit, children: [_jsxs("div", { className: "form-grid", children: [_jsx(LookupSelect, { label: "Bodega", value: form.warehouseId, rows: warehouses, onChange: (value) => setForm({ ...form, warehouseId: value }) }), _jsx(Field, { label: "Tipo", children: _jsxs("select", { className: "select", value: form.type, onChange: (e) => setForm({ ...form, type: e.target.value }), children: [_jsx("option", { value: "PURCHASE_INVOICE", children: "Factura compra" }), _jsx("option", { value: "MANUAL", children: "Manual" }), _jsx("option", { value: "OPENING_BALANCE", children: "Saldo inicial" })] }) }), _jsx(LookupSelect, { label: "Proveedor", value: form.supplierId, rows: suppliers, onChange: (value) => setForm({ ...form, supplierId: value }) }), _jsx(Field, { label: "Documento", children: _jsx("input", { className: "input", value: form.documentNumber, onChange: (e) => setForm({ ...form, documentNumber: e.target.value }) }) }), _jsx(Field, { label: "Fecha", children: _jsx("input", { className: "input", type: "date", value: form.documentDate, onChange: (e) => setForm({ ...form, documentDate: e.target.value }) }) }), _jsx(Field, { label: "Referencia", children: _jsx("input", { className: "input", value: form.reference, onChange: (e) => setForm({ ...form, reference: e.target.value }) }) }), _jsx(Field, { label: "Motivo", children: _jsx("input", { className: "input", value: form.reason, onChange: (e) => setForm({ ...form, reason: e.target.value }) }) }), _jsx(LookupSelect, { label: "Producto", value: form.catalogItemId, rows: items, onChange: (value) => setForm({ ...form, catalogItemId: value }) }), _jsx(Field, { label: "Cantidad", children: _jsx("input", { className: "input", value: form.quantity, required: true, onChange: (e) => setForm({ ...form, quantity: e.target.value }) }) }), _jsx(Field, { label: "Costo unitario", children: _jsx("input", { className: "input", value: form.unitCost, required: true, onChange: (e) => setForm({ ...form, unitCost: e.target.value }) }) })] }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(Truck, { size: 18 }), " Crear ingreso"] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Tipo" }), _jsx("th", { children: "Bodega" }), _jsx("th", { children: "Documento" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: entries.map((entry) => _jsxs("tr", { children: [_jsx("td", { children: entry.type }), _jsx("td", { children: entry.warehouse?.name }), _jsx("td", { children: entry.documentNumber ?? entry.reference ?? entry.reason }), _jsx("td", { children: entry.status }), _jsx("td", { className: "row-actions", children: entry.status === "DRAFT" ? _jsx("button", { className: "btn btn--primary", onClick: () => api(`/inventory/entries/${entry.id}/confirm`, { method: "PATCH" }).then(load), children: "Confirmar" }) : null })] }, entry.id)) })] }) })] });
}
function KardexPage() {
    const [rows, setRows] = useState([]);
    const load = () => api("/inventory/kardex").then((page) => setRows(page.data));
    useEffect(() => void load(), []);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Kardex" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha" }), _jsx("th", { children: "Producto" }), _jsx("th", { children: "Bodega" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Entrada" }), _jsx("th", { children: "Salida" }), _jsx("th", { children: "Saldo" }), _jsx("th", { children: "Costo" })] }) }), _jsx("tbody", { children: rows.map((row) => _jsxs("tr", { children: [_jsx("td", { children: new Date(row.createdAt).toLocaleDateString() }), _jsx("td", { children: row.catalogItem.name }), _jsx("td", { children: row.warehouse.name }), _jsx("td", { children: row.type }), _jsx("td", { children: row.quantityIn }), _jsx("td", { children: row.quantityOut }), _jsxs("td", { children: [row.previousOnHand, " a ", row.nextOnHand] }), _jsx("td", { children: row.unitCost })] }, row.id)) })] }) })] });
}
function TransfersPage() {
    const [rows, setRows] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [items, setItems] = useState([]);
    const [form, setForm] = useState({ sourceWarehouseId: "", destinationWarehouseId: "", catalogItemId: "", quantity: "1", reason: "", reference: "" });
    const load = () => Promise.all([api("/inventory/transfers"), api("/warehouses"), api("/catalog/items?type=PRODUCT")]).then(([transferPage, warehousePage, itemPage]) => { setRows(transferPage.data); setWarehouses(warehousePage.data); setItems(itemPage.data); setForm((old) => ({ ...old, sourceWarehouseId: old.sourceWarehouseId || warehousePage.data[0]?.id || "", destinationWarehouseId: old.destinationWarehouseId || warehousePage.data[1]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
    useEffect(() => void load(), []);
    const source = warehouses.find((row) => row.id === form.sourceWarehouseId);
    const submit = async (event) => { event.preventDefault(); await api("/inventory/transfers", { method: "POST", body: JSON.stringify({ companyId: source?.companyId, sourceWarehouseId: form.sourceWarehouseId, destinationWarehouseId: form.destinationWarehouseId, reason: form.reason, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, quantity: form.quantity }] }) }); await load(); };
    const transition = (id, action) => api(`/inventory/transfers/${id}/${action}`, { method: "PATCH" }).then(load);
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Transferencias" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "form-grid", onSubmit: submit, children: [_jsx(LookupSelect, { label: "Origen", value: form.sourceWarehouseId, rows: warehouses, onChange: (value) => setForm({ ...form, sourceWarehouseId: value }) }), _jsx(LookupSelect, { label: "Destino", value: form.destinationWarehouseId, rows: warehouses, onChange: (value) => setForm({ ...form, destinationWarehouseId: value }) }), _jsx(LookupSelect, { label: "Producto", value: form.catalogItemId, rows: items, onChange: (value) => setForm({ ...form, catalogItemId: value }) }), _jsx(Field, { label: "Cantidad", children: _jsx("input", { className: "input", value: form.quantity, required: true, onChange: (e) => setForm({ ...form, quantity: e.target.value }) }) }), _jsx(Field, { label: "Referencia", children: _jsx("input", { className: "input", value: form.reference, onChange: (e) => setForm({ ...form, reference: e.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(ArrowRightLeft, { size: 18 }), " Crear transferencia"] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Origen" }), _jsx("th", { children: "Destino" }), _jsx("th", { children: "Estado" }), _jsx("th", { children: "Lineas" }), _jsx("th", {})] }) }), _jsx("tbody", { children: rows.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.sourceWarehouse.name }), _jsx("td", { children: row.destinationWarehouse.name }), _jsx("td", { children: row.status }), _jsx("td", { children: row.lines.length }), _jsxs("td", { className: "row-actions", children: [row.status === "DRAFT" ? _jsx("button", { className: "btn btn--secondary", onClick: () => transition(row.id, "request"), children: "Solicitar" }) : null, row.status === "REQUESTED" ? _jsx("button", { className: "btn btn--secondary", onClick: () => transition(row.id, "approve"), children: "Aprobar" }) : null, row.status === "APPROVED" ? _jsx("button", { className: "btn btn--secondary", onClick: () => transition(row.id, "dispatch"), children: "Despachar" }) : null, row.status === "DISPATCHED" ? _jsx("button", { className: "btn btn--primary", onClick: () => transition(row.id, "receive"), children: "Recibir" }) : null] })] }, row.id)) })] }) })] });
}
function AdjustmentsPage() {
    const [rows, setRows] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [items, setItems] = useState([]);
    const [form, setForm] = useState({ warehouseId: "", catalogItemId: "", difference: "1", unitCost: "0.00", reason: "", reference: "" });
    const load = () => Promise.all([api("/inventory/adjustments"), api("/warehouses"), api("/catalog/items?type=PRODUCT")]).then(([adjustmentPage, warehousePage, itemPage]) => { setRows(adjustmentPage.data); setWarehouses(warehousePage.data); setItems(itemPage.data); setForm((old) => ({ ...old, warehouseId: old.warehouseId || warehousePage.data[0]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
    useEffect(() => void load(), []);
    const submit = async (event) => { event.preventDefault(); await api("/inventory/adjustments", { method: "POST", body: JSON.stringify({ warehouseId: form.warehouseId, reason: form.reason, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, difference: form.difference, unitCost: form.unitCost }] }) }); await load(); };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Ajustes" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "form-grid", onSubmit: submit, children: [_jsx(LookupSelect, { label: "Bodega", value: form.warehouseId, rows: warehouses, onChange: (value) => setForm({ ...form, warehouseId: value }) }), _jsx(LookupSelect, { label: "Producto", value: form.catalogItemId, rows: items, onChange: (value) => setForm({ ...form, catalogItemId: value }) }), _jsx(Field, { label: "Diferencia", children: _jsx("input", { className: "input", value: form.difference, required: true, onChange: (e) => setForm({ ...form, difference: e.target.value }) }) }), _jsx(Field, { label: "Costo", children: _jsx("input", { className: "input", value: form.unitCost, onChange: (e) => setForm({ ...form, unitCost: e.target.value }) }) }), _jsx(Field, { label: "Motivo", children: _jsx("input", { className: "input", value: form.reason, required: true, onChange: (e) => setForm({ ...form, reason: e.target.value }) }) }), _jsx(Field, { label: "Referencia", children: _jsx("input", { className: "input", value: form.reference, required: true, onChange: (e) => setForm({ ...form, reference: e.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(Scale, { size: 18 }), " Crear ajuste"] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Bodega" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: rows.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.warehouse.name }), _jsx("td", { children: row.reason }), _jsx("td", { children: row.status }), _jsx("td", { children: row.status === "DRAFT" ? _jsx("button", { className: "btn btn--primary", onClick: () => api(`/inventory/adjustments/${row.id}/confirm`, { method: "PATCH" }).then(load), children: "Confirmar" }) : null })] }, row.id)) })] }) })] });
}
function CountsPage() {
    const [rows, setRows] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [items, setItems] = useState([]);
    const [form, setForm] = useState({ warehouseId: "", catalogItemId: "", physicalQty: "0", reference: "" });
    const load = () => Promise.all([api("/inventory/counts"), api("/warehouses"), api("/catalog/items?type=PRODUCT")]).then(([countPage, warehousePage, itemPage]) => { setRows(countPage.data); setWarehouses(warehousePage.data); setItems(itemPage.data); setForm((old) => ({ ...old, warehouseId: old.warehouseId || warehousePage.data[0]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
    useEffect(() => void load(), []);
    const submit = async (event) => { event.preventDefault(); await api("/inventory/counts", { method: "POST", body: JSON.stringify({ warehouseId: form.warehouseId, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, physicalQty: form.physicalQty }] }) }); await load(); };
    return _jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Conteos fisicos" }), _jsx("div", { className: "card", children: _jsxs("form", { className: "form-grid", onSubmit: submit, children: [_jsx(LookupSelect, { label: "Bodega", value: form.warehouseId, rows: warehouses, onChange: (value) => setForm({ ...form, warehouseId: value }) }), _jsx(LookupSelect, { label: "Producto", value: form.catalogItemId, rows: items, onChange: (value) => setForm({ ...form, catalogItemId: value }) }), _jsx(Field, { label: "Cantidad fisica", children: _jsx("input", { className: "input", value: form.physicalQty, required: true, onChange: (e) => setForm({ ...form, physicalQty: e.target.value }) }) }), _jsx(Field, { label: "Referencia", children: _jsx("input", { className: "input", value: form.reference, onChange: (e) => setForm({ ...form, reference: e.target.value }) }) }), _jsxs("button", { className: "btn btn--primary", children: [_jsx(ClipboardCheck, { size: 18 }), " Crear conteo"] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Bodega" }), _jsx("th", { children: "Referencia" }), _jsx("th", { children: "Estado" }), _jsx("th", { children: "Ajuste" }), _jsx("th", {})] }) }), _jsx("tbody", { children: rows.map((row) => _jsxs("tr", { children: [_jsx("td", { children: row.warehouse.name }), _jsx("td", { children: row.reference }), _jsx("td", { children: row.status }), _jsx("td", { children: row.adjustmentId ?? "" }), _jsx("td", { children: row.status !== "APPROVED" ? _jsx("button", { className: "btn btn--primary", onClick: () => api(`/inventory/counts/${row.id}/approve`, { method: "PATCH" }).then(load), children: "Aprobar" }) : null })] }, row.id)) })] }) })] });
}
function LookupSelect({ label, value, rows, onChange }) {
    return _jsx(Field, { label: label, children: _jsx("select", { className: "select", value: value, required: true, onChange: (event) => onChange(event.target.value), children: rows.map((row) => _jsxs("option", { value: row.id, children: [row.code || row.internalCode ? `${row.code ?? row.internalCode} - ` : "", row.name ?? row.legalName] }, row.id)) }) });
}
function Modal({ title, children, onClose }) {
    return _jsx("div", { className: "modal-backdrop", children: _jsxs("div", { className: "modal", children: [_jsxs("div", { className: "modal__header", children: [_jsx("strong", { children: title }), _jsx("button", { className: "btn btn--ghost", onClick: onClose, children: "Cerrar" })] }), _jsx("div", { className: "modal__body", children: children })] }) });
}
function ModalActions({ onClose }) {
    return _jsxs("div", { className: "modal__footer", children: [_jsx("button", { className: "btn btn--secondary", type: "button", onClick: onClose, children: "Cancelar" }), _jsx("button", { className: "btn btn--primary", type: "submit", children: "Guardar" })] });
}
function personCategoryLabel(category) {
    return { CLIENT: "Cliente", SUPPLIER: "Proveedor", EMPLOYEE: "Empleado" }[category];
}
function personIdentificationLabel(type) {
    return { CEDULA: "Cedula", RUC: "RUC", PASSPORT: "Pasaporte", OTHER: "Otro" }[type];
}
function customerTypeLabel(type) {
    return { WHOLESALE: "Mayorista", RETAIL: "Minorista", FINAL_CONSUMER: "Consumidor final" }[type];
}
function customerDiscountRate(type) {
    return { WHOLESALE: 5, RETAIL: 3, FINAL_CONSUMER: 0 }[type];
}
function clampQuantity(value, maxValue) {
    if (value === "") {
        return "";
    }
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
        return "0";
    }
    const max = Number(maxValue ?? parsed);
    return String(Math.max(0, Math.min(parsed, Number.isFinite(max) ? max : parsed)));
}
function normalizeMoneyInput(value) {
    if (value === "") {
        return "";
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? String(Math.max(0, parsed)) : "0";
}
function formatMoney(value) {
    return value.toLocaleString("es-EC", { style: "currency", currency: "USD" });
}
function labelFor(key) {
    return {
        legalName: "Razon social",
        tradeName: "Nombre comercial",
        ruc: "RUC",
        mainAddress: "Direccion matriz",
        email: "Correo",
        phone: "Telefono",
        sriEnvironment: "Ambiente SRI",
        currency: "Moneda",
        timezone: "Zona horaria",
        code: "Codigo",
        name: "Nombre",
        address: "Direccion",
        managerName: "Responsable",
        sriEstablishmentCode: "Establecimiento SRI",
        internalCode: "Codigo interno",
        barcode: "Codigo de barras",
        salePrice: "Precio de venta",
        cost: "Costo",
        fiscalId: "Identificacion",
        identificationType: "Tipo de identificacion",
        identificationNumber: "Cedula/RUC",
        description: "Descripcion",
        documentNumber: "Documento",
        documentDate: "Fecha",
        reason: "Motivo",
        reference: "Referencia"
    }[key] ?? key;
}
