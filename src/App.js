import React, { useState, useRef, useEffect } from "react";
import "./App.css"; 

export default function InvoiceBuilder() {
  const [invoiceMeta, setInvoiceMeta] = useState({
    number: "INV-001",
    date: new Date().toISOString().slice(0, 10),
    clientName: "",
    clientAddress: "",
    taxRate: 18,
  });

  const [items, setItems] = useState([
    { id: 1, description: "Website design", qty: 1, rate: 250, amount: 250 },
  ]);

  const invoiceRef = useRef(null);

  useEffect(() => {
    setItems((prev) =>
      prev.map((it) => ({ ...it, amount: roundCurrency(it.qty * it.rate) }))
    );
  }, []);

  function roundCurrency(v) {
    return Math.round((v + Number.EPSILON) * 100) / 100;
  }

  function addEmptyItem() {
    const id = items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1;
    setItems((prev) => [
      ...prev,
      { id, description: "", qty: 1, rate: 0, amount: 0 },
    ]);
  }

  function updateItem(id, patch) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const updated = { ...it, ...patch };
        updated.amount = roundCurrency(updated.qty * updated.rate);
        return updated;
      })
    );
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  function handleMetaChange(e) {
    const { name, value } = e.target;
    setInvoiceMeta((m) => ({ ...m, [name]: value }));
  }

  function calculateSubTotal() {
    return roundCurrency(items.reduce((s, it) => s + Number(it.amount || 0), 0));
  }

  function calculateTaxAmount() {
    const tax = Number(invoiceMeta.taxRate || 0) / 100;
    return roundCurrency(calculateSubTotal() * tax);
  }

  function calculateTotal() {
    return roundCurrency(calculateSubTotal() + calculateTaxAmount());
  }

  async function handleExportPDF() {
    const html2pdf = (await import("html2pdf.js")).default || (await import("html2pdf.js"));
    const element = invoiceRef.current;
    if (!element) return;

    const opt = {
      margin: 0.5,
      filename: `${invoiceMeta.number || "invoice"}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };

    const clone = element.cloneNode(true);
    clone.querySelectorAll('input, textarea').forEach((el) => {
      const span = document.createElement('div');
      span.style.whiteSpace = 'pre-wrap';
      span.textContent = el.value;
      el.parentNode.replaceChild(span, el);
    });

    const container = document.createElement('div');
    container.style.padding = '10px';
    container.appendChild(clone);
    document.body.appendChild(container);

    await html2pdf().from(container).set(opt).save();
    document.body.removeChild(container);
  }

  return (
    <div className="app-container">
      <div className="invoice-builder">
        <header className="header">
          <h1>Invoice Builder</h1>
          <div className="actions">
            <button onClick={addEmptyItem} className="btn add">+ Add Item</button>
            <button onClick={handleExportPDF} className="btn export">Export PDF</button>
          </div>
        </header>

        <main className="main">
          <section className="form-section">
            <h2>Invoice Details</h2>

            <label>Invoice Number</label>
            <input name="number" value={invoiceMeta.number} onChange={handleMetaChange} />

            <label>Invoice Date</label>
            <input type="date" name="date" value={invoiceMeta.date} onChange={handleMetaChange} />

            <label>Client Name</label>
            <input name="clientName" value={invoiceMeta.clientName} onChange={handleMetaChange} placeholder="Client full name" />

            <label>Client Address</label>
            <textarea name="clientAddress" value={invoiceMeta.clientAddress} onChange={handleMetaChange} />

            <label>Tax Rate (%)</label>
            <input name="taxRate" type="number" value={invoiceMeta.taxRate} onChange={handleMetaChange} />
          </section>

          <section className="preview-section" ref={invoiceRef}>
            <div className="invoice-header">
              <div>
                
                <p>123 Business Rd.</p>
                <p>Bangalore, India</p>
              </div>
              <div className="invoice-meta">
                <p>Invoice</p>
                <p>{invoiceMeta.number}</p>
                <p>Date: {invoiceMeta.date}</p>
              </div>
            </div>

            <div className="bill-to">
              <p>Bill To:</p>
              <p><strong>{invoiceMeta.clientName || "[Client Name]"}</strong></p>
              <p>{invoiceMeta.clientAddress || "[Client Address]"}</p>
            </div>

            <table className="items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id}>
                    <td><input value={it.description} onChange={(e) => updateItem(it.id, { description: e.target.value })} /></td>
                    <td><input type="number" value={it.qty} onChange={(e) => updateItem(it.id, { qty: Number(e.target.value) })} /></td>
                    <td><input type="number" value={it.rate} onChange={(e) => updateItem(it.id, { rate: Number(e.target.value) })} /></td>
                    <td>{it.amount.toFixed(2)}</td>
                    <td><button onClick={() => removeItem(it.id)} className="btn delete">Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="totals">
              <p>Subtotal: {calculateSubTotal().toFixed(2)}</p>
              <p>Tax ({invoiceMeta.taxRate}%): {calculateTaxAmount().toFixed(2)}</p>
              <p><strong>Total: {calculateTotal().toFixed(2)}</strong></p>
            </div>

            <p className="notes">Notes: Thank you for your business.</p>
          </section>
        </main>
      </div>
    </div>
  );
}
