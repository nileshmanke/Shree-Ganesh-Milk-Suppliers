import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import { validateAmount } from '../../utils/formatters';

export default function CollectionEditModal({ isOpen, onClose, onSave, entry, customerName }) {
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && entry) {
      setDate(entry.date);
      setAmount(String(entry.amount));
      setError('');
    }
  }, [isOpen, entry]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!date) {
      setError('Please select a valid date.');
      return;
    }
    const check = validateAmount(amount);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    const result = onSave(entry.id, { date, amount: check.value });
    if (result?.ok) {
      onClose();
    } else if (result?.error) {
      setError(result.error);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Collection Entry"
      subtitle={entry ? `${entry.id} • ${customerName || entry.customerId}` : ''}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="edit-col-date" className="label-text">
            Collection Date
          </label>
          <input
            id="edit-col-date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (error) setError('');
            }}
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="edit-col-amount" className="label-text">
            Amount Collected (₹)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
              ₹
            </span>
            <input
              id="edit-col-amount"
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (error) setError('');
              }}
              className="input-field pl-8 font-semibold"
              placeholder="0"
              autoFocus
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Update Entry
          </button>
        </div>
      </form>
    </Modal>
  );
}
