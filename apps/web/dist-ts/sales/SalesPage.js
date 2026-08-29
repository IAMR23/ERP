import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, ReceiptText, Search, Trash2 } from "lucide-react";
import { api, toQuery } from "../api";
const customerOptions = [
    { value: "WHOLESALE", label: "Mayorista" },
    { value: "RETAIL", label: "Minorista" },
    { value: "FINAL_CONSUMER", label: "Consumidor final" }
];
const documentTypes = [
    { value: "INVOICE", label: "Factura" },
    { value: "SALES_NOTE", label: "Nota de venta" }
];
function today() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function emptyLine() {
    return { rowId: crypto.randomUUID(), catalogItemId: "", productText: "", stockAvailable: "", quantity: "1", unitPrice: "", taxRateId: "" };
}
function customerDiscountRate(type) {
    return { WHOLESALE: 15, RETAIL: 10, FINAL_CONSUMER: 0 }[type];
}
function customerTypeLabel(type) {
    return { WHOLESALE: "Mayorista", RETAIL: "Minorista", FINAL_CONSUMER: "Consumidor final" }[type];
}
function documentTypeLabel(type) {
    return { INVOICE: "Factura", SALES_NOTE: "Nota de venta" }[type];
}
function formatMoney(value) {
    return value.toLocaleString("es-EC", { style: "currency", currency: "USD" });
}
function formatDate(value) {
    return value ? new Date(value).toLocaleDateString("es-EC") : "";
}
function validMoney(value) {
    return /^\d+(\.\d{1,3})?$/.test(value) && Number(value) > 0;
}
function totalsFor(lines, taxRates, customerType) {
    const discountRate = customerDiscountRate(customerType);
    const byTax = new Map();
    const totals = lines.reduce((acc, line) => {
        const quantity = Number(line.quantity);
        const unitPrice = validMoney(line.unitPrice) ? Number(line.unitPrice) : 0;
        if (!line.catalogItemId || !Number.isFinite(quantity) || quantity <= 0 || unitPrice <= 0)
            return acc;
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
    }, { subtotal: 0, discount: 0, tax: 0, total: 0 });
    return { ...totals, byTax: Array.from(byTax.values()) };
}
function Field({ label, children }) {
    return _jsxs("label", { className: "field", children: [_jsx("span", { children: label }), children] });
}
function PageHeader({ title }) {
    return _jsx("header", { className: "page-header", children: _jsxs("div", { children: [_jsxs("div", { className: "breadcrumbs", children: ["Inicio / ", title] }), _jsx("h1", { children: title })] }) });
}
function Modal({ title, children, onClose }) {
    return _jsx("div", { className: "modal-backdrop", children: _jsxs("div", { className: "modal", children: [_jsxs("div", { className: "modal__header", children: [_jsx("strong", { children: title }), _jsx("button", { className: "btn btn--ghost", type: "button", onClick: onClose, children: "Cerrar" })] }), _jsx("div", { className: "modal__body", children: children })] }) });
}
export function SalesPage({ session }) {
    const [warehouses, setWarehouses] = useState([]);
    const [taxRates, setTaxRates] = useState([]);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [sales, setSales] = useState([]);
    const [form, setForm] = useState({ issueDate: today(), documentType: "INVOICE", warehouseId: "", customerId: "", customerText: "", customerType: "FINAL_CONSUMER", paymentMethodId: "", reference: "", purchaseOrder: "", description: "", dueDays: "0", delivered: true });
    const [lines, setLines] = useState([]);
    const [personModalOpen, setPersonModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const load = async () => {
        const [warehousePage, taxRows, paymentRows, salePage] = await Promise.all([api("/warehouses"), api("/catalog/tax-rates"), api("/payment-methods"), api("/sales")]);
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
    const updateForm = (patch) => setForm((current) => ({ ...current, ...patch }));
    const updateLine = (rowId, patch) => setLines((current) => current.map((line) => line.rowId === rowId ? { ...line, ...patch } : line));
    const changeWarehouse = (warehouseId) => {
        if (lines.some((line) => line.catalogItemId) && !window.confirm("Cambiar la bodega elimina los productos agregados. Deseas continuar?"))
            return;
        updateForm({ warehouseId, customerId: "", customerText: "", customerType: "FINAL_CONSUMER" });
        setLines([]);
    };
    const submit = async (event) => {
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
            await api("/sales", {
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
        }
        catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "Ventas" }), error ? _jsx("div", { className: "alert alert--error", children: error }) : null, loading ? _jsx("div", { className: "card", children: "Cargando ventas..." }) : null, _jsxs("form", { className: "sales-workspace", onSubmit: submit, children: [_jsx(SaleDocumentForm, { form: form, warehouses: warehouses, paymentMethods: paymentMethods, selectedWarehouse: selectedWarehouse, sellerName: session.user.name, discountRate: discountRate, onChange: updateForm, onWarehouseChange: changeWarehouse, onCreatePerson: () => setPersonModalOpen(true) }), _jsxs("section", { className: "card sales-products", children: [_jsxs("div", { className: "section-heading", children: [_jsxs("div", { children: [_jsx("h2", { children: "Productos" }), _jsx("p", { className: "muted", children: "Detalle inventariable de la venta" })] }), _jsxs("button", { className: "btn btn--secondary", type: "button", onClick: () => setLines((current) => [...current, emptyLine()]), children: [_jsx(Plus, { size: 18 }), " Agregar detalle"] })] }), _jsx(SaleLinesTable, { lines: lines, warehouseId: form.warehouseId, taxRates: taxRates, discountRate: discountRate, onUpdateLine: updateLine, onRemoveLine: (rowId) => setLines((current) => current.filter((line) => line.rowId !== rowId)) }), _jsx(SaleTotals, { totals: totals }), _jsx("div", { className: "sales-actions", children: _jsxs("button", { className: "btn btn--primary", disabled: saving || !form.warehouseId || !form.paymentMethodId || lines.length === 0, type: "submit", children: [_jsx(ReceiptText, { size: 18 }), " ", saving ? "Guardando..." : "Guardar venta"] }) })] })] }), _jsx(SalesList, { sales: sales, onReload: () => void load() }), personModalOpen && selectedWarehouse ? _jsx(PersonModal, { companyId: selectedWarehouse.companyId, onClose: () => setPersonModalOpen(false), onSaved: (person) => { updateForm({ customerId: person.id, customerText: `${person.identificationNumber} - ${person.name}`, customerType: person.customerType ?? "FINAL_CONSUMER" }); setPersonModalOpen(false); } }) : null] }));
}
function SaleDocumentForm({ form, warehouses, paymentMethods, selectedWarehouse, sellerName, discountRate, onChange, onWarehouseChange, onCreatePerson }) {
    return (_jsxs("section", { className: "card sale-document", children: [_jsx("div", { className: "section-heading", children: _jsxs("div", { children: [_jsx("h2", { children: "Informacion de la venta" }), _jsx("p", { className: "muted", children: "Documento, cliente, pago y entrega" })] }) }), _jsxs("div", { className: "sale-document__grid", children: [_jsx(Field, { label: "Fecha de emision", children: _jsx("input", { className: "input", type: "date", value: form.issueDate, required: true, onChange: (event) => onChange({ issueDate: event.target.value }) }) }), _jsx(Field, { label: "Tipo de relacion", children: _jsx("input", { className: "input", value: "Cliente", readOnly: true }) }), _jsx(Field, { label: "Tipo de comprobante", children: _jsx("select", { className: "select", value: form.documentType, onChange: (event) => onChange({ documentType: event.target.value }), children: documentTypes.map((type) => _jsx("option", { value: type.value, children: type.label }, type.value)) }) }), _jsx(Field, { label: "Bodega", children: _jsxs("select", { className: "select", value: form.warehouseId, required: true, onChange: (event) => onWarehouseChange(event.target.value), children: [_jsx("option", { value: "", children: "Seleccionar" }), warehouses.map((warehouse) => _jsxs("option", { value: warehouse.id, children: [warehouse.code, " - ", warehouse.name] }, warehouse.id))] }) }), _jsx(Field, { label: "Establecimiento", children: _jsx("input", { className: "input", value: selectedWarehouse?.branch?.sriEstablishmentCode ?? "001", readOnly: true }) }), _jsx(Field, { label: "Punto de emision", children: _jsx("input", { className: "input", value: "001", readOnly: true }) }), _jsx(Field, { label: "Numero de documento", children: _jsx("input", { className: "input", value: "Se generara al guardar", readOnly: true }) }), _jsxs("div", { className: "field", children: [_jsx("span", { children: "Persona" }), _jsxs("div", { className: "inline-control", children: [_jsx(PersonAutocomplete, { companyId: selectedWarehouse?.companyId ?? "", value: form.customerText, onChange: (text) => onChange({ customerText: text, customerId: "", customerType: "FINAL_CONSUMER" }), onSelect: (person) => onChange({ customerId: person.id, customerText: `${person.identificationNumber} - ${person.name}`, customerType: person.customerType ?? "FINAL_CONSUMER" }), onClear: () => onChange({ customerId: "", customerText: "", customerType: "FINAL_CONSUMER" }) }), _jsx("button", { className: "btn btn--secondary icon-button", type: "button", onClick: onCreatePerson, title: "Crear cliente", children: _jsx(Plus, { size: 18 }) })] })] }), _jsx(Field, { label: "Tipo de cliente", children: _jsx("select", { className: "select", value: form.customerType, onChange: (event) => onChange({ customerType: event.target.value }), children: customerOptions.map((type) => _jsx("option", { value: type.value, children: type.label }, type.value)) }) }), _jsx(Field, { label: "Descuento", children: _jsx("input", { className: "input", value: `${discountRate}%`, readOnly: true }) }), _jsx(Field, { label: "Forma de pago", children: _jsxs("select", { className: "select", value: form.paymentMethodId, required: true, onChange: (event) => onChange({ paymentMethodId: event.target.value }), children: [_jsx("option", { value: "", children: "Seleccionar" }), paymentMethods.map((method) => _jsx("option", { value: method.id, children: method.name }, method.id))] }) }), _jsx(Field, { label: "Referencia", children: _jsx("input", { className: "input", value: form.reference, onChange: (event) => onChange({ reference: event.target.value }) }) }), _jsx(Field, { label: "Vendedor", children: _jsx("input", { className: "input", value: sellerName, readOnly: true }) }), _jsx(Field, { label: "Vencimiento", children: _jsx("input", { className: "input", type: "number", min: "0", step: "1", value: form.dueDays, onChange: (event) => onChange({ dueDays: event.target.value }) }) }), _jsxs("label", { className: "field checkbox-field", children: [_jsx("span", { children: "Entregado" }), _jsx("input", { type: "checkbox", checked: form.delivered, onChange: (event) => onChange({ delivered: event.target.checked }) })] }), _jsx(Field, { label: "Orden de compra/venta", children: _jsx("input", { className: "input", value: form.purchaseOrder, onChange: (event) => onChange({ purchaseOrder: event.target.value }) }) }), _jsx(Field, { label: "Descripcion", children: _jsx("textarea", { className: "input", rows: 3, value: form.description, onChange: (event) => onChange({ description: event.target.value }) }) })] })] }));
}
function PersonAutocomplete({ companyId, value, onChange, onSelect, onClear }) {
    const [focused, setFocused] = useState(false);
    const [rows, setRows] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const boxRef = useRef(null);
    const search = value.trim();
    useEffect(() => {
        const handle = window.setTimeout(() => {
            if (!focused || !companyId || search.length < 2) {
                setRows([]);
                return;
            }
            api(`/people${toQuery({ companyId, category: "CLIENT", status: "ACTIVE", search, pageSize: 8 })}`).then((page) => setRows(page.data)).catch(() => setRows([]));
        }, focused && companyId && search.length >= 2 ? 250 : 0);
        return () => window.clearTimeout(handle);
    }, [companyId, focused, search]);
    useOutsideClick(boxRef, () => setFocused(false));
    const keyDown = (event) => {
        if (event.key === "Escape")
            setFocused(false);
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => Math.min(index + 1, rows.length - 1));
        }
        if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
        }
        if (event.key === "Enter" && focused && rows[activeIndex]) {
            event.preventDefault();
            onSelect(rows[activeIndex]);
            setFocused(false);
        }
    };
    return _jsxs("div", { className: "autocomplete", ref: boxRef, children: [_jsx(Search, { className: "autocomplete__icon", size: 16 }), _jsx("input", { className: "input autocomplete__input", placeholder: "Cedula/RUC o nombre", value: value, onFocus: () => setFocused(true), onKeyDown: keyDown, onChange: (event) => { onChange(event.target.value); if (!event.target.value)
                    onClear(); } }), focused && rows.length > 0 ? _jsx("div", { className: "autocomplete__menu", children: rows.map((person, index) => _jsxs("button", { className: `autocomplete__option${index === activeIndex ? " is-active" : ""}`, type: "button", onMouseDown: (event) => event.preventDefault(), onClick: () => { onSelect(person); setFocused(false); }, children: [person.identificationNumber, " - ", person.name] }, person.id)) }) : null] });
}
function PersonModal({ companyId, onClose, onSaved }) {
    const [form, setForm] = useState({ identificationType: "CEDULA", identificationNumber: "", name: "", customerType: "FINAL_CONSUMER", email: "", phone: "" });
    const [error, setError] = useState("");
    const submit = async (event) => {
        event.preventDefault();
        setError("");
        try {
            const person = await api("/people", { method: "POST", body: JSON.stringify({ ...form, companyId, category: "CLIENT" }) });
            onSaved(person);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };
    return _jsx(Modal, { title: "Crear cliente", onClose: onClose, children: _jsxs("form", { className: "form", onSubmit: submit, children: [error ? _jsx("div", { className: "alert alert--error", children: error }) : null, _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Empresa", children: _jsx("input", { className: "input", value: companyId, readOnly: true }) }), _jsx(Field, { label: "Categoria", children: _jsx("input", { className: "input", value: "Cliente", readOnly: true }) }), _jsx(Field, { label: "Tipo de identificacion", children: _jsxs("select", { className: "select", value: form.identificationType, onChange: (event) => setForm({ ...form, identificationType: event.target.value }), children: [_jsx("option", { value: "CEDULA", children: "Cedula" }), _jsx("option", { value: "RUC", children: "RUC" }), _jsx("option", { value: "PASSPORT", children: "Pasaporte" }), _jsx("option", { value: "OTHER", children: "Otro" })] }) }), _jsx(Field, { label: "Cedula/RUC/pasaporte", children: _jsx("input", { className: "input", value: form.identificationNumber, required: true, onChange: (event) => setForm({ ...form, identificationNumber: event.target.value }) }) }), _jsx(Field, { label: "Nombre", children: _jsx("input", { className: "input", value: form.name, required: true, onChange: (event) => setForm({ ...form, name: event.target.value }) }) }), _jsx(Field, { label: "Tipo de cliente", children: _jsx("select", { className: "select", value: form.customerType, onChange: (event) => setForm({ ...form, customerType: event.target.value }), children: customerOptions.map((type) => _jsx("option", { value: type.value, children: type.label }, type.value)) }) }), _jsx(Field, { label: "Correo", children: _jsx("input", { className: "input", type: "email", value: form.email, onChange: (event) => setForm({ ...form, email: event.target.value }) }) }), _jsx(Field, { label: "Telefono", children: _jsx("input", { className: "input", value: form.phone, onChange: (event) => setForm({ ...form, phone: event.target.value }) }) })] }), _jsxs("div", { className: "modal__footer", children: [_jsx("button", { className: "btn btn--secondary", type: "button", onClick: onClose, children: "Cancelar" }), _jsx("button", { className: "btn btn--primary", type: "submit", children: "Guardar" })] })] }) });
}
function ProductAutocomplete({ warehouseId, value, onChange, onSelect }) {
    const [focused, setFocused] = useState(false);
    const [rows, setRows] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const boxRef = useRef(null);
    const search = value.trim();
    useEffect(() => {
        const handle = window.setTimeout(() => {
            if (!focused || !warehouseId || search.length < 1) {
                setRows([]);
                return;
            }
            api(`/inventory/sale-products${toQuery({ warehouseId, search, pageSize: 10 })}`).then((page) => setRows(page.data)).catch(() => setRows([]));
        }, focused && warehouseId && search.length >= 1 ? 250 : 0);
        return () => window.clearTimeout(handle);
    }, [focused, warehouseId, search]);
    useOutsideClick(boxRef, () => setFocused(false));
    const keyDown = (event) => {
        if (event.key === "Escape")
            setFocused(false);
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => Math.min(index + 1, rows.length - 1));
        }
        if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
        }
        if (event.key === "Enter" && focused && rows[activeIndex]) {
            event.preventDefault();
            onSelect(rows[activeIndex]);
            setFocused(false);
        }
    };
    return _jsxs("div", { className: "autocomplete", ref: boxRef, children: [_jsx(Search, { className: "autocomplete__icon", size: 16 }), _jsx("input", { className: "input autocomplete__input", placeholder: "Nombre, codigo o barras", value: value, onFocus: () => setFocused(true), onKeyDown: keyDown, onChange: (event) => onChange(event.target.value) }), focused && rows.length > 0 ? _jsx("div", { className: "autocomplete__menu", children: rows.map((row, index) => _jsxs("button", { className: `autocomplete__option${index === activeIndex ? " is-active" : ""}`, type: "button", onMouseDown: (event) => event.preventDefault(), onClick: () => { onSelect(row); setFocused(false); }, children: [row.catalogItem.internalCode, " - ", row.catalogItem.name, " - stock ", row.available, " - ", formatMoney(Number(row.catalogItem.finalPrice))] }, row.id)) }) : null] });
}
function SaleLinesTable({ lines, warehouseId, taxRates, discountRate, onUpdateLine, onRemoveLine }) {
    if (lines.length === 0)
        return _jsx("div", { className: "empty-state", children: "Sin productos agregados." });
    return (_jsx("div", { className: "table-wrap sales-lines", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Cantidad" }), _jsx("th", { children: "Producto" }), _jsx("th", { children: "Stock disponible" }), _jsx("th", { children: "Valor unitario" }), _jsx("th", { children: "IVA" }), _jsx("th", { children: "Descuento" }), _jsx("th", { children: "Total linea" }), _jsx("th", {})] }) }), _jsx("tbody", { children: lines.map((line) => {
                        const quantity = Number(line.quantity);
                        const unitPrice = validMoney(line.unitPrice) ? Number(line.unitPrice) : 0;
                        const subtotal = Number.isFinite(quantity) ? quantity * unitPrice : 0;
                        const discount = subtotal * discountRate / 100;
                        const taxRate = taxRates.find((rate) => rate.id === line.taxRateId);
                        const tax = (subtotal - discount) * Number(taxRate?.ratePercent ?? 0) / 100;
                        const quantityError = line.stockAvailable && quantity > Number(line.stockAvailable) ? "Supera stock" : "";
                        const priceError = line.unitPrice && !validMoney(line.unitPrice) ? "Usa punto y maximo 3 decimales" : "";
                        return _jsxs("tr", { children: [_jsxs("td", { children: [_jsx("input", { className: "input sales-lines__qty", type: "number", min: "0.001", step: "0.001", value: line.quantity, onChange: (event) => onUpdateLine(line.rowId, { quantity: event.target.value }) }), quantityError ? _jsx("div", { className: "field-error", children: quantityError }) : null] }), _jsx("td", { children: _jsx(ProductAutocomplete, { warehouseId: warehouseId, value: line.productText, onChange: (text) => onUpdateLine(line.rowId, { productText: text, catalogItemId: "", stockAvailable: "" }), onSelect: (balance) => onUpdateLine(line.rowId, { catalogItemId: balance.catalogItemId, productText: `${balance.catalogItem.internalCode} - ${balance.catalogItem.name}`, stockAvailable: balance.available, unitPrice: balance.catalogItem.finalPrice, taxRateId: balance.catalogItem.taxRateId ?? taxRates.find((rate) => Number(rate.ratePercent) === 0)?.id ?? "" }) }) }), _jsx("td", { children: line.stockAvailable || "0" }), _jsxs("td", { children: [_jsx("input", { className: "input sales-lines__price", inputMode: "decimal", value: line.unitPrice, onChange: (event) => onUpdateLine(line.rowId, { unitPrice: event.target.value }) }), priceError ? _jsx("div", { className: "field-error", children: priceError }) : null] }), _jsx("td", { children: _jsxs("select", { className: "select sales-lines__tax", value: line.taxRateId, onChange: (event) => onUpdateLine(line.rowId, { taxRateId: event.target.value }), children: [_jsx("option", { value: "", children: "IVA" }), taxRates.map((rate) => _jsx("option", { value: rate.id, children: rate.name }, rate.id))] }) }), _jsxs("td", { children: [discountRate, "%"] }), _jsx("td", { children: formatMoney(subtotal - discount + tax) }), _jsx("td", { children: _jsx("button", { className: "btn btn--danger icon-button", type: "button", onClick: () => onRemoveLine(line.rowId), title: "Eliminar linea", children: _jsx(Trash2, { size: 16 }) }) })] }, line.rowId);
                    }) })] }) }));
}
function SaleTotals({ totals }) {
    return _jsx("aside", { className: "sale-totals", children: _jsxs("dl", { children: [_jsxs("div", { children: [_jsx("dt", { children: "Subtotal bruto" }), _jsx("dd", { children: formatMoney(totals.subtotal) })] }), _jsxs("div", { children: [_jsx("dt", { children: "Descuento" }), _jsx("dd", { children: formatMoney(totals.discount) })] }), totals.byTax.map((row) => _jsxs("div", { children: [_jsxs("dt", { children: ["Base ", row.label] }), _jsx("dd", { children: formatMoney(row.base) })] }, row.label)), totals.byTax.map((row) => _jsxs("div", { children: [_jsxs("dt", { children: ["IVA ", row.label] }), _jsx("dd", { children: formatMoney(row.tax) })] }, `${row.label}-tax`)), _jsxs("div", { className: "sale-totals__total", children: [_jsx("dt", { children: "Total" }), _jsx("dd", { children: formatMoney(totals.total) })] })] }) });
}
function SalesList({ sales, onReload }) {
    return _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha" }), _jsx("th", { children: "Documento" }), _jsx("th", { children: "Cliente" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Bodega" }), _jsx("th", { children: "Pago" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: sales.map((sale) => _jsxs("tr", { children: [_jsx("td", { children: formatDate(sale.issueDate) }), _jsxs("td", { children: [sale.documentNumber, _jsx("div", { className: "muted", children: documentTypeLabel(sale.documentType) })] }), _jsx("td", { children: sale.customer?.name ?? "Consumidor final" }), _jsx("td", { children: customerTypeLabel(sale.customerType) }), _jsx("td", { children: sale.warehouse?.name }), _jsx("td", { children: sale.payments?.[0]?.paymentMethod?.name ?? "" }), _jsx("td", { children: formatMoney(Number(sale.total)) }), _jsx("td", { children: sale.status }), _jsx("td", { className: "row-actions", children: sale.status === "PENDING_DELIVERY" ? _jsx("button", { className: "btn btn--secondary", type: "button", onClick: () => api(`/sales/${sale.id}/confirm-delivery`, { method: "PATCH" }).then(onReload), children: "Entregar" }) : null })] }, sale.id)) })] }) });
}
function useOutsideClick(ref, onOutside) {
    useEffect(() => {
        const handler = (event) => {
            if (ref.current && !ref.current.contains(event.target))
                onOutside();
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [onOutside, ref]);
}
