import { useEffect, useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  ShoppingBag,
  CreditCard,
  Wallet,
  Landmark,
  Package,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { toast } from 'sonner';
import { StatCard } from '../../components/dashboard/StatCard';
import { dashboardApi, type DashboardStats } from '../../services/api';
import { formatCurrency } from '../../utils/format';
import { useAuth } from '../../hooks/useAuth';

export function DashboardHomePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await dashboardApi.getStats();
      setStats(data);
    } catch {
      toast.error('Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  const chartData = stats?.charts.labels.map((label: string, i: number) => ({
    name: label,
    sales: stats.charts.sales[i],
    purchases: stats.charts.purchases[i],
    expenses: stats.charts.expenses[i],
    profit: stats.charts.profit[i],
  })) ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Welcome, {user?.displayName ?? 'Admin'}!
        </h1>
        <p className="text-slate-500">Accounting Dashboard Overview</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Today's Sales" value={formatCurrency(stats?.todaySales ?? 0)} icon={DollarSign} color="brand" />
        <StatCard title="Monthly Sales" value={formatCurrency(stats?.monthlySales ?? 0)} icon={TrendingUp} color="green" />
        <StatCard title="Purchases" value={formatCurrency(stats?.monthlyPurchases ?? 0)} icon={ShoppingBag} color="purple" />
        <StatCard title="Total Expenses" value={formatCurrency(stats?.totalExpenses ?? 0)} icon={CreditCard} color="red" />
        <StatCard title="Total Profit" value={formatCurrency(stats?.totalProfit ?? 0)} icon={ArrowUpRight} color="green" />
        <StatCard title="Receivables" value={formatCurrency(stats?.outstandingReceivables ?? 0)} icon={ArrowUpRight} color="amber" />
        <StatCard title="Payables" value={formatCurrency(stats?.outstandingPayables ?? 0)} icon={ArrowDownRight} color="red" />
        <StatCard title="Cash Balance" value={formatCurrency(stats?.cashBalance ?? 0)} icon={Wallet} color="cyan" />
        <StatCard title="Bank Balance" value={formatCurrency(stats?.bankBalance ?? 0)} icon={Landmark} color="brand" />
        <StatCard title="Inventory Value" value={formatCurrency(stats?.inventoryValue ?? 0)} icon={Package} color="purple" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">Monthly Sales & Purchases</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="sales" fill="#3b82f6" name="Sales" radius={[4, 4, 0, 0]} />
              <Bar dataKey="purchases" fill="#8b5cf6" name="Purchases" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">Expenses & Profit Trend</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="expenses" stroke="#ef4444" name="Expenses" strokeWidth={2} />
              <Line type="monotone" dataKey="profit" stroke="#10b981" name="Profit" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
