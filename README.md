# Shree Ganesh Milk Suppliers — Customer Collection Management (v1)

A modern, responsive React.js web application for **Shree Ganesh Milk Suppliers** to manage customers, record daily money collections by date, analyze customer-wise and date-wise trends, and persist everything in browser Local Storage.

## Features

- **Dashboard**: Auto-updating KPI cards (Total Customers, Today's Total, This Month's Total, Overall Total), date range filter, and 4 Recharts visualizations (Daily Bar Chart, Trend Line Chart, Customer Contribution Pie Chart, Top 5 Customers Bar Chart).
- **Customer Management**: Add, search, edit, and delete customers with auto-generated IDs (`CUST001`, `CUST002`, ...) and cascading delete confirmations showing exact collection record counts.
- **Daily Money Collection**: Date picker with Prev/Next/Today navigation, independent amount input per customer, individual Save/Update buttons (`Enter` key supported), bulk "Save All Changes", duplicate-date protection, non-negative validation, paid/unpaid summary, and day CSV export.
- **Collection History**: Filterable master log by date, customer, and search term with edit modal, delete confirmation, live filtered total, and CSV export.
- **Date-Wise Analysis**: Date breakdown of total collection, transactions, paid customers, unpaid customers, and full clickable date-wise history table.
- **Customer-Wise Analysis**: Per-customer date range filter, total collected, payment days, average daily collection, highest payment, Recharts trend line, and collection history table.
- **Settings & Backup**: Browser Local Storage inspector (`sgms_customers`, `sgms_collections`), CSV exports (Collections & Customers), full JSON Backup & validated Restore, and Clear All Data confirmation.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Storage Keys

- `sgms_customers`: Registered customer records
- `sgms_collections`: Daily collection records (unique per `customerId` + `date`)

The application starts cleanly with empty lists and no dummy data.
