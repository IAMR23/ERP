import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactElement, type RefObject } from "react";
import { Plus, ReceiptText, Search, Trash2 } from "lucide-react";
import { api, toQuery, type CustomerType, type Page, type PaymentMethod, type Person, type PersonIdentificationType, type Sale, type SaleDocumentType, type Session, type StockBalance, type TaxRate, type Warehouse } from "../api";

type SaleLineForm = {
  rowId: string;
  catalogItemId: string;
  productText: string;
  stockAvailable: string;
  quantity: string;
  unitPrice: string;
  taxRateId: string;
};

type SaleForm = {
  issueDate: string;
  documentType: SaleDocumentType;
  warehouseId: string;
  customerId: string;
  customerText: string;
  customerType: CustomerType;
  paymentMethodId: string;
  reference: string;
  purchaseOrder: string;
  description: string;
  dueDays: string;
  delivered: boolean;
};

const customerOptions: Array<{ value: CustomerType; label: string }> = [
  { value: "WHOLESALE", label: "Mayorista" },
  { value: "RETAIL", label: "Minorista" },
  { value: "FINAL_CONSUMER", label: "Consumidor final" }
];

const documentTypes: Array<{ value: SaleDocumentType; label: string }> = [
  { value: "INVOICE", label: "Factura" },
  { value: "SALES_NOTE", label: "Nota de venta" }
];

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function emptyLine(): SaleLineForm {
  return { rowId: crypto.randomUUID(), catalogItemId: "", productText: "", stockAvailable: "", quantity: "1", unitPrice: "", taxRateId: "" };
}

function customerDiscountRate(type: CustomerType): number {
  return ({ WHOLESALE: 15, RETAIL: 10, FINAL_CONSUMER: 0 } as Record<CustomerType, number>)[type];
}

function customerTypeLabel(type: CustomerType): string {
  return ({ WHOLESALE: "Mayorista", RETAIL: "Minorista", FINAL_CONSUMER: "Consumidor final" } as Record<CustomerType, string>)[type];
}

function documentTypeLabel(type: SaleDocumentType): string {
  return ({ INVOICE: "Factura", SALES_NOTE: "Nota de venta" } as Record<SaleDocumentType, string>)[type];
}

function formatMoney(value: number): string {
  return value.toLocaleString("es-EC", { style: "currency", currency: "USD" });
}

function formatDate(value?: string): string {
  return value ? new Date(value).toLocaleDateString("es-EC") : "";
}

function validMoney(value: string): boolean {
  return /^\d+(\.\d{1,3})?$/.test(value) && Number(value) > 0;
}

function totalsFor(lines: SaleLineForm[], taxRates: TaxRate[], customerType: CustomerType) {
  const discountRate = customerDiscountRate(customerType);
  const byTax = new Map<string, { label: string; base: number; tax: number }>();
  const totals = lines.reduce(
    (acc, line) => {
      const quantity = Number(line.quantity);
      const unitPrice = validMoney(line.unitPrice) ? Number(line.unitPrice) : 0;
      if (!line.catalogItemId || !Number.isFinite(quantity) || quantity <= 0 || unitPrice <= 0) return acc;
      const subtotal = quantity * unitPrice;
      const discount = subtotal * discountRate / 100;
      const net = subtotal - discount;
      const taxRate = taxRates.find((rate) => rate.id === line.taxRateId);
      const taxPercent = Number(taxRate?.ratePercent ?? 0);
      const tax = net * taxPercent / 100;
      const key = taxRate?.id ?? "none";
      const current = byTax.get(key) ?? { label: taxRate?.name ?? "Sin IVA", base: 0, tax: 0 };
      byTax.set(key, { ...current, base: current.base + net, tax: current.tax + tax });
      return { subtotal: acc.subtotal + subtotal, discount: acc.discount + discount, tax: acc.tax + tax, total: acc.total + net + tax };
    },
    { subtotal: 0, discount: 0, tax: 0, total: 0 }
  );
  return { ...totals, byTax: Array.from(byTax.values()) };
}

