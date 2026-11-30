<?php
/**
 * ShyAm's Salon & Academy - Lead Capture API Endpoint
 * Stores submitted leads to leads.csv and returns JSON response
 */

header('Content-Type: application/json; charset=utf-8');

// Allow local requests
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// Get input data (JSON or POST form)
$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

if (!$data) {
    $data = $_POST;
}

$name = isset($data['name']) ? trim(strip_tags($data['name'])) : '';
$phone = isset($data['phone']) ? trim(strip_tags($data['phone'])) : '';
$email = isset($data['email']) ? trim(filter_var($data['email'], FILTER_SANITIZE_EMAIL)) : '';
$timestamp = date('Y-m-d H:i:s');
$ip = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';

if (empty($name) || empty($phone) || empty($email)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Name, phone, and email are required fields.'
    ]);
    exit;
}

// Append to leads.csv
$csvFile = __DIR__ . '/leads.csv';
$isNewFile = !file_exists($csvFile);

$fp = fopen($csvFile, 'a');
if ($fp) {
    if ($isNewFile) {
        // Write header
        fputcsv($fp, ['Timestamp', 'Full Name', 'Phone / WhatsApp', 'Email', 'IP Address']);
    }
    fputcsv($fp, [$timestamp, $name, $phone, $email, $ip]);
    fclose($fp);
}

echo json_encode([
    'success' => true,
    'message' => 'Lead captured successfully!',
    'lead' => [
        'name' => $name,
        'phone' => $phone,
        'email' => $email,
        'timestamp' => $timestamp
    ]
]);
