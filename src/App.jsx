import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import DailyCollection from './pages/DailyCollection';
import CollectionHistory from './pages/CollectionHistory';
import DateWiseAnalysis from './pages/DateWiseAnalysis';
import CustomerWiseAnalysis from './pages/CustomerWiseAnalysis';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="daily-collection" element={<DailyCollection />} />
        <Route path="collection-history" element={<CollectionHistory />} />
        <Route path="date-analysis" element={<DateWiseAnalysis />} />
        <Route path="customer-analysis" element={<CustomerWiseAnalysis />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
