import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Truck, Loader2 } from 'lucide-react';
import { supplierService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import type { PageResponse, Supplier } from '../types';
import { ConfirmDialog, EmptyState, LoadingSpinner, Modal, PageHeader, Pagination } from '../components/ui';

const emptyForm = { supplierName: '', contactPerson: '', email: '', phone: '', address: '' };

export const SuppliersPage: React.FC = () => {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canManage = hasRole('ADMIN', 'MANAGER');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<Supplier> | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setData(await supplierService.list(debouncedSearch, page, 15));
    } catch (err) {
      toast.error('Failed to load suppliers', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, page]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditing(s);
    setForm({
      supplierName: s.supplierName,
      contactPerson: s.contactPerson || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await supplierService.update(editing.id, form);
        toast.success('Supplier updated');
      } else {
        await supplierService.create(form);
        toast.success('Supplier added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error('Save failed', getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await supplierService.remove(deleteTarget.id);
      toast.success('Supplier deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error('Cannot delete supplier', getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Suppliers"
        subtitle="Manage vendor contacts linked to incoming stock-in deliveries."
        actions={
          canManage && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Supplier
            </button>
          )
        }
      />

      <div className="card mb-5 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search suppliers by name, contact, or email..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading suppliers..." />
        ) : !data || data.content.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Truck className="h-6 w-6" />}
              title="No suppliers found"
              description="Add your first vendor to track supplier details on stock-in records."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Supplier Name</th>
                    <th className="px-4 py-3">Contact Person</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Address</th>
                    {canManage && <th className="px-5 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{s.supplierName}</td>
                      <td className="px-4 py-3.5 text-slate-600">{s.contactPerson || '—'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{s.email || '—'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{s.phone || '—'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">{s.address || '—'}</td>
                      {canManage && (
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => openEdit(s)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600">
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button onClick={() => setDeleteTarget(s)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} size={data.size} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Supplier Name *</label>
            <input required value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Contact Person</label>
              <input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="label-text">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Address</label>
            <textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete supplier?"
        confirmLabel="Delete"
        message={<>Delete <strong>{deleteTarget?.supplierName}</strong>? Suppliers referenced by historical stock movements cannot be removed.</>}
      />
    </div>
  );
};
