const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
app.use(cors());
app.use(express.json());

// KONFIGURASI DATABASE - sesuaikan dengan MySQL kamu
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',          // ganti kalau username beda
  password: '',          // isi kalau MySQL pakai password
  database: 'warehouse_aw' // ganti sesuai nama database kamu
});

// TEST KONEKSI KE MYSQL
db.connect((err) => {
  if (err) {
    console.error('Gagal konek MySQL:', err);
  } else {
    console.log('Berhasil konek ke MySQL');
  }
});

// ENDPOINT: ambil 50 data customer
app.get('/api/customers', (req, res) => {
  const sql = 'SELECT * FROM customer LIMIT 50'; // pastikan tabelnya 'customer'
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query:', err);
      return res.status(500).json({ message: 'Error ambil data' });
    }
    res.json(results);
  });
});

// LOGIN: cek username & password
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username dan password wajib diisi' });
  }

  const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
  db.query(sql, [username, password], (err, results) => {
    if (err) {
      console.error('Error query login:', err);
      return res.status(500).json({ message: 'Terjadi kesalahan server' });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: 'Username atau password salah' });
    }

    const user = results[0];
    res.json({
      message: 'Login berhasil',
      user: {
        id: user.id,
        username: user.username
      }
    });
  });
});


// =======================
//  SALES ENDPOINTS BARU
// =======================

// Donut chart: agregasi per TerritoryID
app.get('/api/sales/by-category', (req, res) => {
  const sql = `
    SELECT 
      TerritoryID AS category,
      SUM(TotalAmount) AS total
    FROM sales
    GROUP BY TerritoryID
    ORDER BY total DESC
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query by-category:', err);
      return res.status(500).json({ message: 'Error ambil data sales by category' });
    }
    res.json(results);
  });
});

// Bar chart: top 10 ProductID berdasarkan TotalAmount
// Bar chart: top 10 ProductID berdasarkan TotalAmount
// Bisa difilter pakai ?category=TerritoryID
app.get('/api/sales/top-products', (req, res) => {
  const { category } = req.query; // misal: 9, 8, dll

  let sql = `
    SELECT 
      ProductID AS product,
      SUM(TotalAmount) AS total
    FROM sales
  `;
  const params = [];

  if (category) {
    sql += ' WHERE TerritoryID = ?';
    params.push(category);
  }

  sql += `
    GROUP BY ProductID
    ORDER BY total DESC
    LIMIT 10
  `;

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('Error query top-products:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data top products' });
    }
    res.json(results);
  });
});

// PURCHASE: total purchase per Vendor (untuk donut)
app.get('/api/purchase/by-supplier', (req, res) => {
  const sql = `
    SELECT 
      VendorID AS supplier,
      SUM(TotalAmount) AS total
    FROM purchase              -- GANTI 'purchase' kalau nama tabel kamu beda
    GROUP BY VendorID
    ORDER BY total DESC
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query purchase by-supplier:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data purchase by supplier' });
    }
    res.json(results);
  });
});

// PURCHASE: top 10 products by purchase (bisa difilter per vendor)
app.get('/api/purchase/top-products', (req, res) => {
  const { supplier } = req.query;

  let sql = `
    SELECT 
      ProductID AS product,
      SUM(TotalAmount) AS total
    FROM purchase              -- GANTI 'purchase' kalau nama tabel kamu beda
  `;
  const params = [];

  if (supplier) {
    sql += ' WHERE VendorID = ?';
    params.push(supplier);
  }

  sql += `
    GROUP BY ProductID
    ORDER BY total DESC
    LIMIT 10
  `;

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('Error query purchase top-products:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data purchase top products' });
    }
    res.json(results);
  });
});