function Field({ label, children }: { label: string; children: ReactElement }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function PageHeader({ title }: { title: string }) {
  return <header className="page-header"><div><div className="breadcrumbs">Inicio / {title}</div><h1>{title}</h1></div></header>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactElement; onClose: () => void }) {
  return <div className="modal-backdrop"><div className="modal"><div className="modal__header"><strong>{title}</strong><button className="btn btn--ghost" type="button" onClick={onClose}>Cerrar</button></div><div className="modal__body">{children}</div></div></div>;
}

export function SalesPage({ session }: { session: Session }) {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [form, setForm] = useState<SaleForm>({ issueDate: today(), documentType: "INVOICE", warehouseId: "", customerId: "", customerText: "", customerType: "FINAL_CONSUMER", paymentMethodId: "", reference: "", purchaseOrder: "", description: "", dueDays: "0", delivered: true });
  const [lines, setLines] = useState<SaleLineForm[]>([]);
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const [warehousePage, taxRows, paymentRows, salePage] = await Promise.all([api<Page<Warehouse>>("/warehouses"), api<TaxRate[]>("/catalog/tax-rates"), api<PaymentMethod[]>("/payment-methods"), api<Page<Sale>>("/sales")]);
    setWarehouses(warehousePage.data);
    setTaxRates(taxRows);
    setPaymentMethods(paymentRows);
    setSales(salePage.data);
    setForm((current) => ({ ...current, warehouseId: current.warehouseId || warehousePage.data.find((warehouse) => warehouse.isMain)?.id || warehousePage.data[0]?.id || "", paymentMethodId: current.paymentMethodId || paymentRows.find((method) => method.code === "CASH")?.id || paymentRows[0]?.id || "" }));
  };

  useEffect(() => {
    const handle = window.setTimeout(() => {
      load().catch((err) => setError(err instanceof Error ? err.message : String(err))).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(handle);
  }, []);

  const selectedWarehouse = warehouses.find((warehouse) => warehouse.id === form.warehouseId);
  const discountRate = customerDiscountRate(form.customerType);
  const totals = useMemo(() => totalsFor(lines, taxRates, form.customerType), [lines, taxRates, form.customerType]);
  const updateForm = (patch: Partial<SaleForm>) => setForm((current) => ({ ...current, ...patch }));
  const updateLine = (rowId: string, patch: Partial<SaleLineForm>) => setLines((current) => current.map((line) => line.rowId === rowId ? { ...line, ...patch } : line));
  const changeWarehouse = (warehouseId: string) => {
    if (lines.some((line) => line.catalogItemId) && !window.confirm("Cambiar la bodega elimina los productos agregados. Deseas continuar?")) return;
    updateForm({ warehouseId, customerId: "", customerText: "", customerType: "FINAL_CONSUMER" });
    setLines([]);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!form.warehouseId || !form.paymentMethodId || lines.length === 0) {
      setError("Debes seleccionar bodega, forma de pago y al menos un producto.");
      return;
    }
    const invalidLine = lines.find((line) => {
      const quantity = Number(line.quantity);
      const available = Number(line.stockAvailable);
      return !line.catalogItemId || !Number.isFinite(quantity) || quantity <= 0 || quantity > available || !validMoney(line.unitPrice) || !line.taxRateId;
    });
    if (invalidLine) {
      setError("Revisa productos, cantidad disponible, precio con punto decimal e IVA antes de guardar.");
      return;
    }
    try {
      setSaving(true);
      await api<Sale>("/sales", {
        method: "POST",
        body: JSON.stringify({
          warehouseId: form.warehouseId,
          issueDate: form.issueDate,
          documentType: form.documentType,
          customerId: form.customerId || undefined,
          customerType: form.customerType,
          paymentMethodId: form.paymentMethodId,
          reference: form.reference || undefined,
          purchaseOrder: form.purchaseOrder || undefined,
          description: form.description || undefined,
          dueDays: Number(form.dueDays || 0),
          delivered: form.delivered,
          lines: lines.map((line) => ({ catalogItemId: line.catalogItemId, quantity: line.quantity, unitPrice: line.unitPrice, taxRateId: line.taxRateId }))
        })
      });
      setLines([]);
      updateForm({ issueDate: today(), customerId: "", customerText: "", customerType: "FINAL_CONSUMER", reference: "", purchaseOrder: "", description: "", dueDays: "0", delivered: true });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Ventas" />
      {error ? <div className="alert alert--error">{error}</div> : null}
      {loading ? <div className="card">Cargando ventas...</div> : null}
      <form className="sales-workspace" onSubmit={submit}>
        <SaleDocumentForm form={form} warehouses={warehouses} paymentMethods={paymentMethods} selectedWarehouse={selectedWarehouse} sellerName={session.user.name} discountRate={discountRate} onChange={updateForm} onWarehouseChange={changeWarehouse} onCreatePerson={() => setPersonModalOpen(true)} />
        <section className="card sales-products">
          <div className="section-heading">
            <div><h2>Productos</h2><p className="muted">Detalle inventariable de la venta</p></div>
            <button className="btn btn--secondary" type="button" onClick={() => setLines((current) => [...current, emptyLine()])}><Plus size={18} /> Agregar detalle</button>
          </div>
          <SaleLinesTable lines={lines} warehouseId={form.warehouseId} taxRates={taxRates} discountRate={discountRate} onUpdateLine={updateLine} onRemoveLine={(rowId) => setLines((current) => current.filter((line) => line.rowId !== rowId))} />
          <SaleTotals totals={totals} />
          <div className="sales-actions"><button className="btn btn--primary" disabled={saving || !form.warehouseId || !form.paymentMethodId || lines.length === 0} type="submit"><ReceiptText size={18} /> {saving ? "Guardando..." : "Guardar venta"}</button></div>
        </section>
      </form>
      <SalesList sales={sales} onReload={() => void load()} />
      {personModalOpen && selectedWarehouse ? <PersonModal companyId={selectedWarehouse.companyId} onClose={() => setPersonModalOpen(false)} onSaved={(person) => { updateForm({ customerId: person.id, customerText: `${person.identificationNumber} - ${person.name}`, customerType: person.customerType ?? "FINAL_CONSUMER" }); setPersonModalOpen(false); }} /> : null}
    </>
  );
}

function SaleDocumentForm({ form, warehouses, paymentMethods, selectedWarehouse, sellerName, discountRate, onChange, onWarehouseChange, onCreatePerson }: { form: SaleForm; warehouses: Warehouse[]; paymentMethods: PaymentMethod[]; selectedWarehouse?: Warehouse; sellerName: string; discountRate: number; onChange: (patch: Partial<SaleForm>) => void; onWarehouseChange: (warehouseId: string) => void; onCreatePerson: () => void }) {
  return (
    <section className="card sale-document">
      <div className="section-heading"><div><h2>Informacion de la venta</h2><p className="muted">Documento, cliente, pago y entrega</p></div></div>
      <div className="sale-document__grid">
        <Field label="Fecha de emision"><input className="input" type="date" value={form.issueDate} required onChange={(event) => onChange({ issueDate: event.target.value })} /></Field>
        <Field label="Tipo de relacion"><input className="input" value="Cliente" readOnly /></Field>
        <Field label="Tipo de comprobante"><select className="select" value={form.documentType} onChange={(event) => onChange({ documentType: event.target.value as SaleDocumentType })}>{documentTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></Field>
        <Field label="Bodega"><select className="select" value={form.warehouseId} required onChange={(event) => onWarehouseChange(event.target.value)}><option value="">Seleccionar</option>{warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.code} - {warehouse.name}</option>)}</select></Field>
        <Field label="Establecimiento"><input className="input" value={selectedWarehouse?.branch?.sriEstablishmentCode ?? "001"} readOnly /></Field>
        <Field label="Punto de emision"><input className="input" value="001" readOnly /></Field>
        <Field label="Numero de documento"><input className="input" value="Se generara al guardar" readOnly /></Field>
        <div className="field"><span>Persona</span><div className="inline-control"><PersonAutocomplete companyId={selectedWarehouse?.companyId ?? ""} value={form.customerText} onChange={(text) => onChange({ customerText: text, customerId: "", customerType: "FINAL_CONSUMER" })} onSelect={(person) => onChange({ customerId: person.id, customerText: `${person.identificationNumber} - ${person.name}`, customerType: person.customerType ?? "FINAL_CONSUMER" })} onClear={() => onChange({ customerId: "", customerText: "", customerType: "FINAL_CONSUMER" })} /><button className="btn btn--secondary icon-button" type="button" onClick={onCreatePerson} title="Crear cliente"><Plus size={18} /></button></div></div>
        <Field label="Tipo de cliente"><select className="select" value={form.customerType} onChange={(event) => onChange({ customerType: event.target.value as CustomerType })}>{customerOptions.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></Field>
        <Field label="Descuento"><input className="input" value={`${discountRate}%`} readOnly /></Field>
        <Field label="Forma de pago"><select className="select" value={form.paymentMethodId} required onChange={(event) => onChange({ paymentMethodId: event.target.value })}><option value="">Seleccionar</option>{paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}</select></Field>
        <Field label="Referencia"><input className="input" value={form.reference} onChange={(event) => onChange({ reference: event.target.value })} /></Field>
        <Field label="Vendedor"><input className="input" value={sellerName} readOnly /></Field>
        <Field label="Vencimiento"><input className="input" type="number" min="0" step="1" value={form.dueDays} onChange={(event) => onChange({ dueDays: event.target.value })} /></Field>
        <label className="field checkbox-field"><span>Entregado</span><input type="checkbox" checked={form.delivered} onChange={(event) => onChange({ delivered: event.target.checked })} /></label>
        <Field label="Orden de compra/venta"><input className="input" value={form.purchaseOrder} onChange={(event) => onChange({ purchaseOrder: event.target.value })} /></Field>
        <Field label="Descripcion"><textarea className="input" rows={3} value={form.description} onChange={(event) => onChange({ description: event.target.value })} /></Field>
      </div>
    </section>
  );
}

function PersonAutocomplete({ companyId, value, onChange, onSelect, onClear }: { companyId: string; value: string; onChange: (value: string) => void; onSelect: (person: Person) => void; onClear: () => void }) {
  const [focused, setFocused] = useState(false);
  const [rows, setRows] = useState<Person[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const search = value.trim();
  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (!focused || !companyId || search.length < 2) {
        setRows([]);
        return;
      }
      api<Page<Person>>(`/people${toQuery({ companyId, category: "CLIENT", status: "ACTIVE", search, pageSize: 8 })}`).then((page) => setRows(page.data)).catch(() => setRows([]));
    }, focused && companyId && search.length >= 2 ? 250 : 0);
    return () => window.clearTimeout(handle);
  }, [companyId, focused, search]);
  useOutsideClick(boxRef, () => setFocused(false));
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") setFocused(false);
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, rows.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((index) => Math.max(index - 1, 0)); }
    if (event.key === "Enter" && focused && rows[activeIndex]) { event.preventDefault(); onSelect(rows[activeIndex]); setFocused(false); }
  };
  return <div className="autocomplete" ref={boxRef}><Search className="autocomplete__icon" size={16} /><input className="input autocomplete__input" placeholder="Cedula/RUC o nombre" value={value} onFocus={() => setFocused(true)} onKeyDown={keyDown} onChange={(event) => { onChange(event.target.value); if (!event.target.value) onClear(); }} />{focused && rows.length > 0 ? <div className="autocomplete__menu">{rows.map((person, index) => <button className={`autocomplete__option${index === activeIndex ? " is-active" : ""}`} key={person.id} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { onSelect(person); setFocused(false); }}>{person.identificationNumber} - {person.name}</button>)}</div> : null}</div>;
}

