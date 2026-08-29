import type { FormEvent} from "react";
import { useEffect, useState, type ReactElement } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams
} from "react-router-dom";
import {
  ArrowRightLeft,
  Banknote,
  BookOpen,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Boxes,
  CreditCard,
  FolderTree,
  Home,
  ImagePlus,
  KeyRound,
  Landmark,
  LogOut,
  MapPin,
  PackagePlus,
  Plus,
  ReceiptText,
  Scale,
  ShieldCheck,
  Split,
  Trash2,
  Truck,
  UsersRound,
  WalletCards,
  Warehouse as WarehouseIcon
} from "lucide-react";
import {
  api,
  type Branch,
  type CatalogItem,
  type CatalogType,
  type Category,
  type Company,
  type CustomerType,
  type InventoryMovement,
  getSession,
  type Page,
  type Person,
  type PersonCategory,
  type PersonIdentificationType,
  type Sale,
  setSession,
  type Session,
  type StockAdjustment,
  type StockBalance,
  type StockCount,
  type StockEntry,
  type StockTransfer,
  type Subcategory,
  type Supplier,
  type TaxRate,
  type Warehouse,
} from "./api";

function useSessionState() {
  const [session, update] = useState<Session | null>(() => getSession());
  const set = (value: Session | null) => {
    setSession(value);
    update(value);
  };
  return [session, set] as const;
}

export function App() {
  const [session, setSessionValue] = useSessionState();
  return (
    <Routes>
      <Route path="/login" element={<LoginPage onLogin={setSessionValue} />} />
      <Route path="/*" element={session ? <Shell session={session} onLogout={() => setSessionValue(null)} /> : <Navigate to="/login" />} />
    </Routes>
  );
}

function LoginPage({ onLogin }: { onLogin: (session: Session) => void }) {
  const [email, setEmail] = useState(import.meta.env.VITE_DEMO_EMAIL ?? "admin@example.com");
  const [password, setPassword] = useState(import.meta.env.VITE_DEMO_PASSWORD ?? "");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const session = await api<Session>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      onLogin(session);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesion.");
    }
  }

  return (
    <main className="login-page">
      <form className="login-card form" onSubmit={submit}>
        <div>
          <h1 className="login-title">POS Administrativo</h1>
          <p className="muted">Acceso seguro por tenant</p>
        </div>
        {error ? <div className="alert alert--error">{error}</div> : null}
        <Field label="Correo">
          <input className="input" value={email} type="email" required onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Contrasena">
          <input className="input" value={password} type="password" required onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button className="btn btn--brand" type="submit">
          <KeyRound size={18} /> Entrar
        </button>
      </form>
    </main>
  );
}

function Shell({ session, onLogout }: { session: Session; onLogout: () => void }) {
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
  ] as const;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar__brand">MASCOTA URBANA POS</div>
        <nav className="sidebar__nav">
          {links.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `sidebar__link${isActive ? " sidebar__link--active" : ""}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div>
            <strong>{session.user.name}</strong>
            <div className="muted">{session.user.email}</div>
          </div>
          <button className="btn btn--secondary" type="button" onClick={onLogout}>
            <LogOut size={18} /> Salir
          </button>
        </header>
        <main className="page">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="payment-methods" element={<PaymentMethodsPage />} />
            <Route path="customer-types" element={<CustomerTypesPage />} />
            <Route path="companies" element={<CompaniesPage />} />
            <Route path="branches" element={<BranchesPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="subcategories" element={<SubcategoriesPage />} />
            <Route path="items" element={<ItemsPage />} />
            <Route path="items/:id" element={<ItemDetailPage />} />
            <Route path="people" element={<PeoplePage />} />
            <Route path="sales" element={<SalesPage />} />
            <Route path="suppliers" element={<SuppliersPage />} />
            <Route path="warehouses" element={<WarehousesPage />} />
            <Route path="inventory" element={<InventoryBalancesPage />} />
            <Route path="stock-entries" element={<StockEntriesPage />} />
            <Route path="kardex" element={<KardexPage />} />
            <Route path="transfers" element={<TransfersPage />} />
            <Route path="adjustments" element={<AdjustmentsPage />} />
            <Route path="counts" element={<CountsPage />} />
            <Route path="403" element={<SimplePage title="403" text="No tienes permisos para esta pagina." />} />
            <Route path="*" element={<SimplePage title="404" text="La pagina solicitada no existe." />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function PageHeader({ title, action }: { title: string; action?: ReactElement }) {
  return (
    <div className="page-header">
      <div>
        <div className="breadcrumbs">Inicio / {title}</div>
        <h1 className="page-title">{title}</h1>
      </div>
      {action}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactElement }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status === "ACTIVE" ? "badge--active" : "badge--inactive"}`}>{status === "ACTIVE" ? "Activo" : "Inactivo"}</span>;
}

function Dashboard() {
  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="stat-grid">
        <div className="card">
          <strong>Base funcional</strong>
          <p className="muted">Auth, tenant, empresas, sucursales, roles, catalogo, proveedores e inventario.</p>
        </div>
        <div className="card">
          <strong>Inventario</strong>
          <p className="muted">Ingresos, kardex, transferencias, ajustes, conteos y costo promedio movil.</p>
        </div>
      </div>
    </>
  );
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
] as const;

