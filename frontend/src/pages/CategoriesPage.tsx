import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Tags, Trash2, Loader2 } from 'lucide-react';
import { categoryService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Category } from '../types';
import { ConfirmDialog, EmptyState, LoadingSpinner, Modal, PageHeader } from '../components/ui';
import { formatDate } from '../utils/formatters';

export const CategoriesPage: React.FC = () => {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canManage = hasRole('ADMIN', 'MANAGER');

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setCategories(await categoryService.list());
    } catch (err) {
      toast.error('Failed to load categories', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await categoryService.update(editing.id, { name: name.trim(), description: description.trim() });
        toast.success('Category updated');
      } else {
        await categoryService.create({ name: name.trim(), description: description.trim() });
        toast.success('Category created');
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
      await categoryService.remove(deleteTarget.id);
      toast.success('Category deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error('Cannot delete category', getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organize your product catalog into structured inventory groups."
        actions={
          canManage && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Category
            </button>
          )
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-6 w-6" />}
          title="No categories yet"
          description="Create your first category to classify inventory items."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Tags className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{cat.name}</h3>
                      <p className="text-[11px] text-slate-400">Created {formatDate(cat.createdAt)}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {cat.productCount} SKUs
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-600">{cat.description || 'No description provided.'}</p>
              </div>
              {canManage && (
                <div className="mt-4 flex justify-end gap-1.5 border-t border-slate-100 pt-3">
                  <button onClick={() => openEdit(cat)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(cat)}
                    disabled={cat.productCount > 0}
                    title={cat.productCount > 0 ? 'Remove products before deleting' : 'Delete category'}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Category Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="input-field" placeholder="e.g., Electronics" />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="input-field" placeholder="Optional description..." />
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
        title="Delete category?"
        confirmLabel="Delete"
        message={<>Delete category <strong>{deleteTarget?.name}</strong>? This action cannot be undone.</>}
      />
    </div>
  );
};