function PersonModal({ companyId, onClose, onSaved }: { companyId: string; onClose: () => void; onSaved: (person: Person) => void }) {
  const [form, setForm] = useState({ identificationType: "CEDULA" as PersonIdentificationType, identificationNumber: "", name: "", customerType: "FINAL_CONSUMER" as CustomerType, email: "", phone: "" });
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const person = await api<Person>("/people", { method: "POST", body: JSON.stringify({ ...form, companyId, category: "CLIENT" }) });
      onSaved(person);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  return <Modal title="Crear cliente" onClose={onClose}><form className="form" onSubmit={submit}>{error ? <div className="alert alert--error">{error}</div> : null}<div className="form-grid"><Field label="Empresa"><input className="input" value={companyId} readOnly /></Field><Field label="Categoria"><input className="input" value="Cliente" readOnly /></Field><Field label="Tipo de identificacion"><select className="select" value={form.identificationType} onChange={(event) => setForm({ ...form, identificationType: event.target.value as PersonIdentificationType })}><option value="CEDULA">Cedula</option><option value="RUC">RUC</option><option value="PASSPORT">Pasaporte</option><option value="OTHER">Otro</option></select></Field><Field label="Cedula/RUC/pasaporte"><input className="input" value={form.identificationNumber} required onChange={(event) => setForm({ ...form, identificationNumber: event.target.value })} /></Field><Field label="Nombre"><input className="input" value={form.name} required onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="Tipo de cliente"><select className="select" value={form.customerType} onChange={(event) => setForm({ ...form, customerType: event.target.value as CustomerType })}>{customerOptions.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></Field><Field label="Correo"><input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field><Field label="Telefono"><input className="input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field></div><div className="modal__footer"><button className="btn btn--secondary" type="button" onClick={onClose}>Cancelar</button><button className="btn btn--primary" type="submit">Guardar</button></div></form></Modal>;
}

function ProductAutocomplete({ warehouseId, value, onChange, onSelect }: { warehouseId: string; value: string; onChange: (value: string) => void; onSelect: (balance: StockBalance) => void }) {
  const [focused, setFocused] = useState(false);
  const [rows, setRows] = useState<StockBalance[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const search = value.trim();
  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (!focused || !warehouseId || search.length < 1) {
        setRows([]);
        return;
      }
      api<Page<StockBalance>>(`/inventory/sale-products${toQuery({ warehouseId, search, pageSize: 10 })}`).then((page) => setRows(page.data)).catch(() => setRows([]));
    }, focused && warehouseId && search.length >= 1 ? 250 : 0);
    return () => window.clearTimeout(handle);
  }, [focused, warehouseId, search]);
  useOutsideClick(boxRef, () => setFocused(false));
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") setFocused(false);
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, rows.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((index) => Math.max(index - 1, 0)); }
    if (event.key === "Enter" && focused && rows[activeIndex]) { event.preventDefault(); onSelect(rows[activeIndex]); setFocused(false); }
  };
  return <div className="autocomplete" ref={boxRef}><Search className="autocomplete__icon" size={16} /><input className="input autocomplete__input" placeholder="Nombre, codigo o barras" value={value} onFocus={() => setFocused(true)} onKeyDown={keyDown} onChange={(event) => onChange(event.target.value)} />{focused && rows.length > 0 ? <div className="autocomplete__menu">{rows.map((row, index) => <button className={`autocomplete__option${index === activeIndex ? " is-active" : ""}`} key={row.id} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { onSelect(row); setFocused(false); }}>{row.catalogItem.internalCode} - {row.catalogItem.name} - stock {row.available} - {formatMoney(Number(row.catalogItem.finalPrice))}</button>)}</div> : null}</div>;
}

