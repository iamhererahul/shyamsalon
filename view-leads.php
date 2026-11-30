<?php
/**
 * ShyAm's Salon & Academy - Leads Manager & Viewer
 * Allows viewing all captured leads and downloading them as CSV / Excel
 */

$csvFile = __DIR__ . '/leads.csv';
$leads = [];

// Handle CSV Download Request
if (isset($_GET['download']) && $_GET['download'] === 'csv') {
    if (file_exists($csvFile)) {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="leads_' . date('Y-m-d') . '.csv"');
        readfile($csvFile);
        exit;
    } else {
        die('No leads found yet.');
    }
}

// Read leads from leads.csv if exists
if (file_exists($csvFile)) {
    if (($handle = fopen($csvFile, 'r')) !== false) {
        $header = fgetcsv($handle);
        while (($row = fgetcsv($handle)) !== false) {
            if (count($row) >= 4) {
                $leads[] = [
                    'timestamp' => $row[0] ?? '',
                    'name'      => $row[1] ?? '',
                    'phone'     => $row[2] ?? '',
                    'email'     => $row[3] ?? '',
                    'ip'        => $row[4] ?? 'N/A'
                ];
            }
        }
        fclose($handle);
    }
    // Reverse to show latest first
    $leads = array_reverse($leads);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Captured Leads | The Hair Blueprint Program</title>
  <link rel="icon" type="image/png" href="assets/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=PT+Serif:wght@400;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-dark: #0a0a0a;
      --card-dark: #121212;
      --gold-primary: #ffb433;
      --gold-light: #ffd999;
      --text-white: #fafafa;
      --text-muted: #a0a0a0;
      --border-color: rgba(255, 255, 255, 0.1);
      --font-sans: 'Inter', sans-serif;
      --font-serif: 'PT Serif', serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg-dark);
      color: var(--text-white);
      font-family: var(--font-sans);
      padding: 40px 24px;
      min-height: 100vh;
    }

    .container {
      max-width: 1100px;
      margin: 0 auto;
    }

    .top-nav {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 36px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border-color);
    }

    .nav-brand {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .nav-brand img {
      width: 140px;
      height: auto;
    }

    .nav-links a {
      color: var(--gold-primary);
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      transition: color 0.2s;
    }

    .nav-links a:hover {
      color: var(--gold-light);
      text-decoration: underline;
    }

    .header-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 20px;
      margin-bottom: 32px;
    }

    .header-title h1 {
      font-family: var(--font-serif);
      font-size: 32px;
      margin-bottom: 6px;
    }

    .header-title p {
      color: var(--text-muted);
      font-size: 14px;
    }

    .actions-bar {
      display: flex;
      gap: 12px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: none;
      transition: all 0.2s ease;
    }

    .btn-gold {
      background: linear-gradient(119deg, var(--gold-primary), var(--gold-light));
      color: #000;
      box-shadow: 0 4px 15px rgba(255, 180, 51, 0.3);
    }

    .btn-gold:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(255, 180, 51, 0.45);
    }

    .btn-dark {
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      border: 1px solid var(--border-color);
    }

    .btn-dark:hover {
      background: rgba(255, 255, 255, 0.15);
    }

    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 18px;
      margin-bottom: 32px;
    }

    .stat-card {
      background: var(--card-dark);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 20px;
    }

    .stat-card .label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 6px;
    }

    .stat-card .val {
      font-size: 28px;
      font-weight: 700;
      color: var(--gold-primary);
    }

    .table-card {
      background: var(--card-dark);
      border: 1px solid var(--border-color);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 14px;
    }

    th {
      background: rgba(255, 255, 255, 0.03);
      padding: 14px 18px;
      color: var(--text-muted);
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-bottom: 1px solid var(--border-color);
    }

    td {
      padding: 14px 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      color: #e0e0e0;
    }

    tr:last-child td {
      border-bottom: none;
    }

    tr:hover td {
      background: rgba(255, 255, 255, 0.02);
    }

    .badge-lead {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 20px;
      background: rgba(255, 180, 51, 0.15);
      color: var(--gold-primary);
      font-weight: 600;
      font-size: 12px;
    }

    .empty-state {
      padding: 60px 20px;
      text-align: center;
      color: var(--text-muted);
    }

    .empty-state svg {
      margin-bottom: 16px;
      opacity: 0.4;
    }

    .empty-state h3 {
      font-size: 18px;
      color: #fff;
      margin-bottom: 8px;
    }

    .csv-path-info {
      margin-top: 24px;
      padding: 16px 20px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px dashed var(--border-color);
      border-radius: 10px;
      font-size: 13px;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .csv-path-info code {
      background: rgba(255, 180, 51, 0.1);
      color: var(--gold-primary);
      padding: 3px 8px;
      border-radius: 4px;
      font-family: monospace;
    }
  </style>
</head>
<body>

  <div class="container">
    
    <!-- Top Navigation -->
    <div class="top-nav">
      <div class="nav-brand">
        <a href="index.html">
          <img src="assets/logo_top.png" alt="ShyAm's Salon & Academy Logo">
        </a>
      </div>
      <div class="nav-links">
        <a href="index.html">&larr; Back to Landing Page</a>
      </div>
    </div>

    <!-- Header Section -->
    <div class="header-section">
      <div class="header-title">
        <h1>Captured Leads Dashboard</h1>
        <p>Real-time log of visitors who opted in to unlock the Hair Blueprint presentation.</p>
      </div>

      <div class="actions-bar">
        <a href="?download=csv" class="btn btn-gold">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Download CSV
        </a>
        <button type="button" class="btn btn-dark" onclick="syncBrowserLeads()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
          Sync Browser Leads
        </button>
      </div>
    </div>

    <!-- Stats Row -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="label">Total Leads (Server CSV)</div>
        <div class="val"><?php echo count($leads); ?></div>
      </div>
      <div class="stat-card">
        <div class="label">Storage Location</div>
        <div class="val" style="font-size: 18px; color: #fff;">leads.csv</div>
      </div>
      <div class="stat-card">
        <div class="label">Status</div>
        <div class="val" style="font-size: 18px; color: #00e567;">● Active</div>
      </div>
    </div>

    <!-- Leads Table -->
    <div class="table-card">
      <table id="leads-table">
        <thead>
          <tr>
            <th>Date &amp; Time</th>
            <th>Name</th>
            <th>WhatsApp / Phone</th>
            <th>Email</th>
            <th>Source / IP</th>
          </tr>
        </thead>
        <tbody id="leads-body">
          <?php if (empty($leads)): ?>
            <tr id="empty-row">
              <td colspan="5">
                <div class="empty-state">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                  <h3>No Leads in Server CSV Yet</h3>
                  <p>When visitors fill in their name, number, and email on the landing page, they will appear here automatically.</p>
                </div>
              </td>
            </tr>
          <?php else: ?>
            <?php foreach ($leads as $lead): ?>
              <tr>
                <td><?php echo htmlspecialchars($lead['timestamp']); ?></td>
                <td><strong style="color: #fff;"><?php echo htmlspecialchars($lead['name']); ?></strong></td>
                <td>
                  <a href="tel:<?php echo htmlspecialchars($lead['phone']); ?>" style="color: var(--gold-primary); text-decoration: none;">
                    <?php echo htmlspecialchars($lead['phone']); ?>
                  </a>
                </td>
                <td>
                  <a href="mailto:<?php echo htmlspecialchars($lead['email']); ?>" style="color: #e0e0e0; text-decoration: none;">
                    <?php echo htmlspecialchars($lead['email']); ?>
                  </a>
                </td>
                <td><span class="badge-lead"><?php echo htmlspecialchars($lead['ip']); ?></span></td>
              </tr>
            <?php endforeach; ?>
          <?php endif; ?>
        </tbody>
      </table>
    </div>

    <!-- File info banner -->
    <div class="csv-path-info">
      <div>
        <strong>File Path on Disk:</strong>
        <code>d:\server\htdocs\wurkifystartup\airevolution\leads.csv</code>
      </div>
      <div>
        You can also open this CSV directly in <strong>Microsoft Excel</strong> or <strong>Google Sheets</strong>.
      </div>
    </div>

  </div>

  <script>
    // Reads leads stored in browser localStorage and merges them into the table
    function syncBrowserLeads() {
      const localLeads = JSON.parse(localStorage.getItem('airevolution_leads') || '[]');
      if (localLeads.length === 0) {
        alert('No leads stored in this browser session yet. Submit the form on the landing page to generate test leads!');
        return;
      }

      const tbody = document.getElementById('leads-body');
      const emptyRow = document.getElementById('empty-row');
      if (emptyRow) emptyRow.remove();

      // Show alert with count
      alert(`Found ${localLeads.length} lead(s) stored in browser localStorage. Displaying them in the table now!`);

      localLeads.reverse().forEach(lead => {
        const tr = document.createElement('tr');
        tr.style.background = 'rgba(255, 180, 51, 0.05)';
        tr.innerHTML = `
          <td>${new Date(lead.timestamp).toLocaleString()}</td>
          <td><strong style="color: #fff;">${lead.name}</strong></td>
          <td><a href="tel:${lead.phone}" style="color: var(--gold-primary); text-decoration: none;">${lead.phone}</a></td>
          <td><a href="mailto:${lead.email}" style="color: #e0e0e0; text-decoration: none;">${lead.email}</a></td>
          <td><span class="badge-lead">Browser Storage</span></td>
        `;
        tbody.prepend(tr);
      });
    }

    // Auto check if running without PHP server (file://) and show browser leads automatically
    if (location.protocol === 'file:') {
      const localLeads = JSON.parse(localStorage.getItem('airevolution_leads') || '[]');
      if (localLeads.length > 0) {
        syncBrowserLeads();
      }
    }
  </script>

</body>
</html>
