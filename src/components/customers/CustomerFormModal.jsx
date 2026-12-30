import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import { validateMobile } from '../../utils/formatters';

export default function CustomerFormModal({ isOpen, onClose, onSubmit, initialCustomer = null }) {
  const isEditing = Boolean(initialCustomer);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setName(initialCustomer?.name || '');
      setMobile(initialCustomer?.mobile || '');
      setErrors({});
    }
  }, [isOpen, initialCustomer]);

  function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = 'Customer name is required.';
    }

    const mobileCheck = validateMobile(mobile);
    if (!mobileCheck.valid) {
      nextErrors.mobile = mobileCheck.error;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const result = onSubmit({ name: trimmedName, mobile: mobileCheck.value });
    if (result?.ok) {
      onClose();
    } else if (result?.error) {
      setErrors({ form: result.error });
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Customer' : 'Add New Customer'}
      subtitle={
        isEditing
          ? `Updating customer record ${initialCustomer.id}`
          : 'A unique Customer ID will be generated automatically.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errors.form && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {errors.form}
          </div>
        )}

        <div>
          <label htmlFor="customer-name" className="label-text">
            Customer Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="customer-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="e.g. Rahul Patil"
            className={`input-field ${errors.name ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
            autoFocus
            maxLength={80}
          />
          {errors.name && <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="customer-mobile" className="label-text">
            Mobile Number <span className="text-slate-400 font-normal normal-case">(Optional)</span>
          </label>
          <input
            id="customer-mobile"
            type="tel"
            value={mobile}
            onChange={(e) => {
              setMobile(e.target.value);
              if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
            }}
            placeholder="e.g. 9876543210"
            className={`input-field ${errors.mobile ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
            maxLength={15}
          />
          {errors.mobile && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.mobile}</p>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            {isEditing ? 'Save Changes' : 'Add Customer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