function PaymentMethodsPage() {
  return (
    <>
      <PageHeader title="Formas de pago" />
      <div className="payment-method-grid">
        {paymentMethods.map((method) => (
          <article className="payment-method-card" key={method.code}>
            <div className="payment-method-card__icon">
              <method.Icon size={22} />
            </div>
            <div>
              <strong>{method.name}</strong>
              <p className="muted">{method.availability}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Codigo</th>
              <th>Forma de pago</th>
              <th>Validacion</th>
              <th>Conciliacion</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {paymentMethods.map((method) => (
              <tr key={method.code}>
                <td>{method.code}</td>
                <td>{method.name}</td>
                <td>{method.proof}</td>
                <td>{method.settlement}</td>
                <td><StatusBadge status="ACTIVE" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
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
] as const;

function CustomerTypesPage() {
  return (
    <>
      <PageHeader title="Tipos de cliente" />
      <div className="payment-method-grid">
        {customerTypes.map((type) => (
          <article className="payment-method-card" key={type.code}>
            <div className="payment-method-card__icon">
              <type.Icon size={22} />
            </div>
            <div>
              <strong>{type.name}</strong>
              <p className="muted">{type.scope}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Codigo</th>
              <th>Tipo de cliente</th>
              <th>Aplicacion</th>
              <th>Precio</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {customerTypes.map((type) => (
              <tr key={type.code}>
                <td>{type.code}</td>
                <td>{type.name}</td>
                <td>{type.availability}</td>
                <td>{type.pricing}</td>
                <td><StatusBadge status="ACTIVE" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SimplePage({ title, text }: { title: string; text: string }) {
  return (
    <div className="card">
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}

function CompaniesPage() {
  const [data, setData] = useState<Company[]>([]);
  const [editing, setEditing] = useState<Company | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const load = () => api<Page<Company>>("/companies").then((page) => setData(page.data));
  useEffect(() => void load(), []);
  return (
    <>
      <PageHeader title="Empresas" action={<button className="btn btn--primary" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={18} /> Nueva empresa</button>} />
      {error ? <div className="alert alert--error">{error}</div> : null}
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Razon social</th><th>RUC</th><th>Correo</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id}>
                <td>{row.legalName}<div className="muted">{row.tradeName}</div></td>
                <td>{row.ruc}</td>
                <td>{row.email}</td>
                <td><StatusBadge status={row.status} /></td>
                <td className="row-actions"><button className="btn btn--secondary" onClick={() => { setEditing(row); setOpen(true); }}>Editar</button><button className="btn btn--danger" onClick={() => api(`/companies/${row.id}/disable`, { method: "PATCH" }).then(load).catch((err) => setError(String(err)))}>Desactivar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open ? <CompanyModal company={editing} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); void load(); }} /> : null}
    </>
  );
}

function CompanyModal({ company, onClose, onSaved }: { company: Company | null; onClose: () => void; onSaved: () => void }) {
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
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await api(company ? `/companies/${company.id}` : "/companies", { method: company ? "PATCH" : "POST", body: JSON.stringify(form) });
    onSaved();
  };
  return <Modal title={company ? "Editar empresa" : "Crear empresa"} onClose={onClose}><form className="form" onSubmit={submit}><div className="form-grid">{Object.entries(form).map(([key, value]) => <Field key={key} label={labelFor(key)}><input className="input" value={value} required onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>)}</div><ModalActions onClose={onClose} /></form></Modal>;
}

function BranchesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [data, setData] = useState<Branch[]>([]);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [open, setOpen] = useState(false);
  const load = () => Promise.all([api<Page<Branch>>("/branches"), api<Page<Company>>("/companies")]).then(([branches, companyPage]) => { setData(branches.data); setCompanies(companyPage.data); });
  useEffect(() => void load(), []);
  return <><PageHeader title="Sucursales" action={<button className="btn btn--primary" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={18} /> Nueva sucursal</button>} /><div className="table-wrap"><table className="table"><thead><tr><th>Codigo</th><th>Nombre</th><th>Empresa</th><th>Responsable</th><th>Estado</th><th></th></tr></thead><tbody>{data.map((row) => <tr key={row.id}><td>{row.code}</td><td>{row.name}</td><td>{row.company?.tradeName}</td><td>{row.managerName}</td><td><StatusBadge status={row.status} /></td><td className="row-actions"><button className="btn btn--secondary" onClick={() => { setEditing(row); setOpen(true); }}>Editar</button><button className="btn btn--danger" onClick={() => api(`/branches/${row.id}/disable`, { method: "PATCH" }).then(load)}>Desactivar</button></td></tr>)}</tbody></table></div>{open ? <BranchModal branch={editing} companies={companies} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); void load(); }} /> : null}</>;
}

function BranchModal({ branch, companies, onClose, onSaved }: { branch: Branch | null; companies: Company[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: branch?.companyId ?? companies[0]?.id ?? "", code: branch?.code ?? "", name: branch?.name ?? "", address: branch?.address ?? "", phone: branch?.phone ?? "", email: branch?.email ?? "", managerName: branch?.managerName ?? "", sriEstablishmentCode: branch?.sriEstablishmentCode ?? "001" } as any);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api(branch ? `/branches/${branch.id}` : "/branches", { method: branch ? "PATCH" : "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id }) }); onSaved(); };
  return <Modal title={branch ? "Editar sucursal" : "Crear sucursal"} onClose={onClose}><form className="form" onSubmit={submit}><Field label="Empresa"><select className="select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>{companies.map((c) => <option key={c.id} value={c.id}>{c.tradeName}</option>)}</select></Field><div className="form-grid">{["code","name","address","phone","email","managerName","sriEstablishmentCode"].map((key) => <Field key={key} label={labelFor(key)}><input className="input" value={form[key]} required onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>)}</div><ModalActions onClose={onClose} /></form></Modal>;
}

function RolesPage() {
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [name, setName] = useState("");
  const load = () => Promise.all([api<any[]>("/roles"), api<any[]>("/permissions")]).then(([r, p]) => { setRoles(r); setPermissions(p); });
  useEffect(() => void load(), []);
  const create = async (event: FormEvent) => { event.preventDefault(); await api("/roles", { method: "POST", body: JSON.stringify({ name }) }); setName(""); await load(); };
  return <><PageHeader title="Roles" /><div className="card"><form className="cluster" onSubmit={create}><input className="input" value={name} required placeholder="Nombre del rol" onChange={(e) => setName(e.target.value)} /><button className="btn btn--primary"><Plus size={18} /> Crear rol</button></form></div><div className="stack">{roles.map((role) => <div className="card" key={role.id}><strong>{role.name}</strong><div className="cluster">{permissions.map((permission) => <label key={permission.id}><input type="checkbox" defaultChecked={role.permissions?.some((row: any) => row.permission.code === permission.code)} onChange={async (e) => { const current = new Set(role.permissions?.map((row: any) => row.permission.code)); if (e.target.checked) current.add(permission.code); else current.delete(permission.code); await api(`/roles/${role.id}/permissions`, { method: "POST", body: JSON.stringify({ permissionCodes: [...current] }) }); await load(); }} /> {permission.code}</label>)}</div></div>)}</div></>;
}

function CategoriesPage() {
  const [data, setData] = useState<Category[]>([]);
  const [form, setForm] = useState({ type: "PRODUCT" as CatalogType, name: "", description: "" });
  const load = () => api<Category[]>("/catalog/categories").then(setData);
  useEffect(() => void load(), []);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/catalog/categories", { method: "POST", body: JSON.stringify(form) }); setForm({ ...form, name: "", description: "" }); await load(); };
  return <><PageHeader title="Categorias" /><div className="card"><form className="form-grid" onSubmit={submit}><Field label="Tipo"><select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CatalogType })}><option value="PRODUCT">Producto</option><option value="SERVICE">Servicio</option></select></Field><Field label="Nombre"><input className="input" value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><button className="btn btn--primary"><Plus size={18} /> Crear categoria</button></form></div><SimpleCatalogTable rows={data} disablePath="/catalog/categories" reload={load} /></>;
}

function SubcategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<Subcategory[]>([]);
  const [form, setForm] = useState({ categoryId: "", name: "", description: "" });
  const load = () => Promise.all([api<Category[]>("/catalog/categories"), api<Subcategory[]>("/catalog/subcategories")]).then(([c, s]) => { setCategories(c); setData(s); setForm((old) => ({ ...old, categoryId: old.categoryId || c[0]?.id || "" })); });
  useEffect(() => void load(), []);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/catalog/subcategories", { method: "POST", body: JSON.stringify(form) }); setForm({ ...form, name: "", description: "" }); await load(); };
  return <><PageHeader title="Subcategorias" /><div className="card"><form className="form-grid" onSubmit={submit}><Field label="Categoria"><select className="select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.type} - {c.name}</option>)}</select></Field><Field label="Nombre"><input className="input" value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><button className="btn btn--primary"><Plus size={18} /> Crear subcategoria</button></form></div><SimpleCatalogTable rows={data} disablePath="/catalog/subcategories" reload={load} /></>;
}

function SimpleCatalogTable({ rows, disablePath, reload }: { rows: any[]; disablePath: string; reload: () => Promise<void> }) {
  return <div className="table-wrap"><table className="table"><thead><tr><th>Nombre</th><th>Tipo/Categoria</th><th>Estado</th><th></th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.type ?? row.category?.name}</td><td><StatusBadge status={row.status} /></td><td className="row-actions"><button className="btn btn--danger" onClick={() => api(`${disablePath}/${row.id}/disable`, { method: "PATCH" }).then(reload)}>Desactivar</button></td></tr>)}</tbody></table></div>;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" });
}

async function compressProductImage(file: File): Promise<File> {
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
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("No se pudo comprimir la imagen."))), "image/jpeg", 0.78);
  });
  if (blob.size >= file.size) {
    return file;
  }
  return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
}

function ItemsPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [form, setForm] = useState({ branchId: "", categoryId: "", subcategoryId: "", taxRateId: "", name: "", description: "", internalCode: "", barcode: "", model: "", unitPrice: "0.00", pvp: "0.00", finalPrice: "0.00", status: "ACTIVE" as "ACTIVE" | "INACTIVE" });
  const productCategories = categories.filter((category) => category.type === "PRODUCT");
  const filteredSubcategories = subcategories.filter((subcategory) => subcategory.categoryId === form.categoryId);
  const load = () => Promise.all([api<Page<CatalogItem>>("/catalog/items?type=PRODUCT"), api<Page<Branch>>("/branches"), api<Category[]>("/catalog/categories?type=PRODUCT"), api<Subcategory[]>("/catalog/subcategories"), api<TaxRate[]>("/catalog/tax-rates")]).then(([itemPage, branchPage, categoryRows, subcategoryRows, taxRateRows]) => {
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
  const submit = async (event: FormEvent) => {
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
      const item = await api<CatalogItem>("/catalog/items", { method: "POST", body: JSON.stringify(payload) });
      if (file) {
        const compressed = await compressProductImage(file);
        const data = new FormData();
        data.set("file", compressed);
        data.set("position", "0");
        data.set("isPrimary", "true");
        await api(`/catalog/items/${item.id}/images`, { method: "POST", body: data });
      }
      navigate(`/items/${item.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  return <><PageHeader title="Productos" />{error ? <div className="alert alert--error">{error}</div> : null}<div className="card"><form className="form" onSubmit={submit}><div className="form-grid"><LookupSelect label="Sucursal" value={form.branchId} rows={branches} onChange={(value) => setForm({ ...form, branchId: value })} /><Field label="Categoria"><select className="select" value={form.categoryId} required onChange={(e) => { const categoryId = e.target.value; const nextSubcategory = subcategories.find((subcategory) => subcategory.categoryId === categoryId); setForm({ ...form, categoryId, subcategoryId: nextSubcategory?.id ?? "" }); }}>{productCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field><Field label="Subcategoria"><select className="select" value={form.subcategoryId} required onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })}>{filteredSubcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>)}</select></Field><Field label="Estado"><select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "ACTIVE" | "INACTIVE" })}><option value="ACTIVE">Activo</option><option value="INACTIVE">Inactivo</option></select></Field><Field label="Codigo ID"><input className="input" value={form.internalCode} required onChange={(e) => setForm({ ...form, internalCode: e.target.value })} /></Field><Field label="Nombre"><input className="input" value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Modelo"><input className="input" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></Field><Field label="Codigo de barras"><input className="input" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} /></Field><Field label="Precio unitario"><input className="input" value={form.unitPrice} required inputMode="decimal" onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} /></Field><Field label="PVP"><input className="input" value={form.pvp} required inputMode="decimal" onChange={(e) => setForm({ ...form, pvp: e.target.value })} /></Field><Field label="Precio final"><input className="input" value={form.finalPrice} required inputMode="decimal" onChange={(e) => setForm({ ...form, finalPrice: e.target.value })} /></Field><Field label="IVA"><select className="select" value={form.taxRateId} onChange={(e) => setForm({ ...form, taxRateId: e.target.value })}>{taxRates.map((taxRate) => <option key={taxRate.id} value={taxRate.id}>{taxRate.name}</option>)}</select></Field><Field label="Imagen referencial"><input className="input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field></div><Field label="Descripcion"><textarea className="input" value={form.description} rows={3} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field><button className="btn btn--primary"><PackagePlus size={18} /> Crear producto</button></form></div><div className="table-wrap"><table className="table"><thead><tr><th>Codigo ID</th><th>Nombre</th><th>Sucursal</th><th>Categoria</th><th>Modelo</th><th>Precio final</th><th>IVA</th><th>Estado</th><th>Actualizado</th><th></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.internalCode}</td><td>{item.name}<div className="muted">{item.description}</div></td><td>{item.branch?.name}</td><td>{item.subcategory.category.name} / {item.subcategory.name}</td><td>{item.model}</td><td>{item.finalPrice}</td><td>{item.taxRate?.name}</td><td><StatusBadge status={item.status} /></td><td>{formatDateTime(item.updatedAt)}</td><td className="row-actions"><Link className="btn btn--secondary" to={`/items/${item.id}`}>Ver</Link><button className="btn btn--danger" onClick={() => api(`/catalog/items/${item.id}/disable`, { method: "PATCH" }).then(load)}>Desactivar</button></td></tr>)}</tbody></table></div></>;
}

function ItemDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const load = () => api<CatalogItem>(`/catalog/items/${id}`).then(setItem);
  useEffect(() => {
    void load();
    // The id is the route boundary for this detail view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const upload = async (event: FormEvent) => { event.preventDefault(); if (!file || !item) return; setError(""); try { const compressed = await compressProductImage(file); const data = new FormData(); data.set("file", compressed); data.set("position", String(item.images.length)); data.set("isPrimary", String(item.images.length === 0)); await api(`/catalog/items/${item.id}/images`, { method: "POST", body: data }); setFile(null); await load(); } catch (err) { setError(err instanceof Error ? err.message : String(err)); } };
  if (!item) return <div className="card">Cargando...</div>;
  return <><PageHeader title={item.name} />{error ? <div className="alert alert--error">{error}</div> : null}<div className="card stack"><div><strong>{item.internalCode}</strong><p className="muted">{item.branch?.name} / {item.subcategory.category.name} / {item.subcategory.name}</p></div><div className="table-wrap"><table className="table"><tbody><tr><th>Descripcion</th><td>{item.description}</td></tr><tr><th>Modelo</th><td>{item.model}</td></tr><tr><th>Precio unitario</th><td>{item.unitPrice}</td></tr><tr><th>PVP</th><td>{item.pvp}</td></tr><tr><th>Precio final</th><td>{item.finalPrice}</td></tr><tr><th>Estado</th><td><StatusBadge status={item.status} /></td></tr><tr><th>Fecha de creacion</th><td>{formatDateTime(item.createdAt)}</td></tr><tr><th>Fecha de actualizacion</th><td>{formatDateTime(item.updatedAt)}</td></tr></tbody></table></div>{item.subcategory.category.type === "PRODUCT" ? <form className="cluster" onSubmit={upload}><input className="input" type="file" accept="image/png,image/jpeg,image/webp" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><button className="btn btn--primary"><ImagePlus size={18} /> Subir imagen</button></form> : <div className="alert alert--info">Los servicios no administran imagenes de producto.</div>}<div className="image-grid">{item.images.map((image) => <div className="image-card" key={image.id}><div className="image-card__preview">Imagen</div><div className="image-card__body"><strong>{image.originalFileName}</strong><span className="muted">{image.width}x{image.height} / {(image.sizeBytes / 1024).toFixed(0)} KB</span>{image.isPrimary ? <StatusBadge status="ACTIVE" /> : null}<button className="btn btn--secondary" onClick={() => api(`/catalog/items/${item.id}/images/${image.id}/primary`, { method: "PATCH" }).then(load)}>Principal</button></div></div>)}</div></div></>;
}

function PeoplePage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [data, setData] = useState<Person[]>([]);
  const [editing, setEditing] = useState<Person | null>(null);
  const [category, setCategory] = useState<"" | PersonCategory>("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const load = () => Promise.all([api<Page<Person>>(category ? `/people?category=${category}` : "/people"), api<Page<Company>>("/companies")]).then(([people, companyPage]) => { setData(people.data); setCompanies(companyPage.data); });
  // The category state is the filter boundary for this listing.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void load(), [category]);
  return <><PageHeader title="Personas" action={<button className="btn btn--primary" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={18} /> Nueva persona</button>} />{error ? <div className="alert alert--error">{error}</div> : null}<div className="card"><form className="cluster"><Field label="Categoria"><select className="select" value={category} onChange={(event) => setCategory(event.target.value as "" | PersonCategory)}><option value="">Todas</option><option value="CLIENT">Clientes</option><option value="SUPPLIER">Proveedores</option><option value="EMPLOYEE">Empleados</option></select></Field></form></div><div className="table-wrap"><table className="table"><thead><tr><th>Nombre</th><th>Categoria</th><th>Cedula/RUC</th><th>Empresa</th><th>Contacto</th><th>Estado</th><th></th></tr></thead><tbody>{data.map((row) => <tr key={row.id}><td>{row.name}</td><td>{personCategoryLabel(row.category)}</td><td>{row.identificationNumber}<div className="muted">{personIdentificationLabel(row.identificationType)}</div></td><td>{row.company?.tradeName}</td><td>{row.email}<div className="muted">{row.phone}</div></td><td><StatusBadge status={row.status} /></td><td className="row-actions"><button className="btn btn--secondary" onClick={() => { setEditing(row); setOpen(true); }}>Editar</button><button className="btn btn--danger" onClick={() => api(`/people/${row.id}/disable`, { method: "PATCH" }).then(load).catch((err) => setError(String(err)))}>Desactivar</button></td></tr>)}</tbody></table></div>{open ? <PersonModal person={editing} companies={companies} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); void load(); }} /> : null}</>;
}

function PersonModal({ person, companies, onClose, onSaved }: { person: Person | null; companies: Company[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: person?.companyId ?? companies[0]?.id ?? "", category: person?.category ?? "CLIENT" as PersonCategory, customerType: person?.customerType ?? "FINAL_CONSUMER" as CustomerType, identificationType: person?.identificationType ?? "CEDULA" as PersonIdentificationType, identificationNumber: person?.identificationNumber ?? "", name: person?.name ?? "", email: person?.email ?? "", phone: person?.phone ?? "" });
  const submit = async (event: FormEvent) => { event.preventDefault(); await api(person ? `/people/${person.id}` : "/people", { method: person ? "PATCH" : "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id }) }); onSaved(); };
  return <Modal title={person ? "Editar persona" : "Crear persona"} onClose={onClose}><form className="form" onSubmit={submit}><div className="form-grid"><Field label="Empresa"><select className="select" value={form.companyId} required onChange={(event) => setForm({ ...form, companyId: event.target.value })}>{companies.map((company) => <option key={company.id} value={company.id}>{company.tradeName}</option>)}</select></Field><Field label="Categoria"><select className="select" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as PersonCategory })}><option value="CLIENT">Cliente</option><option value="SUPPLIER">Proveedor</option><option value="EMPLOYEE">Empleado</option></select></Field><Field label="Tipo cliente"><select className="select" value={form.customerType} onChange={(event) => setForm({ ...form, customerType: event.target.value as CustomerType })}><option value="FINAL_CONSUMER">Consumidor final</option><option value="RETAIL">Minorista</option><option value="WHOLESALE">Mayorista</option></select></Field><Field label="Tipo ID"><select className="select" value={form.identificationType} onChange={(event) => setForm({ ...form, identificationType: event.target.value as PersonIdentificationType })}><option value="CEDULA">Cedula</option><option value="RUC">RUC</option><option value="PASSPORT">Pasaporte</option><option value="OTHER">Otro</option></select></Field>{["identificationNumber","name","email","phone"].map((key) => <Field key={key} label={labelFor(key)}><input className="input" value={(form as any)[key]} type={key === "email" ? "email" : "text"} required={["identificationNumber","name"].includes(key)} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></Field>)}</div><ModalActions onClose={onClose} /></form></Modal>;
}

type SaleLineForm = {
  catalogItemId: string;
  quantity: string;
  unitPrice: string;
  taxRateId: string;
  applyTax: boolean;
};

function SalesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [balances, setBalances] = useState<StockBalance[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerType, setCustomerType] = useState<CustomerType>("FINAL_CONSUMER");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<SaleLineForm[]>([]);
  const [showPersonForm, setShowPersonForm] = useState(false);
  const [personForm, setPersonForm] = useState({ identificationType: "CEDULA" as PersonIdentificationType, identificationNumber: "", name: "", email: "", phone: "", customerType: "FINAL_CONSUMER" as CustomerType });
  const [error, setError] = useState("");
  const load = () => Promise.all([api<Page<Company>>("/companies"), api<Page<Warehouse>>("/warehouses"), api<Page<Person>>("/people?category=CLIENT"), api<Page<StockBalance>>("/inventory/balances"), api<TaxRate[]>("/catalog/tax-rates"), api<Page<Sale>>("/sales")]).then(([companyPage, warehousePage, peoplePage, balancePage, taxRateRows, salePage]) => {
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
  const selectCustomer = (person: Person) => {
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
      const person = await api<Person>("/people", {
        method: "POST",
        body: JSON.stringify({ companyId: selectedWarehouse?.companyId || companies[0]?.id, category: "CLIENT", ...personForm })
      });
      setPeople((old) => [person, ...old]);
      selectCustomer(person);
      setShowPersonForm(false);
      setPersonForm({ identificationType: "CEDULA", identificationNumber: "", name: "", email: "", phone: "", customerType: "FINAL_CONSUMER" });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  const setProduct = (index: number, catalogItemId: string) => {
    const balance = warehouseBalances.find((row) => row.catalogItemId === catalogItemId);
    const taxRateId = balance?.catalogItem.taxRateId ?? taxRates[0]?.id ?? "";
    setLines((old) => old.map((line, lineIndex) => lineIndex === index ? { ...line, catalogItemId, quantity: clampQuantity(line.quantity || "1", balance?.available), unitPrice: balance?.catalogItem.finalPrice ?? line.unitPrice, taxRateId, applyTax: Number(balance?.catalogItem.taxRate?.ratePercent ?? 0) > 0 } : line));
  };
  const updateQuantity = (index: number, value: string) => {
    setLines((old) => old.map((line, lineIndex) => {
      if (lineIndex !== index) return line;
      const balance = warehouseBalances.find((row) => row.catalogItemId === line.catalogItemId);
      return { ...line, quantity: clampQuantity(value, balance?.available) };
    }));
  };
  const addLine = () => {
    const balance = warehouseBalances[0];
    setLines((old) => [...old, { catalogItemId: balance?.catalogItemId ?? "", quantity: balance ? clampQuantity("1", balance.available) : "1", unitPrice: balance?.catalogItem.finalPrice ?? "0.00", taxRateId: balance?.catalogItem.taxRateId ?? taxRates[0]?.id ?? "", applyTax: Number(balance?.catalogItem.taxRate?.ratePercent ?? 0) > 0 }]);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (lines.some((line) => !line.catalogItemId || Number(line.quantity) <= 0)) {
      setError("Cada detalle debe tener producto y cantidad mayor que cero.");
      return;
    }
    try {
      await api<Sale>("/sales", {
        method: "POST",
        body: JSON.stringify({ warehouseId, customerId: customerId || undefined, customerType, description, lines })
      });
      setLines([]);
      setDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  return <><PageHeader title="Ventas" />{error ? <div className="alert alert--error">{error}</div> : null}<div className="card"><form className="form" onSubmit={submit}><div className="form-grid"><Field label="Bodega"><select className="select" value={warehouseId} required onChange={(event) => { setWarehouseId(event.target.value); setLines([]); }}>{warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select></Field><Field label="Cliente"><input className="input" value={customerSearch} placeholder="Cedula o nombre" onChange={(event) => { setCustomerSearch(event.target.value); setCustomerId(""); }} /></Field><Field label="Tipo cliente"><select className="select" value={customerType} onChange={(event) => setCustomerType(event.target.value as CustomerType)}><option value="FINAL_CONSUMER">Consumidor final</option><option value="RETAIL">Minorista</option><option value="WHOLESALE">Mayorista</option></select></Field><Field label="Descuento"><input className="input" value={`${discountRate}%`} readOnly /></Field></div><div className="cluster">{filteredPeople.map((person) => <button className="btn btn--secondary" type="button" key={person.id} onClick={() => selectCustomer(person)}>{person.identificationNumber} - {person.name}</button>)}<button className="btn btn--secondary" type="button" onClick={() => setShowPersonForm(!showPersonForm)}><Plus size={18} /> Nuevo cliente</button></div>{showPersonForm ? <div className="form-grid"><Field label="Tipo ID"><select className="select" value={personForm.identificationType} onChange={(event) => setPersonForm({ ...personForm, identificationType: event.target.value as PersonIdentificationType })}><option value="CEDULA">Cedula</option><option value="RUC">RUC</option><option value="PASSPORT">Pasaporte</option><option value="OTHER">Otro</option></select></Field><Field label="Cedula/RUC"><input className="input" value={personForm.identificationNumber} required onChange={(event) => setPersonForm({ ...personForm, identificationNumber: event.target.value })} /></Field><Field label="Nombre"><input className="input" value={personForm.name} required onChange={(event) => setPersonForm({ ...personForm, name: event.target.value })} /></Field><Field label="Tipo cliente"><select className="select" value={personForm.customerType} onChange={(event) => setPersonForm({ ...personForm, customerType: event.target.value as CustomerType })}><option value="FINAL_CONSUMER">Consumidor final</option><option value="RETAIL">Minorista</option><option value="WHOLESALE">Mayorista</option></select></Field><Field label="Correo"><input className="input" value={personForm.email} type="email" onChange={(event) => setPersonForm({ ...personForm, email: event.target.value })} /></Field><Field label="Telefono"><input className="input" value={personForm.phone} onChange={(event) => setPersonForm({ ...personForm, phone: event.target.value })} /></Field><button className="btn btn--primary" type="button" onClick={createCustomer}><Plus size={18} /> Guardar cliente</button></div> : null}<div className="table-wrap"><table className="table"><thead><tr><th>Cant.</th><th>Producto</th><th>Stock</th><th>Precio U.</th><th>IVA</th><th>Desc.</th><th>Subtotal</th><th></th></tr></thead><tbody>{lines.map((line, index) => { const balance = warehouseBalances.find((row) => row.catalogItemId === line.catalogItemId); const quantity = Number(line.quantity || 0); const unitPrice = Number(line.unitPrice || 0); const subtotal = quantity * unitPrice; const discount = subtotal * discountRate / 100; const taxRate = taxRates.find((rate) => rate.id === line.taxRateId); const tax = line.applyTax ? (subtotal - discount) * Number(taxRate?.ratePercent ?? 0) / 100 : 0; return <tr key={index}><td><input className="input" value={line.quantity} inputMode="decimal" onChange={(event) => updateQuantity(index, event.target.value)} /></td><td><select className="select" value={line.catalogItemId} onChange={(event) => setProduct(index, event.target.value)}>{warehouseBalances.map((row) => <option key={row.id} value={row.catalogItemId}>{row.catalogItem.internalCode} - {row.catalogItem.name}</option>)}</select></td><td>{balance?.available ?? "0"}</td><td><input className="input" value={line.unitPrice} inputMode="decimal" onChange={(event) => setLines((old) => old.map((row, lineIndex) => lineIndex === index ? { ...row, unitPrice: normalizeMoneyInput(event.target.value) } : row))} /></td><td><label className="cluster"><input type="checkbox" checked={line.applyTax} onChange={(event) => setLines((old) => old.map((row, lineIndex) => lineIndex === index ? { ...row, applyTax: event.target.checked } : row))} /><select className="select" value={line.taxRateId} disabled={!line.applyTax} onChange={(event) => setLines((old) => old.map((row, lineIndex) => lineIndex === index ? { ...row, taxRateId: event.target.value } : row))}>{taxRates.map((rate) => <option key={rate.id} value={rate.id}>{rate.name}</option>)}</select></label></td><td>{formatMoney(discount)}</td><td>{formatMoney(subtotal - discount + tax)}</td><td><button className="btn btn--danger" type="button" onClick={() => setLines((old) => old.filter((_, lineIndex) => lineIndex !== index))}><Trash2 size={16} /></button></td></tr>; })}</tbody></table></div><div className="cluster"><button className="btn btn--secondary" type="button" onClick={addLine}><Plus size={18} /> Agregar detalle</button><button className="btn btn--primary" disabled={!warehouseId || lines.length === 0}><ReceiptText size={18} /> Guardar venta</button></div><Field label="Descripcion"><textarea className="input" value={description} rows={3} onChange={(event) => setDescription(event.target.value)} /></Field></form></div><div className="table-wrap"><table className="table"><tbody><tr><th>Subtotal</th><td>{formatMoney(totals.subtotal)}</td></tr><tr><th>Descuento</th><td>{formatMoney(totals.discount)}</td></tr><tr><th>Base IVA</th><td>{formatMoney(totals.taxable)}</td></tr><tr><th>IVA</th><td>{formatMoney(totals.tax)}</td></tr><tr><th>Total</th><td>{formatMoney(totals.total)}</td></tr></tbody></table></div><div className="table-wrap"><table className="table"><thead><tr><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Bodega</th><th>Total</th><th>Estado</th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id}><td>{formatDateTime(sale.createdAt)}</td><td>{sale.customer?.name ?? "Consumidor final"}</td><td>{customerTypeLabel(sale.customerType)}</td><td>{sale.warehouse?.name}</td><td>{formatMoney(Number(sale.total))}</td><td>{sale.status}</td></tr>)}</tbody></table></div></>;
}

function SuppliersPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [data, setData] = useState<Supplier[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const load = () => Promise.all([api<Page<Supplier>>("/suppliers"), api<Page<Company>>("/companies")]).then(([suppliers, companyPage]) => { setData(suppliers.data); setCompanies(companyPage.data); });
  useEffect(() => void load(), []);
  return <><PageHeader title="Proveedores" action={<button className="btn btn--primary" onClick={() => setOpen(true)}><Plus size={18} /> Nuevo proveedor</button>} />{error ? <div className="alert alert--error">{error}</div> : null}<div className="table-wrap"><table className="table"><thead><tr><th>Identificacion</th><th>Razon social</th><th>Empresa</th><th>Contacto</th><th>Estado</th><th></th></tr></thead><tbody>{data.map((row) => <tr key={row.id}><td>{row.fiscalId}<div className="muted">{row.identificationType}</div></td><td>{row.legalName}<div className="muted">{row.tradeName}</div></td><td>{row.company?.tradeName}</td><td>{row.email}<div className="muted">{row.phone}</div></td><td><StatusBadge status={row.status} /></td><td className="row-actions"><button className="btn btn--danger" onClick={() => api(`/suppliers/${row.id}/disable`, { method: "PATCH" }).then(load).catch((err) => setError(String(err)))}>Desactivar</button></td></tr>)}</tbody></table></div>{open ? <SupplierModal companies={companies} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); void load(); }} /> : null}</>;
}

function SupplierModal({ companies, onClose, onSaved }: { companies: Company[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: companies[0]?.id ?? "", fiscalId: "", identificationType: "RUC", legalName: "", tradeName: "", email: "", phone: "", address: "" });
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/suppliers", { method: "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id }) }); onSaved(); };
  return <Modal title="Crear proveedor" onClose={onClose}><form className="form" onSubmit={submit}><div className="form-grid"><Field label="Empresa"><select className="select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>{companies.map((company) => <option key={company.id} value={company.id}>{company.tradeName}</option>)}</select></Field><Field label="Tipo ID"><select className="select" value={form.identificationType} onChange={(e) => setForm({ ...form, identificationType: e.target.value })}><option value="RUC">RUC</option><option value="CEDULA">Cedula</option><option value="PASSPORT">Pasaporte</option><option value="OTHER">Otro</option></select></Field>{["fiscalId","legalName","tradeName","email","phone","address"].map((key) => <Field key={key} label={labelFor(key)}><input className="input" value={(form as any)[key]} required={["fiscalId","legalName"].includes(key)} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>)}</div><ModalActions onClose={onClose} /></form></Modal>;
}

function WarehousesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [data, setData] = useState<Warehouse[]>([]);
  const [open, setOpen] = useState(false);
  const load = () => Promise.all([api<Page<Warehouse>>("/warehouses"), api<Page<Company>>("/companies"), api<Page<Branch>>("/branches")]).then(([warehouses, companyPage, branchPage]) => { setData(warehouses.data); setCompanies(companyPage.data); setBranches(branchPage.data); });
  useEffect(() => void load(), []);
  return <><PageHeader title="Bodegas" action={<button className="btn btn--primary" onClick={() => setOpen(true)}><Plus size={18} /> Nueva bodega</button>} /><div className="table-wrap"><table className="table"><thead><tr><th>Codigo</th><th>Nombre</th><th>Sucursal</th><th>Principal</th><th>Estado</th><th></th></tr></thead><tbody>{data.map((row) => <tr key={row.id}><td>{row.code}</td><td>{row.name}<div className="muted">{row.description}</div></td><td>{row.branch?.name}</td><td>{row.isMain ? "Si" : "No"}</td><td><StatusBadge status={row.status} /></td><td className="row-actions"><button className="btn btn--danger" onClick={() => api(`/warehouses/${row.id}/disable`, { method: "PATCH" }).then(load)}>Desactivar</button></td></tr>)}</tbody></table></div>{open ? <WarehouseModal companies={companies} branches={branches} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); void load(); }} /> : null}</>;
}

function WarehouseModal({ companies, branches, onClose, onSaved }: { companies: Company[]; branches: Branch[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: companies[0]?.id ?? "", branchId: branches[0]?.id ?? "", code: "", name: "", description: "", isMain: false });
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/warehouses", { method: "POST", body: JSON.stringify({ ...form, companyId: form.companyId || companies[0]?.id, branchId: form.branchId || branches[0]?.id }) }); onSaved(); };
  return <Modal title="Crear bodega" onClose={onClose}><form className="form" onSubmit={submit}><div className="form-grid"><Field label="Empresa"><select className="select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>{companies.map((company) => <option key={company.id} value={company.id}>{company.tradeName}</option>)}</select></Field><Field label="Sucursal"><select className="select" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.filter((branch) => !form.companyId || branch.companyId === form.companyId).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></Field><Field label="Codigo"><input className="input" value={form.code} required onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Nombre"><input className="input" value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Descripcion"><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field><label className="field"><span>Principal</span><input type="checkbox" checked={form.isMain} onChange={(e) => setForm({ ...form, isMain: e.target.checked })} /></label></div><ModalActions onClose={onClose} /></form></Modal>;
}

function InventoryBalancesPage() {
  const [rows, setRows] = useState<StockBalance[]>([]);
  const load = () => api<Page<StockBalance>>("/inventory/balances").then((page) => setRows(page.data));
  useEffect(() => void load(), []);
  return <><PageHeader title="Existencias" /><div className="table-wrap"><table className="table"><thead><tr><th>Producto</th><th>Bodega</th><th>Disponible</th><th>Fisico</th><th>Reservado</th><th>Costo promedio</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.catalogItem.name}<div className="muted">{row.catalogItem.internalCode}</div></td><td>{row.warehouse.name}</td><td>{row.available}</td><td>{row.onHand}</td><td>{row.reserved}</td><td>{row.averageCost}</td></tr>)}</tbody></table></div></>;
}

function StockEntriesPage() {
  const [entries, setEntries] = useState<StockEntry[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [form, setForm] = useState({ warehouseId: "", supplierId: "", type: "PURCHASE_INVOICE", documentNumber: "", documentDate: new Date().toISOString().slice(0, 10), reason: "", reference: "", catalogItemId: "", quantity: "1", unitCost: "0.00" });
  const load = () => Promise.all([api<Page<StockEntry>>("/inventory/entries"), api<Page<Warehouse>>("/warehouses"), api<Page<Supplier>>("/suppliers"), api<Page<CatalogItem>>("/catalog/items?type=PRODUCT")]).then(([entryPage, warehousePage, supplierPage, itemPage]) => { setEntries(entryPage.data); setWarehouses(warehousePage.data); setSuppliers(supplierPage.data); setItems(itemPage.data); setForm((old) => ({ ...old, warehouseId: old.warehouseId || warehousePage.data[0]?.id || "", supplierId: old.supplierId || supplierPage.data[0]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
  useEffect(() => void load(), []);
  const warehouse = warehouses.find((row) => row.id === form.warehouseId);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/inventory/entries", { method: "POST", body: JSON.stringify({ companyId: warehouse?.companyId, warehouseId: form.warehouseId, supplierId: form.type === "PURCHASE_INVOICE" ? form.supplierId : undefined, type: form.type, documentNumber: form.documentNumber, documentDate: form.documentDate, reason: form.reason, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, quantity: form.quantity, unitCost: form.unitCost }] }) }); await load(); };
  return <><PageHeader title="Ingresos de inventario" /><div className="card"><form className="form" onSubmit={submit}><div className="form-grid"><LookupSelect label="Bodega" value={form.warehouseId} rows={warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /><Field label="Tipo"><select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="PURCHASE_INVOICE">Factura compra</option><option value="MANUAL">Manual</option><option value="OPENING_BALANCE">Saldo inicial</option></select></Field><LookupSelect label="Proveedor" value={form.supplierId} rows={suppliers} onChange={(value) => setForm({ ...form, supplierId: value })} /><Field label="Documento"><input className="input" value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} /></Field><Field label="Fecha"><input className="input" type="date" value={form.documentDate} onChange={(e) => setForm({ ...form, documentDate: e.target.value })} /></Field><Field label="Referencia"><input className="input" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field><Field label="Motivo"><input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field><LookupSelect label="Producto" value={form.catalogItemId} rows={items} onChange={(value) => setForm({ ...form, catalogItemId: value })} /><Field label="Cantidad"><input className="input" value={form.quantity} required onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field><Field label="Costo unitario"><input className="input" value={form.unitCost} required onChange={(e) => setForm({ ...form, unitCost: e.target.value })} /></Field></div><button className="btn btn--primary"><Truck size={18} /> Crear ingreso</button></form></div><div className="table-wrap"><table className="table"><thead><tr><th>Tipo</th><th>Bodega</th><th>Documento</th><th>Estado</th><th></th></tr></thead><tbody>{entries.map((entry) => <tr key={entry.id}><td>{entry.type}</td><td>{entry.warehouse?.name}</td><td>{entry.documentNumber ?? entry.reference ?? entry.reason}</td><td>{entry.status}</td><td className="row-actions">{entry.status === "DRAFT" ? <button className="btn btn--primary" onClick={() => api(`/inventory/entries/${entry.id}/confirm`, { method: "PATCH" }).then(load)}>Confirmar</button> : null}</td></tr>)}</tbody></table></div></>;
}

function KardexPage() {
  const [rows, setRows] = useState<InventoryMovement[]>([]);
  const load = () => api<Page<InventoryMovement>>("/inventory/kardex").then((page) => setRows(page.data));
  useEffect(() => void load(), []);
  return <><PageHeader title="Kardex" /><div className="table-wrap"><table className="table"><thead><tr><th>Fecha</th><th>Producto</th><th>Bodega</th><th>Tipo</th><th>Entrada</th><th>Salida</th><th>Saldo</th><th>Costo</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{new Date(row.createdAt).toLocaleDateString()}</td><td>{row.catalogItem.name}</td><td>{row.warehouse.name}</td><td>{row.type}</td><td>{row.quantityIn}</td><td>{row.quantityOut}</td><td>{row.previousOnHand} a {row.nextOnHand}</td><td>{row.unitCost}</td></tr>)}</tbody></table></div></>;
}

function TransfersPage() {
  const [rows, setRows] = useState<StockTransfer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [form, setForm] = useState({ sourceWarehouseId: "", destinationWarehouseId: "", catalogItemId: "", quantity: "1", reason: "", reference: "" });
  const load = () => Promise.all([api<Page<StockTransfer>>("/inventory/transfers"), api<Page<Warehouse>>("/warehouses"), api<Page<CatalogItem>>("/catalog/items?type=PRODUCT")]).then(([transferPage, warehousePage, itemPage]) => { setRows(transferPage.data); setWarehouses(warehousePage.data); setItems(itemPage.data); setForm((old) => ({ ...old, sourceWarehouseId: old.sourceWarehouseId || warehousePage.data[0]?.id || "", destinationWarehouseId: old.destinationWarehouseId || warehousePage.data[1]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
  useEffect(() => void load(), []);
  const source = warehouses.find((row) => row.id === form.sourceWarehouseId);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/inventory/transfers", { method: "POST", body: JSON.stringify({ companyId: source?.companyId, sourceWarehouseId: form.sourceWarehouseId, destinationWarehouseId: form.destinationWarehouseId, reason: form.reason, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, quantity: form.quantity }] }) }); await load(); };
  const transition = (id: string, action: string) => api(`/inventory/transfers/${id}/${action}`, { method: "PATCH" }).then(load);
  return <><PageHeader title="Transferencias" /><div className="card"><form className="form-grid" onSubmit={submit}><LookupSelect label="Origen" value={form.sourceWarehouseId} rows={warehouses} onChange={(value) => setForm({ ...form, sourceWarehouseId: value })} /><LookupSelect label="Destino" value={form.destinationWarehouseId} rows={warehouses} onChange={(value) => setForm({ ...form, destinationWarehouseId: value })} /><LookupSelect label="Producto" value={form.catalogItemId} rows={items} onChange={(value) => setForm({ ...form, catalogItemId: value })} /><Field label="Cantidad"><input className="input" value={form.quantity} required onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field><Field label="Referencia"><input className="input" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field><button className="btn btn--primary"><ArrowRightLeft size={18} /> Crear transferencia</button></form></div><div className="table-wrap"><table className="table"><thead><tr><th>Origen</th><th>Destino</th><th>Estado</th><th>Lineas</th><th></th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.sourceWarehouse.name}</td><td>{row.destinationWarehouse.name}</td><td>{row.status}</td><td>{row.lines.length}</td><td className="row-actions">{row.status === "DRAFT" ? <button className="btn btn--secondary" onClick={() => transition(row.id, "request")}>Solicitar</button> : null}{row.status === "REQUESTED" ? <button className="btn btn--secondary" onClick={() => transition(row.id, "approve")}>Aprobar</button> : null}{row.status === "APPROVED" ? <button className="btn btn--secondary" onClick={() => transition(row.id, "dispatch")}>Despachar</button> : null}{row.status === "DISPATCHED" ? <button className="btn btn--primary" onClick={() => transition(row.id, "receive")}>Recibir</button> : null}</td></tr>)}</tbody></table></div></>;
}

function AdjustmentsPage() {
  const [rows, setRows] = useState<StockAdjustment[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [form, setForm] = useState({ warehouseId: "", catalogItemId: "", difference: "1", unitCost: "0.00", reason: "", reference: "" });
  const load = () => Promise.all([api<Page<StockAdjustment>>("/inventory/adjustments"), api<Page<Warehouse>>("/warehouses"), api<Page<CatalogItem>>("/catalog/items?type=PRODUCT")]).then(([adjustmentPage, warehousePage, itemPage]) => { setRows(adjustmentPage.data); setWarehouses(warehousePage.data); setItems(itemPage.data); setForm((old) => ({ ...old, warehouseId: old.warehouseId || warehousePage.data[0]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
  useEffect(() => void load(), []);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/inventory/adjustments", { method: "POST", body: JSON.stringify({ warehouseId: form.warehouseId, reason: form.reason, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, difference: form.difference, unitCost: form.unitCost }] }) }); await load(); };
  return <><PageHeader title="Ajustes" /><div className="card"><form className="form-grid" onSubmit={submit}><LookupSelect label="Bodega" value={form.warehouseId} rows={warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /><LookupSelect label="Producto" value={form.catalogItemId} rows={items} onChange={(value) => setForm({ ...form, catalogItemId: value })} /><Field label="Diferencia"><input className="input" value={form.difference} required onChange={(e) => setForm({ ...form, difference: e.target.value })} /></Field><Field label="Costo"><input className="input" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} /></Field><Field label="Motivo"><input className="input" value={form.reason} required onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field><Field label="Referencia"><input className="input" value={form.reference} required onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field><button className="btn btn--primary"><Scale size={18} /> Crear ajuste</button></form></div><div className="table-wrap"><table className="table"><thead><tr><th>Bodega</th><th>Motivo</th><th>Estado</th><th></th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.warehouse.name}</td><td>{row.reason}</td><td>{row.status}</td><td>{row.status === "DRAFT" ? <button className="btn btn--primary" onClick={() => api(`/inventory/adjustments/${row.id}/confirm`, { method: "PATCH" }).then(load)}>Confirmar</button> : null}</td></tr>)}</tbody></table></div></>;
}

function CountsPage() {
  const [rows, setRows] = useState<StockCount[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [form, setForm] = useState({ warehouseId: "", catalogItemId: "", physicalQty: "0", reference: "" });
  const load = () => Promise.all([api<Page<StockCount>>("/inventory/counts"), api<Page<Warehouse>>("/warehouses"), api<Page<CatalogItem>>("/catalog/items?type=PRODUCT")]).then(([countPage, warehousePage, itemPage]) => { setRows(countPage.data); setWarehouses(warehousePage.data); setItems(itemPage.data); setForm((old) => ({ ...old, warehouseId: old.warehouseId || warehousePage.data[0]?.id || "", catalogItemId: old.catalogItemId || itemPage.data[0]?.id || "" })); });
  useEffect(() => void load(), []);
  const submit = async (event: FormEvent) => { event.preventDefault(); await api("/inventory/counts", { method: "POST", body: JSON.stringify({ warehouseId: form.warehouseId, reference: form.reference, lines: [{ catalogItemId: form.catalogItemId, physicalQty: form.physicalQty }] }) }); await load(); };
  return <><PageHeader title="Conteos fisicos" /><div className="card"><form className="form-grid" onSubmit={submit}><LookupSelect label="Bodega" value={form.warehouseId} rows={warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /><LookupSelect label="Producto" value={form.catalogItemId} rows={items} onChange={(value) => setForm({ ...form, catalogItemId: value })} /><Field label="Cantidad fisica"><input className="input" value={form.physicalQty} required onChange={(e) => setForm({ ...form, physicalQty: e.target.value })} /></Field><Field label="Referencia"><input className="input" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field><button className="btn btn--primary"><ClipboardCheck size={18} /> Crear conteo</button></form></div><div className="table-wrap"><table className="table"><thead><tr><th>Bodega</th><th>Referencia</th><th>Estado</th><th>Ajuste</th><th></th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.warehouse.name}</td><td>{row.reference}</td><td>{row.status}</td><td>{row.adjustmentId ?? ""}</td><td>{row.status !== "APPROVED" ? <button className="btn btn--primary" onClick={() => api(`/inventory/counts/${row.id}/approve`, { method: "PATCH" }).then(load)}>Aprobar</button> : null}</td></tr>)}</tbody></table></div></>;
}

function LookupSelect<T extends { id: string; name?: string; legalName?: string; code?: string; internalCode?: string }>({ label, value, rows, onChange }: { label: string; value: string; rows: T[]; onChange: (value: string) => void }) {
  return <Field label={label}><select className="select" value={value} required onChange={(event) => onChange(event.target.value)}>{rows.map((row) => <option key={row.id} value={row.id}>{row.code || row.internalCode ? `${row.code ?? row.internalCode} - ` : ""}{row.name ?? row.legalName}</option>)}</select></Field>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactElement; onClose: () => void }) {
  return <div className="modal-backdrop"><div className="modal"><div className="modal__header"><strong>{title}</strong><button className="btn btn--ghost" onClick={onClose}>Cerrar</button></div><div className="modal__body">{children}</div></div></div>;
}

function ModalActions({ onClose }: { onClose: () => void }) {
  return <div className="modal__footer"><button className="btn btn--secondary" type="button" onClick={onClose}>Cancelar</button><button className="btn btn--primary" type="submit">Guardar</button></div>;
}

function personCategoryLabel(category: PersonCategory): string {
  return ({ CLIENT: "Cliente", SUPPLIER: "Proveedor", EMPLOYEE: "Empleado" } as Record<PersonCategory, string>)[category];
}

function personIdentificationLabel(type: PersonIdentificationType): string {
  return ({ CEDULA: "Cedula", RUC: "RUC", PASSPORT: "Pasaporte", OTHER: "Otro" } as Record<PersonIdentificationType, string>)[type];
}

function customerTypeLabel(type: CustomerType): string {
  return ({ WHOLESALE: "Mayorista", RETAIL: "Minorista", FINAL_CONSUMER: "Consumidor final" } as Record<CustomerType, string>)[type];
}

function customerDiscountRate(type: CustomerType): number {
  return ({ WHOLESALE: 5, RETAIL: 3, FINAL_CONSUMER: 0 } as Record<CustomerType, number>)[type];
}

function clampQuantity(value: string, maxValue?: string): string {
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

function normalizeMoneyInput(value: string): string {
  if (value === "") {
    return "";
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? String(Math.max(0, parsed)) : "0";
}

function formatMoney(value: number): string {
  return value.toLocaleString("es-EC", { style: "currency", currency: "USD" });
}

function labelFor(key: string): string {
  return (
    {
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
    } as Record<string, string>
  )[key] ?? key;
}
