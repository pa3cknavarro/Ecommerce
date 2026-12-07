import React, { useState, useEffect } from "react";
import { ecommerceApi } from "@/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";

export default function EntityManager({ section, userRole, username }) {
  const { entity, title, columns, fields } = section;
  const [rows, setRows] = useState(/** @type {Record<string, unknown>[]} */ ([]));
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(/** @type {Record<string, unknown> | null} */ (null));
  const [form, setForm] = useState(/** @type {Record<string, unknown>} */ ({}));
  const [collections, setCollections] = useState(/** @type {Record<string, Record<string, unknown>[]>} */ ({}));
  const [saving, setSaving] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsLoaded, setDetailsLoaded] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState(/** @type {Record<string, string>} */ ({}));
  const [collectionErrors, setCollectionErrors] = useState(/** @type {Record<string, string>} */ ({}));
  const [optionsCache, setOptionsCache] = useState(/** @type {Record<string, Record<string, unknown>[]>} */ ({}));
  const nestedCollections = section.nestedCollections || [];

  const load = async () => {
    setLoading(true);
    try {
      const response = await ecommerceApi.admin.list(entity, 200);
      setRows(response.items);
      setError("");
    } catch (e) {
      setRows([]);
      setError(e.message || "Could not load records.");
    } finally {
      setLoading(false);
    }
  };

  const loadOptions = async () => {
    const opts = /** @type {Record<string, Record<string, unknown>[]>} */ ({});
    const allFields = [...fields, ...nestedCollections.flatMap((collection) => collection.fields)];
    for (const f of allFields) {
      if (f.optionsEntity) {
        try {
          const response = await ecommerceApi.admin.list(f.optionsEntity.entity, 500);
          opts[f.key] = response.items;
        } catch (e) {
          opts[f.key] = [];
          setError(e.message || `Could not load ${f.label} options.`);
        }
      }
    }
    setOptionsCache(opts);
  };

  useEffect(() => {
    load();
    loadOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  const buildInitialCollections = (record = {}) =>
    Object.fromEntries(nestedCollections.map((collection) => [
      collection.key,
      (record[collection.key] || []).map((item) => ({
        ...item,
        _key: collection.keyFields?.every((key) => item[key])
          ? collection.keyFields.map((key) => item[key]).join(":")
          : String(item[collection.idKey] || crypto.randomUUID()),
      })),
    ]));

  /** @param {Record<string, unknown> | null} row @returns {Record<string, unknown>} */
  const buildInitial = (row) => {
    const init = /** @type {Record<string, unknown>} */ ({});
    fields.forEach((f) => {
      if (f.type === "checkbox") init[f.key] = row ? !!row[f.key] : !!f.defaultValue;
      else if (entity === "Order" && f.key === "orderStatus" && row) {
        const status = row.orderStatus;
        init[f.key] = typeof status === "number"
          ? ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"][status] || "Pending"
          : "Pending";
      }
      else init[f.key] = row ? row[f.key] ?? "" : "";
    });
    return init;
  };

  const openAdd = () => {
    setEditing(null);
    setForm(buildInitial(null));
    setCollections(buildInitialCollections());
    setDetailsLoaded(true);
    setFieldErrors({});
    setCollectionErrors({});
    setError("");
    setDialogOpen(true);
  };

  const openEdit = async (row) => {
    setEditing(row);
    setForm(buildInitial(row));
    setCollections(buildInitialCollections());
    setDetailsLoaded(entity !== "Product");
    setFieldErrors({});
    setCollectionErrors({});
    setError("");
    setDialogOpen(true);
    if (entity !== "Product") return;

    setLoadingDetails(true);
    try {
      const details = await ecommerceApi.admin.getProductForEdit(String(row.productId));
      setForm(buildInitial(details));
      setCollections(buildInitialCollections(details));
      setDetailsLoaded(true);
    } catch (e) {
      setError(e.message || "Could not load product details.");
    } finally {
      setLoadingDetails(false);
    }
  };

  const setField = (key, val) => {
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      fields.forEach((g) => {
        if (g.dependsOn && g.dependsOn.includes(key)) next[g.key] = "";
      });
      return next;
    });
  };

  const addCollectionItem = (collection) => {
    const entry = { _key: `new-${crypto.randomUUID()}` };
    collection.fields.forEach((f) => {
      entry[f.key] = f.type === "checkbox" ? !!f.defaultValue : "";
    });
    setCollections((previous) => ({
      ...previous,
      [collection.key]: [...(previous[collection.key] || []), entry],
    }));
  };

  const setCollectionField = (collectionKey, entryKey, fieldKey, value) => {
    const errorKey = `${collectionKey}:${entryKey}:${fieldKey}`;
    setCollectionErrors((previous) => {
      const next = { ...previous };
      delete next[errorKey];
      return next;
    });
    setCollections((previous) => ({
      ...previous,
      [collectionKey]: (previous[collectionKey] || []).map((entry) =>
        entry._key === entryKey ? { ...entry, [fieldKey]: value } : entry
      ),
    }));
  };

  const removeCollectionItem = (collection, entry) => {
    if (entry[collection.idKey] && !window.confirm(`Remove this existing ${collection.label.toLowerCase()} record?`)) return;
    setCollections((previous) => ({
      ...previous,
      [collection.key]: (previous[collection.key] || []).filter((item) => item._key !== entry._key),
    }));
  };

  const getOptions = (f) => {
    const recs = optionsCache[f.key] || [];
    const filtered = f.dependsOn
      ? recs.filter((r) => f.dependsOn.every((k) => !form[k] || r[k] === form[k]))
      : recs;
    return filtered.map((row) => {
      const value = row[f.optionsEntity.valueKey || f.optionsEntity.labelKey];
      const label = row[f.optionsEntity.labelKey];
      return {
        value: typeof value === "string" || typeof value === "number" ? value : "",
        label: String(label ?? ""),
      };
    });
  };

  const fieldValue = (value) =>
    typeof value === "string" || typeof value === "number" ? value : "";

  const save = async () => {
    setError("");
    const nextFieldErrors = {};
    for (const f of fields) {
      const value = form[f.key];
      if (f.required && f.type !== "checkbox" &&
        (value === "" || value === null || value === undefined || (typeof value === "string" && !value.trim())))
        nextFieldErrors[f.key] = `${f.label} is required.`;
    }
    const pw = fields.find((f) => f.key === "password");
    const cpw = fields.find((f) => f.key === "confirm_password");
    if (pw && cpw && form[pw.key] !== form[cpw.key]) {
      setError("Passwords do not match");
      return;
    }
    if (entity === "AppUser" && !editing && !form.password) {
      setError("Password is required for a new user.");
      return;
    }
    const nextCollectionErrors = {};
    for (const collection of nestedCollections) {
      const entries = collections[collection.key] || [];
      for (const entry of entries) {
        for (const f of collection.fields) {
          const value = entry[f.key];
          const errorKey = `${collection.key}:${entry._key}:${f.key}`;
          if (f.required && f.type !== "checkbox" &&
            (value === "" || value === null || value === undefined))
            nextCollectionErrors[errorKey] = `${f.label} is required.`;
          if (f.type === "number" && value !== "" &&
            (!Number.isFinite(Number(value)) || Number(value) < (f.min ?? Number.NEGATIVE_INFINITY)))
            nextCollectionErrors[errorKey] = `${f.label} must be a valid number${f.min === 0 ? " greater than or equal to zero" : ""}.`;
        }
      }
      if (collection.uniqueBy) {
        const seen = new Set();
        for (const entry of entries) {
          const value = entry[collection.uniqueBy];
          if (!value) continue;
          if (seen.has(value)) {
            const errorKey = `${collection.key}:${entry._key}:${collection.uniqueBy}`;
            nextCollectionErrors[errorKey] = `This ${(collection.duplicateLabel || collection.label).toLowerCase()} selection is duplicated.`;
          }
          seen.add(value);
        }
      }
    }
    setFieldErrors(nextFieldErrors);
    setCollectionErrors(nextCollectionErrors);
    if (Object.keys(nextFieldErrors).length || Object.keys(nextCollectionErrors).length) {
      setError("Correct the highlighted fields before saving.");
      return;
    }
    if (entity === "Product" && editing && !detailsLoaded) {
      setError("Product details have not finished loading.");
      return;
    }
    const payload = /** @type {Record<string, unknown>} */ ({});
    fields.forEach((f) => {
      if (f.submit === false) return;
      if (f.type === "checkbox") payload[f.key] = !!form[f.key];
      else if (form[f.key] !== "" && form[f.key] !== null && form[f.key] !== undefined) payload[f.key] = form[f.key];
    });
    if (username) payload[editing ? "modifiedBy" : "createdBy"] = username;
    nestedCollections.forEach((collection) => {
      payload[collection.key] = (collections[collection.key] || []).map(({ _key, ...item }) => item);
    });
    setSaving(true);
    try {
      if (entity === "Product") {
        await ecommerceApi.admin.saveProduct(editing ? String(editing.productId) : null, payload);
      } else if (editing) {
        await ecommerceApi.admin.update(entity, editing, payload);
      } else {
        await ecommerceApi.admin.create(entity, payload);
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      setError(err.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm("Delete this record?")) return;
    try {
      await ecommerceApi.admin.delete(entity, row);
      await load();
    } catch (e) {
      setError(e.message || "Could not delete");
    }
  };

  const rowKey = (row) => {
    if (entity === "City") return `${row.provinceId}:${row.cityId}`;
    if (entity === "Barangay") return `${row.provinceId}:${row.cityId}:${row.barangayId}`;
    return row[{
      Customer: "customerId", CustomerClass: "customerClassId", Product: "productId",
      Category: "categoryId", UnitOfMeasure: "id", Order: "orderId",
      Province: "provinceId", AppUser: "id", UnitPrice: "unitPriceId",
      AreaAvailable: "areaAvailableId",
    }[entity]] || JSON.stringify(row);
  };

  const q = search.trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) => columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q)))
    : rows;
  const canDelete = userRole === "Admin" && !section.readOnly;
  const actionButtonBase =
    "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-0 leading-none ring-1 transition";

  const selectCls =
    "flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring";

  const inputType = (f) =>
    ["password", "email", "number", "date"].includes(f.type) ? f.type : "text";
  const fieldErrorClass = "border-destructive focus-visible:ring-destructive";

  const renderCollectionField = (collection, entry, f) => {
    const errorKey = `${collection.key}:${entry._key}:${f.key}`;
    const message = collectionErrors[errorKey];
    const value = entry[f.key];
    if (f.type === "checkbox") {
      return (
        <div key={f.key} className="space-y-1">
          <label className="flex items-center gap-2.5 text-sm text-emerald-950">
            <Checkbox
              checked={!!value}
              disabled={loadingDetails}
              onCheckedChange={(checked) => setCollectionField(collection.key, entry._key, f.key, checked)}
            />
            {f.label}
          </label>
          {message && <p className="text-xs text-destructive">{message}</p>}
        </div>
      );
    }

    return (
      <div key={f.key} className="min-w-0 space-y-2">
        <Label htmlFor={`nested-${collection.key}-${entry._key}-${f.key}`}>
          {f.label}
          {f.required && <span className="text-red-500"> *</span>}
        </Label>
        {f.type === "select" ? (
          <select
            id={`nested-${collection.key}-${entry._key}-${f.key}`}
            value={fieldValue(value)}
            onChange={(event) => setCollectionField(collection.key, entry._key, f.key, event.target.value)}
            className={`${selectCls} ${message ? fieldErrorClass : ""}`}
            aria-invalid={!!message}
            disabled={loadingDetails || (editing && entry[collection.idKey] && f.readOnlyOnEdit)}
          >
            <option value="">— Select —</option>
            {getOptions(f).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        ) : (
          <Input
            id={`nested-${collection.key}-${entry._key}-${f.key}`}
            type={inputType(f)}
            min={f.min}
            step={f.step}
            value={fieldValue(value)}
            onChange={(event) => setCollectionField(
              collection.key,
              entry._key,
              f.key,
              f.type === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value,
            )}
            className={message ? fieldErrorClass : ""}
            aria-invalid={!!message}
            disabled={loadingDetails}
          />
        )}
        {message && <p className="text-xs text-destructive">{message}</p>}
      </div>
    );
  };

  return (
    <div>
      <div className="mb-5">
        <div className="mb-4">
          <h2 className="font-display text-2xl text-emerald-950">{title}</h2>
          <p className="text-xs text-emerald-900/50">{filtered.length} record(s)</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 sm:max-w-sm"
          />
          {!section.readOnly && section.allowCreate !== false && <button
            onClick={openAdd}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-900 px-4 py-2.5 text-xs font-medium text-emerald-50 transition hover:bg-emerald-800 sm:ml-auto"
          >
            <Plus className="h-4 w-4" /> Add
          </button>}
        </div>
      </div>

      {error && <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div>}
      {loading ? (
        <p className="py-10 text-center text-sm text-emerald-900/40">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-emerald-900/40">No records yet.</p>
      ) : (
        <div role="region" aria-label={`${title} records`} tabIndex={0} className="overflow-x-auto overscroll-x-contain rounded-2xl bg-white ring-1 ring-emerald-900/10">
          <table className="w-full min-w-[48rem] text-sm">
            <thead>
              <tr className="border-b border-emerald-900/10 bg-stone-50 text-left text-[11px] uppercase tracking-widest text-emerald-900/50">
                {columns.map((c) => (
                  <th key={c.key} className="whitespace-nowrap px-4 py-3 font-medium">{c.label}</th>
                ))}
                <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={rowKey(row)} className="border-b border-emerald-900/5 last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className="whitespace-nowrap px-4 py-3 text-emerald-950">
                      {c.render ? c.render(row[c.key]) : (String(row[c.key] ?? "—"))}
                    </td>
                  ))}
                  <td className="px-4 py-3">
                    {!section.readOnly && (section.allowUpdate !== false || canDelete) && <div className="flex justify-end gap-2">
                      {section.allowUpdate !== false && <button
                        onClick={() => openEdit(row)}
                        className={`${actionButtonBase} text-emerald-900/60 ring-emerald-900/15 hover:bg-emerald-900/5`}
                        aria-label={`Edit ${title} record`}
                      >
                        <Pencil className="block h-3.5 w-3.5 shrink-0" />
                      </button>}
                      {canDelete && section.allowDelete !== false && (
                        <button
                          onClick={() => remove(row)}
                          className={`${actionButtonBase} text-red-600 ring-red-200 hover:bg-red-50`}
                        >
                          <Trash2 className="block h-3.5 w-3.5 shrink-0" />
                        </button>
                      )}
                    </div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-emerald-950">
              {editing ? "Edit" : "Add"} {title}
            </DialogTitle>
          </DialogHeader>
          {error && (
            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div>
          )}
          <form onSubmit={(event) => { event.preventDefault(); save(); }}>
            <div className="max-h-[65vh] space-y-6 overflow-y-auto py-2">
              <section className="space-y-4">
                {entity === "Product" && <h3 className="font-medium text-emerald-950">Product Information</h3>}
                <div className="grid gap-4">
                  {fields.map((f) => (
                    <div key={f.key} className="space-y-2">
                      {f.type === "checkbox" ? (
                        <label className="flex items-center gap-2.5 text-sm text-emerald-950">
                          <Checkbox checked={!!form[f.key]} disabled={loadingDetails} onCheckedChange={(v) => setField(f.key, v)} />
                          {f.label}
                        </label>
                      ) : (
                        <>
                          <Label htmlFor={`entity-${entity}-${f.key}`}>
                            {f.label}
                            {f.required && <span className="text-red-500"> *</span>}
                          </Label>
                          {f.type === "textarea" ? (
                            <Textarea
                              id={`entity-${entity}-${f.key}`}
                              value={fieldValue(form[f.key])}
                              onChange={(e) => setField(f.key, e.target.value)}
                              aria-invalid={!!fieldErrors[f.key]}
                              className={fieldErrors[f.key] ? fieldErrorClass : ""}
                              rows={2}
                              disabled={loadingDetails}
                            />
                          ) : f.type === "select" ? (
                            <select
                              id={`entity-${entity}-${f.key}`}
                              value={fieldValue(form[f.key])}
                              onChange={(e) => setField(f.key, e.target.value)}
                              className={`${selectCls} ${fieldErrors[f.key] ? fieldErrorClass : ""}`}
                              aria-invalid={!!fieldErrors[f.key]}
                              disabled={loadingDetails || (editing && (f.readOnlyOnEdit || (entity === "AppUser" && ["companyId", "username"].includes(f.key))))}
                            >
                              <option value="">— Select —</option>
                              {(f.options
                                ? f.options.map((option) => ({ value: option, label: option }))
                                : getOptions(f)
                              ).map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              id={`entity-${entity}-${f.key}`}
                              type={inputType(f)}
                              value={fieldValue(form[f.key])}
                              aria-invalid={!!fieldErrors[f.key]}
                              className={fieldErrors[f.key] ? fieldErrorClass : ""}
                              disabled={loadingDetails || (editing && (f.readOnlyOnEdit || (entity === "AppUser" && ["companyId", "username"].includes(f.key))))}
                              onChange={(e) =>
                                setField(f.key, f.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)
                              }
                            />
                          )}
                          {fieldErrors[f.key] && <p className="text-xs text-destructive">{fieldErrors[f.key]}</p>}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </section>
              {nestedCollections.map((collection) => (
                <section key={collection.key} className="space-y-3 border-t border-emerald-900/10 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium text-emerald-950">{collection.label}</h3>
                    <Button type="button" variant="outline" size="sm" onClick={() => addCollectionItem(collection)} disabled={loadingDetails}>
                      <Plus className="mr-1.5 h-4 w-4" /> {collection.addLabel}
                    </Button>
                  </div>
                  {(collections[collection.key] || []).length === 0 ? (
                    <p className="text-sm text-emerald-900/50">No {collection.label.toLowerCase()} added.</p>
                  ) : (
                    <div className="space-y-3">
                      {(collections[collection.key] || []).map((entry) => (
                        <div key={entry._key} className="grid min-w-0 gap-3 rounded-xl bg-stone-50 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                          <div className={`grid min-w-0 gap-3 ${collection.fields.length > 1 ? "sm:grid-cols-2" : ""}`}>
                            {collection.fields.map((f) => renderCollectionField(collection, entry, f))}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="min-h-10 text-red-600 hover:text-red-700"
                            onClick={() => removeCollectionItem(collection, entry)}
                            disabled={loadingDetails}
                            aria-label={`Remove ${collection.label.toLowerCase()} record`}
                          >
                            <Trash2 className="mr-1.5 h-4 w-4" /> Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ))}
              {loadingDetails && (
                <p className="flex items-center gap-2 text-sm text-emerald-900/60">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading product details…
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || loadingDetails || (entity === "Product" && editing && !detailsLoaded)}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {entity === "Product" ? "Save Product" : editing ? "Save" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}