function SaleLinesTable({ lines, warehouseId, taxRates, discountRate, onUpdateLine, onRemoveLine }: { lines: SaleLineForm[]; warehouseId: string; taxRates: TaxRate[]; discountRate: number; onUpdateLine: (rowId: string, patch: Partial<SaleLineForm>) => void; onRemoveLine: (rowId: string) => void }) {
  if (lines.length === 0) return <div className="empty-state">Sin productos agregados.</div>;
  return (
    <div className="table-wrap sales-lines">
      <table className="table">
        <thead><tr><th>Cantidad</th><th>Producto</th><th>Stock disponible</th><th>Valor unitario</th><th>IVA</th><th>Descuento</th><th>Total linea</th><th></th></tr></thead>
        <tbody>
          {lines.map((line) => {
            const quantity = Number(line.quantity);
            const unitPrice = validMoney(line.unitPrice) ? Number(line.unitPrice) : 0;
            const subtotal = Number.isFinite(quantity) ? quantity * unitPrice : 0;
            const discount = subtotal * discountRate / 100;
            const taxRate = taxRates.find((rate) => rate.id === line.taxRateId);
            const tax = (subtotal - discount) * Number(taxRate?.ratePercent ?? 0) / 100;
            const quantityError = line.stockAvailable && quantity > Number(line.stockAvailable) ? "Supera stock" : "";
            const priceError = line.unitPrice && !validMoney(line.unitPrice) ? "Usa punto y maximo 3 decimales" : "";
            return <tr key={line.rowId}><td><input className="input sales-lines__qty" type="number" min="0.001" step="0.001" value={line.quantity} onChange={(event) => onUpdateLine(line.rowId, { quantity: event.target.value })} />{quantityError ? <div className="field-error">{quantityError}</div> : null}</td><td><ProductAutocomplete warehouseId={warehouseId} value={line.productText} onChange={(text) => onUpdateLine(line.rowId, { productText: text, catalogItemId: "", stockAvailable: "" })} onSelect={(balance) => onUpdateLine(line.rowId, { catalogItemId: balance.catalogItemId, productText: `${balance.catalogItem.internalCode} - ${balance.catalogItem.name}`, stockAvailable: balance.available, unitPrice: balance.catalogItem.finalPrice, taxRateId: balance.catalogItem.taxRateId ?? taxRates.find((rate) => Number(rate.ratePercent) === 0)?.id ?? "" })} /></td><td>{line.stockAvailable || "0"}</td><td><input className="input sales-lines__price" inputMode="decimal" value={line.unitPrice} onChange={(event) => onUpdateLine(line.rowId, { unitPrice: event.target.value })} />{priceError ? <div className="field-error">{priceError}</div> : null}</td><td><select className="select sales-lines__tax" value={line.taxRateId} onChange={(event) => onUpdateLine(line.rowId, { taxRateId: event.target.value })}><option value="">IVA</option>{taxRates.map((rate) => <option key={rate.id} value={rate.id}>{rate.name}</option>)}</select></td><td>{discountRate}%</td><td>{formatMoney(subtotal - discount + tax)}</td><td><button className="btn btn--danger icon-button" type="button" onClick={() => onRemoveLine(line.rowId)} title="Eliminar linea"><Trash2 size={16} /></button></td></tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}

function SaleTotals({ totals }: { totals: ReturnType<typeof totalsFor> }) {
  return <aside className="sale-totals"><dl><div><dt>Subtotal bruto</dt><dd>{formatMoney(totals.subtotal)}</dd></div><div><dt>Descuento</dt><dd>{formatMoney(totals.discount)}</dd></div>{totals.byTax.map((row) => <div key={row.label}><dt>Base {row.label}</dt><dd>{formatMoney(row.base)}</dd></div>)}{totals.byTax.map((row) => <div key={`${row.label}-tax`}><dt>IVA {row.label}</dt><dd>{formatMoney(row.tax)}</dd></div>)}<div className="sale-totals__total"><dt>Total</dt><dd>{formatMoney(totals.total)}</dd></div></dl></aside>;
}

function SalesList({ sales, onReload }: { sales: Sale[]; onReload: () => void }) {
  return <div className="table-wrap"><table className="table"><thead><tr><th>Fecha</th><th>Documento</th><th>Cliente</th><th>Tipo</th><th>Bodega</th><th>Pago</th><th>Total</th><th>Estado</th><th></th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id}><td>{formatDate(sale.issueDate)}</td><td>{sale.documentNumber}<div className="muted">{documentTypeLabel(sale.documentType)}</div></td><td>{sale.customer?.name ?? "Consumidor final"}</td><td>{customerTypeLabel(sale.customerType)}</td><td>{sale.warehouse?.name}</td><td>{sale.payments?.[0]?.paymentMethod?.name ?? ""}</td><td>{formatMoney(Number(sale.total))}</td><td>{sale.status}</td><td className="row-actions">{sale.status === "PENDING_DELIVERY" ? <button className="btn btn--secondary" type="button" onClick={() => api(`/sales/${sale.id}/confirm-delivery`, { method: "PATCH" }).then(onReload)}>Entregar</button> : null}</td></tr>)}</tbody></table></div>;
}

function useOutsideClick(ref: RefObject<HTMLElement | null>, onOutside: () => void) {
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onOutside, ref]);
}