// PURCHASE SUMMARY: total purchase, transaksi, item, supplier
app.get('/api/purchase/summary', (req, res) => {
  const sql = `
    SELECT
      SUM(TotalAmount)          AS totalPurchase,
      COUNT(*)                  AS totalTransaction,
      SUM(Quantity)             AS totalItems,
      COUNT(DISTINCT VendorID)  AS totalSuppliers
    FROM purchase
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query purchase summary:', err);
      return res.status(500).json({ message: 'Error ambil summary purchase' });
    }
    res.json(results[0]);
  });
});

// PURCHASE AMOUNT PER MONTH (line chart atas)
app.get('/api/purchase/amount-by-month', (req, res) => {
  const sql = `
    SELECT
      DATE_FORMAT(DateKey, '%b %Y') AS month,
      SUM(TotalAmount)              AS total,
      MIN(DateKey)                  AS first_date
    FROM purchase
    GROUP BY month
    ORDER BY first_date
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query purchase amount-by-month:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data purchase amount per month' });
    }
    // buang first_date
    res.json(results.map(r => ({
      month: r.month,
      total: r.total
    })));
  });
});

// QUANTITY PURCHASED OVER TIME (per month)
app.get('/api/purchase/qty-by-month', (req, res) => {
  const sql = `
    SELECT
      DATE_FORMAT(DateKey, '%b %Y') AS month,
      SUM(Quantity)                 AS totalQuantity,
      MIN(DateKey)                  AS first_date
    FROM purchase
    GROUP BY month
    ORDER BY first_date
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query purchase qty-by-month:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data quantity per month' });
    }
    res.json(results.map(r => ({
      month: r.month,
      totalQuantity: r.totalQuantity
    })));
  });
});

// SUPPLIER RANKING BY NUMBER OF TRANSACTIONS
app.get('/api/purchase/supplier-ranking', (req, res) => {
  const sql = `
    SELECT
      VendorID AS supplier,
      COUNT(*) AS totalTransaction
    FROM purchase
    GROUP BY VendorID
    ORDER BY totalTransaction DESC
    LIMIT 10
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query supplier-ranking:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil supplier ranking' });
    }
    res.json(results);
  });
});

// MOST PURCHASED PRODUCTS (berdasarkan Quantity)
app.get('/api/purchase/most-products', (req, res) => {
  const sql = `
    SELECT
      ProductID    AS product,
      SUM(Quantity) AS qty
    FROM purchase
    GROUP BY ProductID
    ORDER BY qty DESC
    LIMIT 10
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query most-products:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil most purchased products' });
    }
    res.json(results);
  });
});

// RINGKASAN SALES: total customer, total sales, total quantity, unique product
app.get('/api/sales/summary', (req, res) => {
  const sql = `
    SELECT 
      COUNT(DISTINCT CustomerID) AS totalCustomer,
      SUM(TotalAmount)           AS totalSales,
      SUM(Quantity)              AS totalQuantity,
      COUNT(DISTINCT ProductID)  AS uniqueProducts
    FROM sales
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query sales summary:', err);
      return res.status(500).json({ message: 'Error ambil summary sales' });
    }
    res.json(results[0]);
  });
});

// TOP PRODUCT BY COUNT (jumlah transaksi per product)
app.get('/api/sales/top-products-count', (req, res) => {
  const sql = `
    SELECT 
      ProductID AS product,
      COUNT(*)  AS count
    FROM sales
    GROUP BY ProductID
    ORDER BY count DESC
    LIMIT 10
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query top-products-count:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data top products count' });
    }
    res.json(results);
  });
});

// SALES: monthly sales trend (untuk line/area chart)
// SALES: monthly sales trend (TotalAmount per bulan)
app.get('/api/sales/monthly-trend', (req, res) => {
  const sql = `
    SELECT
      CONCAT(YEAR(s.DateKey), '-', LPAD(MONTH(s.DateKey), 2, '0')) AS period,
      SUM(s.TotalAmount) AS total
    FROM sales s
    GROUP BY YEAR(s.DateKey), MONTH(s.DateKey)
    ORDER BY YEAR(s.DateKey), MONTH(s.DateKey)
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error query monthly-trend:', err);
      return res
        .status(500)
        .json({ message: 'Error ambil data monthly sales trend', error: err.message });
    }

    console.log('Monthly trend rows:', results.length);
    res.json(results);
  });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend berjalan di http://localhost:${PORT}`);
});
