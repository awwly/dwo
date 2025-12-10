"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as ReTooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";

type CategoryData = {
  category: string;
  total: number;
};

type ProductData = {
  product: string;
  total: number;
};

type ProductCountData = {
  product: string;
  count: number;
};

type SupplierData = {
  supplier: string;
  total: number;
};

type MonthAmountData = {
  month: string;
  total: number;
};

type MonthQtyData = {
  month: string;
  totalQuantity: number;
};

type SupplierRankData = {
  supplier: string;
  totalTransaction: number;
};

type ProductQtyData = {
  product: string;
  qty: number;
};

type MonthlySalesData = {
  period: string;
  total: number;
};

type Tab = "sales" | "purchase" | "mondrian";

const COLORS = [
  "#4f46e5",
  "#22c55e",
  "#f97316",
  "#0ea5e9",
  "#e11d48",
  "#a855f7",
  "#84cc16",
  "#facc15",
];

export default function DashboardPage() {
  const router = useRouter(); // <-- router yang benar dipakai di sini
  const [activeTab, setActiveTab] = useState<Tab>("sales");

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-slate-50 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-700">
          <h1 className="text-xl font-bold">Sales Dashboard</h1>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-2">
          <SidebarItem
            label="Sales"
            active={activeTab === "sales"}
            onClick={() => setActiveTab("sales")}
          />
          <SidebarItem
            label="Purchase"
            active={activeTab === "purchase"}
            onClick={() => setActiveTab("purchase")}
          />
          <SidebarItem
            label="Mondrian"
            active={activeTab === "mondrian"}
            onClick={() => setActiveTab("mondrian")}
          />
        </nav>

        <div className="p-4 border-t border-slate-700">
          <button
            className="w-full border border-slate-500 rounded-xl py-2 text-sm hover:bg-slate-800"
            onClick={() => router.push("/login")} // <-- balik ke halaman login
          >
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6">
        {activeTab === "sales" && <SalesTab />}
        {activeTab === "purchase" && <PurchaseTab />}
        {activeTab === "mondrian" && (
          <div className="text-gray-600">
            <h2 className="text-xl font-semibold mb-2">Mondrian</h2>
            <p>Di sini bisa ditaruh iframe / link ke Mondrian dashboard.</p>
          </div>
        )}
      </main>
    </div>
  );
}

