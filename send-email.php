<?php
// === SOFI-SYSTEMS CONTACT FORM (OPRAVENÝ) ===

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Kontrola metody
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// Získání dat
$input = json_decode(file_get_contents('php://input'), true);

// Sanitizace dat
$firstName = trim(filter_var($input['firstName'] ?? '', FILTER_SANITIZE_STRING));
$lastName = trim(filter_var($input['lastName'] ?? '', FILTER_SANITIZE_STRING));
$email = trim(filter_var($input['email'] ?? '', FILTER_SANITIZE_EMAIL));
$phone = trim(filter_var($input['phone'] ?? '', FILTER_SANITIZE_STRING));
$source = filter_var($input['source'] ?? '', FILTER_SANITIZE_STRING);
$message = trim(filter_var($input['message'] ?? '', FILTER_SANITIZE_STRING));
$gdpr = filter_var($input['gdpr'] ?? false, FILTER_VALIDATE_BOOLEAN);

// Validace
$errors = [];

if (empty($firstName) || strlen($firstName) < 2) {
    $errors['firstName'] = 'Jméno musí mít alespoň 2 znaky';
}

if (empty($lastName) || strlen($lastName) < 2) {
    $errors['lastName'] = 'Příjmení musí mít alespoň 2 znaky';
}

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Zadejte platný email';
}

if (empty($phone)) {
    $errors['phone'] = 'Telefon je povinný';
} else {
    $cleanPhone = preg_replace('/[^\d+]/', '', $phone);
    if (!preg_match('/^(\+420)?[0-9]{9}$/', $cleanPhone)) {
        $errors['phone'] = 'Zadejte platný český telefon';
    }
}

$allowedSources = ['socialni-site', 'doporuceni', 'ai', 'google', 'seznam', 'jinde'];
if (empty($source) || !in_array($source, $allowedSources)) {
    $errors['source'] = 'Vyberte platnou možnost';
}

if (empty($message) || strlen($message) < 10) {
    $errors['message'] = 'Zpráva musí mít alespoň 10 znaků';
}

if (!$gdpr) {
    $errors['gdpr'] = 'Musíte souhlasit se zpracováním osobních údajů';
}

// Pokud jsou chyby, vrať je
if (!empty($errors)) {
    echo json_encode([
        'success' => false, 
        'message' => 'Prosím opravte chyby ve formuláři',
        'errors' => $errors
    ]);
    exit;
}

// Příprava emailu
$fullName = $firstName . ' ' . $lastName;
$to = 'info@sofi-systems.cz';  // ← ZMĚŇTE NA VÁŠ EMAIL
$subject = 'Nová zpráva z webu - ' . $fullName;

// Mapování zdrojů
$sourceMap = [
    'socialni-site' => 'Sociální sítě',
    'doporuceni' => 'Doporučení',
    'ai' => 'AI (ChatGPT, Claude...)',
    'google' => 'Google',
    'seznam' => 'Seznam',
    'jinde' => 'Jinde'
];
$sourceText = $sourceMap[$source] ?? $source;

// Test režim pro localhost
$isTestMode = (strpos($_SERVER['HTTP_HOST'], 'localhost') !== false || 
               strpos($_SERVER['HTTP_HOST'], '127.0.0.1') !== false ||
               isset($_GET['test']));

if ($isTestMode) {
    // Test mód - simulace úspěšného odeslání
    logMessage([
        'timestamp' => date('Y-m-d H:i:s'),
        'name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'source' => $sourceText,
        'message' => substr($message, 0, 100) . '...',
        'status' => 'test_mode'
    ]);
    
    echo json_encode([
        'success' => true,
        'message' => '✅ TEST MÓD: Zpráva byla simulovaně odeslána! (Mail server není dostupný)',
        'test_mode' => true
    ]);
    exit;
}

// Produkční odeslání
$headers = [
    'From: ' . $email,
    'Reply-To: ' . $email,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: PHP/' . phpversion()
];

$emailBody = generateEmailHTML($fullName, $email, $phone, $sourceText, $message);

// Pokus o odeslání
$mailSent = false;
try {
    $mailSent = mail($to, $subject, $emailBody, implode("\r\n", $headers));
} catch (Exception $e) {
    error_log('Mail error: ' . $e->getMessage());
}

