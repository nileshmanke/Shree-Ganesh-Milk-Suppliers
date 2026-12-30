import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAllStorage,
  generateNextId,
  loadCollections,
  loadCustomers,
  saveCollections,
  saveCustomers,
} from '../services/storageService';
import { getLocalTimestamp, getTodayLocalDate, getYearMonth } from '../utils/formatters';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [customers, setCustomers] = useState(() => loadCustomers());
  const [collections, setCollections] = useState(() => {
    const initialCustomers = loadCustomers();
    const validIds = new Set(initialCustomers.map((c) => c.id));
    return loadCollections().filter((entry) => validIds.has(entry.customerId));
  });

  // Persist every change automatically to Local Storage
  useEffect(() => {
    saveCustomers(customers);
  }, [customers]);

  useEffect(() => {
    saveCollections(collections);
  }, [collections]);

  // Sync changes across browser tabs if needed
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === 'sgms_customers') {
        setCustomers(loadCustomers());
      } else if (event.key === 'sgms_collections') {
        setCollections(loadCollections());
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addCustomer = useCallback(
    (name, mobile = '') => {
      const trimmedName = String(name || '').trim();
      const trimmedMobile = String(mobile || '').trim();
      if (!trimmedName) {
        return { ok: false, error: 'Customer name is required.' };
      }

      const nextId = generateNextId(customers, 'CUST');
      const created = {
        id: nextId,
        name: trimmedName,
        mobile: trimmedMobile,
        createdAt: getTodayLocalDate(),
      };
      setCustomers((prev) => {
        const safeId = prev.some((c) => c.id === created.id)
          ? generateNextId(prev, 'CUST')
          : created.id;
        return [...prev, { ...created, id: safeId }];
      });

      return { ok: true, customer: created };
    },
    [customers]
  );

  const updateCustomer = useCallback(
    (id, updates) => {
      const trimmedName = String(updates.name || '').trim();
      const trimmedMobile = String(updates.mobile || '').trim();
      if (!trimmedName) {
        return { ok: false, error: 'Customer name is required.' };
      }

      const exists = customers.some((c) => c.id === id);
      if (!exists) {
        return { ok: false, error: 'Customer not found.' };
      }

      setCustomers((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, name: trimmedName, mobile: trimmedMobile } : c
        )
      );

      return { ok: true };
    },
    [customers]
  );

  const deleteCustomer = useCallback((id) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setCollections((prev) => prev.filter((entry) => entry.customerId !== id));
    return { ok: true };
  }, []);

  /**
   * Save or update a single collection entry for (customerId, date).
   * Enforces uniqueness: at most ONE record per customer per date.
   */
  const upsertCollection = useCallback(
    (customerId, date, amount) => {
      const customerExists = customers.some((c) => c.id === customerId);
      if (!customerExists) {
        return { ok: false, error: 'Customer does not exist.' };
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { ok: false, error: 'Please select a valid date.' };
      }
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        return { ok: false, error: 'Amount must be a non-negative number.' };
      }
      const roundedAmount = Math.round(numericAmount * 100) / 100;

      const existing = collections.find(
        (entry) => entry.customerId === customerId && entry.date === date
      );
      const mode = existing ? 'updated' : 'created';
      const timestamp = getLocalTimestamp();

      setCollections((prev) => {
        const existingIndex = prev.findIndex(
          (entry) => entry.customerId === customerId && entry.date === date
        );
        if (existingIndex !== -1) {
          const copy = prev.slice();
          copy[existingIndex] = {
            ...copy[existingIndex],
            amount: roundedAmount,
            createdAt: timestamp,
          };
          return copy;
        }
        const nextId = generateNextId(prev, 'COL');
        return [
          ...prev,
          {
            id: nextId,
            customerId,
            date,
            amount: roundedAmount,
            createdAt: timestamp,
          },
        ];
      });

      return { ok: true, mode };
    },
    [customers, collections]
  );

  /**
   * Save multiple collection entries for a single date atomically.
   * Each item is { customerId, amount }.
   */
  const batchUpsertCollections = useCallback(
    (date, entries) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { ok: false, error: 'Please select a valid date.' };
      }
      const existingKeys = new Set(collections.map((e) => `${e.customerId}__${e.date}`));
      let createdCount = 0;
      let updatedCount = 0;
      for (const item of entries) {
        if (!customers.some((c) => c.id === item.customerId)) continue;
        const num = Number(item.amount);
        if (!Number.isFinite(num) || num < 0) continue;
        if (existingKeys.has(`${item.customerId}__${date}`)) {
          updatedCount++;
        } else {
          createdCount++;
        }
      }

      const validIds = new Set(customers.map((c) => c.id));
      setCollections((prev) => {
        const next = prev.slice();
        const timestamp = getLocalTimestamp();

        for (const item of entries) {
          if (!validIds.has(item.customerId)) continue;
          const numericAmount = Number(item.amount);
          if (!Number.isFinite(numericAmount) || numericAmount < 0) continue;
          const roundedAmount = Math.round(numericAmount * 100) / 100;

          const existingIdx = next.findIndex(
            (e) => e.customerId === item.customerId && e.date === date
          );
          if (existingIdx !== -1) {
            next[existingIdx] = {
              ...next[existingIdx],
              amount: roundedAmount,
              createdAt: timestamp,
            };
          } else {
            next.push({
              id: generateNextId(next, 'COL'),
              customerId: item.customerId,
              date,
              amount: roundedAmount,
              createdAt: timestamp,
            });
          }
        }
        return next;
      });

      return { ok: true, createdCount, updatedCount };
    },
    [customers, collections]
  );

  /**
   * Update a collection entry by ID (amount and optionally date, preventing duplicates).
   */
  const updateCollectionById = useCallback(
    (id, updates) => {
      const numericAmount = Number(updates.amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        return { ok: false, error: 'Amount must be a non-negative number.' };
      }
      const roundedAmount = Math.round(numericAmount * 100) / 100;

      const target = collections.find((e) => e.id === id);
      if (!target) {
        return { ok: false, error: 'Collection entry not found.' };
      }

      const nextDate = updates.date ?? target.date;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
        return { ok: false, error: 'Please select a valid date.' };
      }

      if (nextDate !== target.date) {
        const duplicate = collections.some(
          (e) => e.id !== id && e.customerId === target.customerId && e.date === nextDate
        );
        if (duplicate) {
          return {
            ok: false,
            error: 'A collection record already exists for this customer on the selected date.',
          };
        }
      }

      setCollections((prev) =>
        prev.map((e) =>
          e.id === id
            ? {
                ...e,
                date: nextDate,
                amount: roundedAmount,
              }
            : e
        )
      );

      return { ok: true };
    },
    [collections]
  );

  const deleteCollection = useCallback((id) => {
    setCollections((prev) => prev.filter((e) => e.id !== id));
    return { ok: true };
  }, []);

  const deleteCollectionByCustomerAndDate = useCallback((customerId, date) => {
    setCollections((prev) =>
      prev.filter((e) => !(e.customerId === customerId && e.date === date))
    );
    return { ok: true };
  }, []);

  const restoreBackup = useCallback((newCustomers, newCollections) => {
    setCustomers(newCustomers);
    setCollections(newCollections);
    return { ok: true };
  }, []);

  const clearAllData = useCallback(() => {
    setCustomers([]);
    setCollections([]);
    clearAllStorage();
    return { ok: true };
  }, []);

  // Derived lookups & KPIs
  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const kpis = useMemo(() => {
    const today = getTodayLocalDate();
    const currentMonth = getYearMonth(today);

    let todayTotal = 0;
    let monthTotal = 0;
    let overallTotal = 0;
    let todayPaidCount = 0;

    for (const entry of collections) {
      const amt = Number(entry.amount) || 0;
      overallTotal += amt;
      if (entry.date.startsWith(currentMonth)) {
        monthTotal += amt;
      }
      if (entry.date === today) {
        todayTotal += amt;
        if (amt > 0) todayPaidCount++;
      }
    }

    return {
      totalCustomers: customers.length,
      todayTotal,
      monthTotal,
      overallTotal,
      todayPaidCount,
      todayDate: today,
      currentMonth,
    };
  }, [customers, collections]);

  const customerStatsMap = useMemo(() => {
    const map = new Map();
    for (const c of customers) {
      map.set(c.id, { total: 0, days: 0, entryCount: 0, lastDate: '' });
    }
    for (const entry of collections) {
      const stat = map.get(entry.customerId);
      if (!stat) continue;
      const amt = Number(entry.amount) || 0;
      stat.total += amt;
      stat.entryCount += 1;
      if (amt > 0) stat.days += 1;
      if (!stat.lastDate || entry.date > stat.lastDate) {
        stat.lastDate = entry.date;
      }
    }
    return map;
  }, [customers, collections]);

  const value = useMemo(
    () => ({
      customers,
      collections,
      customerMap,
      customerStatsMap,
      kpis,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      upsertCollection,
      batchUpsertCollections,
      updateCollectionById,
      deleteCollection,
      deleteCollectionByCustomerAndDate,
      restoreBackup,
      clearAllData,
    }),
    [
      customers,
      collections,
      customerMap,
      customerStatsMap,
      kpis,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      upsertCollection,
      batchUpsertCollections,
      updateCollectionById,
      deleteCollection,
      deleteCollectionByCustomerAndDate,
      restoreBackup,
      clearAllData,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