function SidebarItem({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
        active
          ? "bg-slate-700 text-white"
          : "text-slate-300 hover:bg-slate-800 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

/* ---------- SALES TAB (DASHBOARD STYLE) ---------- */

function SalesTab() {
  const [byCategory, setByCategory] = useState<CategoryData[]>([]);
  const [topProductsAmount, setTopProductsAmount] = useState<ProductData[]>([]);
  const [topProductsCount, setTopProductsCount] = useState<ProductCountData[]>(
    []
  );
  const [summary, setSummary] = useState<{
    totalCustomer: number;
    totalSales: number;
    totalQuantity: number;
    uniqueProducts: number;
  } | null>(null);

  const [monthlyTrend, setMonthlyTrend] = useState<MonthlySalesData[]>([]); // <-- NEW
  const [loadingMonthly, setLoadingMonthly] = useState(true);               // <-- NEW
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingAmount, setLoadingAmount] = useState(true);
  const [loadingCount, setLoadingCount] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

   useEffect(() => {
    async function fetchMonthlyTrend() {
      setLoadingMonthly(true);
      try {
        const res = await fetch("http://localhost:5000/api/sales/monthly-trend");
        const data = await res.json();
        console.log("monthly-trend data:", data);

        setMonthlyTrend(
          data.map((d: any) => ({
            period: String(d.period),
            total: Number(d.total ?? d.total_sales ?? 0),
          }))
        );
      } catch (err) {
        console.error("Error fetch monthly-trend:", err);
      } finally {
        setLoadingMonthly(false);
      }
    }

    fetchMonthlyTrend();
  }, []);

  // Ambil summary (4 kartu atas)
  useEffect(() => {
    async function fetchSummary() {
      setLoadingSummary(true);
      try {
        const res = await fetch("http://localhost:5000/api/sales/summary");
        const data = await res.json();
        setSummary({
          totalCustomer: Number(data.totalCustomer || 0),
          totalSales: Number(data.totalSales || 0),
          totalQuantity: Number(data.totalQuantity || 0),
          uniqueProducts: Number(data.uniqueProducts || 0),
        });
      } catch (err) {
        console.error("Error fetch summary:", err);
      } finally {
        setLoadingSummary(false);
      }
    }
    fetchSummary();
  }, []);

  // Donut: Sales by Territory
  useEffect(() => {
    async function fetchCategories() {
      setLoadingCategories(true);
      try {
        const res = await fetch("http://localhost:5000/api/sales/by-category");
        const data = await res.json();
        setByCategory(
          data.map((d: any) => ({
            category: String(d.category),
            total: Number(d.total),
          }))
        );
      } catch (err) {
        console.error("Error fetch by-category:", err);
      } finally {
        setLoadingCategories(false);
      }
    }

    fetchCategories();
  }, []);

  // Product Sales (Top 10 by amount) – bisa difilter Territory
  useEffect(() => {
    async function fetchProductsAmount() {
      setLoadingAmount(true);
      try {
        let url = "http://localhost:5000/api/sales/top-products";
        if (selectedCategory) {
          url += `?category=${encodeURIComponent(selectedCategory)}`;
        }
        const res = await fetch(url);
        const data = await res.json();
        setTopProductsAmount(
          data.map((d: any) => ({
            product: String(d.product),
            total: Number(d.total),
          }))
        );
      } catch (err) {
        console.error("Error fetch top-products amount:", err);
      } finally {
        setLoadingAmount(false);
      }
    }

    fetchProductsAmount();
  }, [selectedCategory]);

  // Top Product by count
  useEffect(() => {
    async function fetchProductsCount() {
      setLoadingCount(true);
      try {
        const res = await fetch(
          "http://localhost:5000/api/sales/top-products-count"
        );
        const data = await res.json();
        setTopProductsCount(
          data.map((d: any) => ({
            product: String(d.product),
            count: Number(d.count),
          }))
        );
      } catch (err) {
        console.error("Error fetch top-products count:", err);
      } finally {
        setLoadingCount(false);
      }
    }

    fetchProductsCount();
  }, []);

  const handleSliceClick = (data: any) => {
    const cat = String(data.name ?? data.payload?.category);
    setSelectedCategory(cat);
  };

  const fmt = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  });

  return (
    <div className="-m-6 p-6 min-h-[calc(100vh-3rem)] bg-slate-900 text-slate-100 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Sales</h2>
        <span className="text-xs text-slate-400">
          Dashboard • Northwind / AdventureWorks style
        </span>
      </div>

            {/* Metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Customer"
          value={
            loadingSummary || !summary
              ? "..."
              : summary.totalCustomer.toString()
          }
        />
        <MetricCard
          title="Total Sales"
          value={
            loadingSummary || !summary ? "..." : fmt.format(summary.totalSales)
          }
        />
        <MetricCard
          title="Total Quantity"
          value={
            loadingSummary || !summary
              ? "..."
              : summary.totalQuantity.toString()
          }
        />
        <MetricCard
          title="Unique Product Sold"
          value={
            loadingSummary || !summary
              ? "..."
              : summary.uniqueProducts.toString()
          }
        />
      </div>


      {/* Monthly Sales Trend */}
      <div className="bg-slate-800 rounded-2xl shadow p-4 h-[360px] flex flex-col">
        <h3 className="font-semibold mb-1">Monthly Sales Trend</h3>
        <p className="text-xs text-slate-400 mb-2">
          Total penjualan (TotalAmount) per bulan.
        </p>

        {loadingMonthly ? (
          <div className="p-4 text-sm text-slate-300">Loading...</div>
        ) : (
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="period"
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <ReTooltip
                  contentStyle={{
                    backgroundColor: "#020617",
                    borderColor: "#1f2937",
                  }}
                  labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#22c55e"
                  fill="#22c55e"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Middle: Donut + Product Sales */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Donut */}
        <div className="bg-slate-800 rounded-2xl shadow p-4 h-[420px] flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold">Sales Distribution by Territory</h3>
            {selectedCategory && (
              <button
                className="text-xs text-sky-400 hover:underline"
                onClick={() => setSelectedCategory(null)}
              >
                Clear filter
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 mb-2">
            Klik slice untuk filter Product Sales berdasarkan Territory.
          </p>

          {loadingCategories ? (
            <div className="p-4 text-sm text-slate-300">Loading...</div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byCategory}
                    dataKey="total"
                    nameKey="category"
                    innerRadius={90}
                    outerRadius={130}
                    paddingAngle={2}
                    onClick={handleSliceClick}
                  >
                    {byCategory.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "#020617",
                      borderColor: "#1f2937",
                    }}
                    labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                    itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Product Sales (by amount) */}
        <div className="bg-slate-800 rounded-2xl shadow p-4 h-[420px] flex flex-col">
          <h3 className="font-semibold mb-1">
            {selectedCategory
              ? `Product Sales (Territory ${selectedCategory})`
              : "Product Sales (Top 10)"}
          </h3>
          <p className="text-xs text-slate-400 mb-2">
            Diurutkan berdasarkan total penjualan (TotalAmount).
          </p>

          {loadingAmount ? (
            <div className="p-4 text-sm text-slate-300">Loading...</div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topProductsAmount}
                  margin={{ top: 10, right: 20, left: 0, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis
                    dataKey="product"
                    angle={-45}
                    textAnchor="end"
                    interval={0}
                    height={70}
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                  />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "#020617",
                      borderColor: "#1f2937",
                    }}
                    labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                    itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  />
                  <Bar dataKey="total">
                    {topProductsAmount.map((entry, index) => (
                      <Cell
                        key={`bar-amt-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Top Product by count */}
      <div className="bg-slate-800 rounded-2xl shadow p-4 h-[360px] flex flex-col">
        <h3 className="font-semibold mb-1">Top Product</h3>
        <p className="text-xs text-slate-400 mb-2">
          Berdasarkan jumlah transaksi (count) per ProductID.
        </p>

        {loadingCount ? (
          <div className="p-4 text-sm text-slate-300">Loading...</div>
        ) : (
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProductsCount}
                margin={{ top: 10, right: 20, left: 40, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="product"
                  angle={-45}
                  textAnchor="end"
                  interval={0}
                  height={70}
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <ReTooltip
                  contentStyle={{
                    backgroundColor: "#020617",
                    borderColor: "#1f2937",
                  }}
                  labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                />
                <Bar dataKey="count">
                  {topProductsCount.map((entry, index) => (
                    <Cell
                      key={`bar-count-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- PURCHASE TAB (DASHBOARD STYLE) ---------- */

function PurchaseTab() {
  const [summary, setSummary] = useState<{
    totalPurchase: number;
    totalTransaction: number;
    totalItems: number;
    totalSuppliers: number;
  } | null>(null);

  const [amountByMonth, setAmountByMonth] = useState<MonthAmountData[]>([]);
  const [qtyByMonth, setQtyByMonth] = useState<MonthQtyData[]>([]);
  const [bySupplier, setBySupplier] = useState<SupplierData[]>([]);
  const [supplierRanking, setSupplierRanking] = useState<SupplierRankData[]>(
    []
  );
  const [mostProducts, setMostProducts] = useState<ProductQtyData[]>([]);

  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingAmountMonth, setLoadingAmountMonth] = useState(true);
  const [loadingQtyMonth, setLoadingQtyMonth] = useState(true);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [loadingSupplierRanking, setLoadingSupplierRanking] = useState(true);
  const [loadingMostProducts, setLoadingMostProducts] = useState(true);

  const compact = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

  // SUMMARY
  useEffect(() => {
    async function fetchSummary() {
      setLoadingSummary(true);
      try {
        const res = await fetch("http://localhost:5000/api/purchase/summary");
        const data = await res.json();
        setSummary({
          totalPurchase: Number(data.totalPurchase || 0),
          totalTransaction: Number(data.totalTransaction || 0),
          totalItems: Number(data.totalItems || 0),
          totalSuppliers: Number(data.totalSuppliers || 0),
        });
      } catch (err) {
        console.error("Error fetch purchase summary:", err);
      } finally {
        setLoadingSummary(false);
      }
    }
    fetchSummary();
  }, []);

  // Purchase Amount per Month
  useEffect(() => {
    async function fetchAmount() {
      setLoadingAmountMonth(true);
      try {
        const res = await fetch(
          "http://localhost:5000/api/purchase/amount-by-month"
        );
        const data = await res.json();
        setAmountByMonth(
          data.map((d: any) => ({
            month: String(d.month),
            total: Number(d.total),
          }))
        );
      } catch (err) {
        console.error("Error fetch amount-by-month:", err);
      } finally {
        setLoadingAmountMonth(false);
      }
    }
    fetchAmount();
  }, []);

  // Quantity Purchased Over Time
  useEffect(() => {
    async function fetchQty() {
      setLoadingQtyMonth(true);
      try {
        const res = await fetch(
          "http://localhost:5000/api/purchase/qty-by-month"
        );
        const data = await res.json();
        setQtyByMonth(
          data.map((d: any) => ({
            month: String(d.month),
            totalQuantity: Number(d.totalQuantity),
          }))
        );
      } catch (err) {
        console.error("Error fetch qty-by-month:", err);
      } finally {
        setLoadingQtyMonth(false);
      }
    }
    fetchQty();
  }, []);

  // Purchase Contribution by Supplier (donut)
  useEffect(() => {
    async function fetchSuppliers() {
      setLoadingSuppliers(true);
      try {
        const res = await fetch(
          "http://localhost:5000/api/purchase/by-supplier"
        );
        const data = await res.json();
        setBySupplier(
          data.map((d: any) => ({
            supplier: String(d.supplier),
            total: Number(d.total),
          }))
        );
      } catch (err) {
        console.error("Error fetch by-supplier:", err);
      } finally {
        setLoadingSuppliers(false);
      }
    }
    fetchSuppliers();
  }, []);

  // Supplier Ranking by Number of Transactions
  useEffect(() => {
    async function fetchRanking() {
      setLoadingSupplierRanking(true);
      try {
        const res = await fetch(
          "http://localhost:5000/api/purchase/supplier-ranking"
        );
        const data = await res.json();
        setSupplierRanking(
          data.map((d: any) => ({
            supplier: String(d.supplier),
            totalTransaction: Number(d.totalTransaction),
          }))
        );
      } catch (err) {
        console.error("Error fetch supplier-ranking:", err);
      } finally {
        setLoadingSupplierRanking(false);
      }
    }
    fetchRanking();
  }, []);

  // Most Purchased Products (qty)
  useEffect(() => {
    async function fetchMostProducts() {
      setLoadingMostProducts(true);
      try {
        const res = await fetch(
          "http://localhost:5000/api/purchase/most-products"
        );
        const data = await res.json();
        setMostProducts(
          data.map((d: any) => ({
            product: String(d.product),
            qty: Number(d.qty),
          }))
        );
      } catch (err) {
        console.error("Error fetch most-products:", err);
      } finally {
        setLoadingMostProducts(false);
      }
    }
    fetchMostProducts();
  }, []);

  return (
    <div className="-m-6 p-6 min-h-[calc(100vh-3rem)] bg-slate-900 text-slate-100 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Purchase</h2>
      </div>

      {/* TOP METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Purchase"
          value={
            loadingSummary || !summary
              ? "..."
              : compact.format(summary.totalPurchase)
          }
        />
        <MetricCard
          title="Total Transaction"
          value={
            loadingSummary || !summary
              ? "..."
              : fmt.format(summary.totalTransaction)
          }
        />
        <MetricCard
          title="Total Items Purchased"
          value={
            loadingSummary || !summary ? "..." : fmt.format(summary.totalItems)
          }
        />
        <MetricCard
          title="Total Suppliers"
          value={
            loadingSummary || !summary
              ? "..."
              : fmt.format(summary.totalSuppliers)
          }
        />
      </div>

      {/* PURCHASE AMOUNT PER MONTH */}
      <div className="bg-slate-800 rounded-2xl shadow p-4 h-[360px] flex flex-col">
        <h3 className="font-semibold mb-1">Purchase Amount per Month</h3>
        <p className="text-xs text-slate-400 mb-2">
          Total nilai pembelian (TotalAmount) per bulan.
        </p>
        {loadingAmountMonth ? (
          <div className="p-4 text-sm text-slate-300">Loading...</div>
        ) : (
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={amountByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <ReTooltip
                  contentStyle={{
                    backgroundColor: "#020617",
                    borderColor: "#1f2937",
                  }}
                  labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* MIDDLE ROW: Donut + Most Purchased Products */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Donut + legend sederhana */}
        <div className="bg-slate-800 rounded-2xl shadow p-4 h-[420px] flex flex-col">
          <h3 className="font-semibold mb-1">Purchase Contribution by Supplier</h3>
          <p className="text-xs text-slate-400 mb-2">
            Kontribusi nilai pembelian (TotalAmount) per supplier.
          </p>

          {loadingSuppliers ? (
            <div className="p-4 text-sm text-slate-300">Loading...</div>
          ) : (
            <div className="flex-1 flex">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={bySupplier}
                      dataKey="total"
                      nameKey="supplier"
                      innerRadius={80}
                      outerRadius={120}
                    >
                      {bySupplier.map((entry, index) => (
                        <Cell
                          key={`cell-sup-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <ReTooltip
                      contentStyle={{
                        backgroundColor: "#020617",
                        borderColor: "#1f2937",
                      }}
                      labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                      itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* simple legend di kanan */}
              <div className="w-40 overflow-y-auto text-xs pl-4 space-y-1">
                {bySupplier.slice(0, 12).map((s, i) => (
                  <div key={s.supplier} className="flex items-center gap-2">
                    <span
                      className="inline-block w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: COLORS[i % COLORS.length],
                      }}
                    />
                    <span className="truncate">{s.supplier}</span>
                  </div>
                ))}
                {bySupplier.length > 12 && (
                  <div className="text-slate-400 mt-1">
                    + {bySupplier.length - 12} more
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Most Purchased Products (qty) */}
        <div className="bg-slate-800 rounded-2xl shadow p-4 h-[420px] flex flex-col">
          <h3 className="font-semibold mb-1">Most Purchased Products</h3>
          <p className="text-xs text-slate-400 mb-2">
            Berdasarkan total quantity yang dibeli.
          </p>

          {loadingMostProducts ? (
            <div className="p-4 text-sm text-slate-300">Loading...</div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={mostProducts}
                  margin={{ top: 10, right: 20, left: 0, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis
                    dataKey="product"
                    angle={-45}
                    textAnchor="end"
                    interval={0}
                    height={70}
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                  />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "#020617",
                      borderColor: "#1f2937",
                    }}
                    labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                    itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  />
                  <Bar dataKey="qty">
                    {mostProducts.map((entry, index) => (
                      <Cell
                        key={`bar-prod-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ROW: Supplier ranking + Quantity over time */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Supplier Ranking */}
        <div className="bg-slate-800 rounded-2xl shadow p-4 h-[360px] flex flex-col">
          <h3 className="font-semibold mb-1">
            Supplier Ranking by Number of Transactions
          </h3>
          <p className="text-xs text-slate-400 mb-2">
            Berdasarkan jumlah transaksi (count) per supplier.
          </p>

          {loadingSupplierRanking ? (
            <div className="p-4 text-sm text-slate-300">Loading...</div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={supplierRanking}
                  margin={{ top: 10, right: 20, left: 0, bottom: 80 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis
                    dataKey="supplier"
                    angle={-45}
                    textAnchor="end"
                    interval={0}
                    height={80}
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                  />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "#020617",
                      borderColor: "#1f2937",
                    }}
                    labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                    itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  />
                  <Bar dataKey="totalTransaction">
                    {supplierRanking.map((entry, index) => (
                      <Cell
                        key={`bar-rank-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Quantity Purchased Over Time */}
        <div className="bg-slate-800 rounded-2xl shadow p-4 h-[360px] flex flex-col">
          <h3 className="font-semibold mb-1">
            Quantity Purchased Over Time
          </h3>
          <p className="text-xs text-slate-400 mb-2">
            Total quantity pembelian per bulan.
          </p>

          {loadingQtyMonth ? (
            <div className="p-4 text-sm text-slate-300">Loading...</div>
          ) : (
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={qtyByMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                  />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} />
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "#020617",
                      borderColor: "#1f2937",
                    }}
                    labelStyle={{ color: "#e5e7eb", fontSize: 12 }}
                    itemStyle={{ color: "#e5e7eb", fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalQuantity"
                    stroke="#38bdf8"
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- COMPONENT: METRIC CARD ---------- */

function MetricCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-slate-800 rounded-2xl shadow px-4 py-3">
      <div className="text-xs text-slate-400 mb-1">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