if ($mailSent) {
    logMessage([
        'timestamp' => date('Y-m-d H:i:s'),
        'name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'source' => $sourceText,
        'message' => substr($message, 0, 100) . '...',
        'status' => 'sent'
    ]);
    
    echo json_encode([
        'success' => true,
        'message' => 'Zpráva byla úspěšně odeslána! Ozveme se vám co nejdříve.'
    ]);
} else {
    logMessage([
        'timestamp' => date('Y-m-d H:i:s'),
        'name' => $fullName,
        'email' => $email,
        'error' => 'Mail function failed',
        'status' => 'error'
    ]);
    
    echo json_encode([
        'success' => false,
        'message' => 'Chyba při odesílání emailu. Zkuste to prosím později nebo nás kontaktujte telefonicky na 602 702 417.'
    ]);
}

// === FUNKCE ===

function generateEmailHTML($fullName, $email, $phone, $source, $message) {
    $timestamp = date('d.m.Y H:i:s');
    
    return '<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nová zpráva z webu</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
        }
        .email-container {
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #2d6a3e, #5fb85f);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
        }
        .content {
            padding: 30px;
        }
        .field {
            margin-bottom: 20px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid #2d6a3e;
        }
        .field-label {
            font-weight: 600;
            color: #2d6a3e;
            font-size: 12px;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        .field-value {
            color: #333;
            font-size: 16px;
        }
        .field-value a {
            color: #2d6a3e;
            text-decoration: none;
        }
        .message-field .field-value {
            background: white;
            padding: 15px;
            border-radius: 5px;
            border: 1px solid #e5e7eb;
            margin-top: 10px;
            white-space: pre-wrap;
        }
        .footer {
            text-align: center;
            padding: 20px;
            background: #f8f9fa;
            color: #666;
            font-size: 14px;
        }
        .cta-buttons {
            margin: 20px 0;
            text-align: center;
        }
        .cta-button {
            display: inline-block;
            padding: 12px 25px;
            margin: 0 10px;
            background: #2d6a3e;
            color: white;
            text-decoration: none;
            border-radius: 25px;
            font-weight: 600;
        }
        .timestamp {
            color: #888;
            font-size: 12px;
            text-align: right;
            margin-top: 20px;
            font-style: italic;
        }
    </style>
</head>
<body>
    <div class="email-container">
        <div class="header">
            <h1>🏠 Nová zpráva z webu</h1>
            <p>SOFI-Systems s.r.o.</p>
        </div>
        
        <div class="content">
            <div class="field">
                <div class="field-label">Jméno a příjmení</div>
                <div class="field-value">' . htmlspecialchars($fullName) . '</div>
            </div>
            
            <div class="field">
                <div class="field-label">E-mail</div>
                <div class="field-value"><a href="mailto:' . htmlspecialchars($email) . '">' . htmlspecialchars($email) . '</a></div>
            </div>
            
            <div class="field">
                <div class="field-label">Telefon</div>
                <div class="field-value"><a href="tel:' . htmlspecialchars($phone) . '">' . htmlspecialchars($phone) . '</a></div>
            </div>
            
            <div class="field">
                <div class="field-label">Zdroj informace</div>
                <div class="field-value">' . htmlspecialchars($source) . '</div>
            </div>
            
            <div class="field message-field">
                <div class="field-label">Zpráva</div>
                <div class="field-value">' . htmlspecialchars($message) . '</div>
            </div>
            
            <div class="cta-buttons">
                <a href="mailto:' . htmlspecialchars($email) . '" class="cta-button">📧 Odpovědět</a>
                <a href="tel:' . htmlspecialchars($phone) . '" class="cta-button">📞 Zavolat</a>
            </div>
            
            <div class="timestamp">
                Odesláno: ' . $timestamp . '
            </div>
        </div>
        
        <div class="footer">
            <p><strong>Zpráva z kontaktního formuláře</strong><br>
            sofi-systems.cz</p>
        </div>
    </div>
</body>
</html>';
}

function logMessage($data) {
    $logFile = 'logs/contact_form.log';
    $logEntry = date('Y-m-d H:i:s') . ' | ' . json_encode($data, JSON_UNESCAPED_UNICODE) . PHP_EOL;
    
    // Vytvoření složky logs pokud neexistuje
    $logDir = dirname($logFile);
    if (!is_dir($logDir)) {
        mkdir($logDir, 0755, true);
    }
    
    file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
}
?>