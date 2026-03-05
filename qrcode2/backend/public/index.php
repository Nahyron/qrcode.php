<?php

require_once __DIR__ . '/../vendor/autoload.php';

use App\Infrastructure\Persistence\SQLiteCollectedItemRepository;
use App\Infrastructure\Email\PHPMailerEmailSender;
use App\Application\Service\CollectItemService;
use App\Application\Service\ReportService;
use App\Presentation\Controller\CollectController;

// Simple .env Loader
if (file_exists(__DIR__ . '/../.env')) {
    $lines = file(__DIR__ . '/../.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0)
            continue;
        list($name, $value) = explode('=', $line, 2);
        $name = trim($name);
        $value = trim($value);
        if (!array_key_exists($name, $_SERVER) && !array_key_exists($name, $_ENV)) {
            putenv(sprintf('%s=%s', $name, $value));
            $_ENV[$name] = $value;
            $_SERVER[$name] = $value;
        }
    }
}

// Simple Router
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = str_replace('/backend/public/index.php', '', $path);
$path = rtrim($path, '/');

// Setup DI (Manual for this structure)
$repository = new SQLiteCollectedItemRepository();
$emailSender = new PHPMailerEmailSender();
$collectService = new CollectItemService($repository);
$reportService = new ReportService($repository, $emailSender);
$controller = new CollectController($repository, $collectService, $reportService);

// Handle CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($method === 'OPTIONS') {
    exit;
}

// Routes
try {
    if ($path === '/items' && $method === 'GET') {
        $controller->listItems();
    }
    elseif ($path === '/items' && $method === 'POST') {
        $controller->collectItem();
    }
    elseif ($path === '/items' && $method === 'DELETE') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (isset($data['code']) && !empty($data['code'])) {
            $controller->deleteItem($data['code']);
        } else {
            $controller->clearAll();
        }
    }
    elseif ($path === '/report' && $method === 'POST') {
        $controller->sendReport();
    }
    else {
        http_response_code(404);
        echo json_encode(['error' => 'Rota não encontrada (' . $path . ')']);
    }
}
catch (\Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Interal Server Error: ' . $e->getMessage()]);
}
