<?php
// === RYCHLÉ KALKULACE SOFI-SYSTEMS ===

header('Content-Type: application/json; charset=UTF-8');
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
$type = filter_var($input['type'] ?? '', FILTER_SANITIZE_STRING);
$consumption = filter_var($input['consumption'] ?? '', FILTER_SANITIZE_STRING);
$phone = trim(filter_var($input['phone'] ?? '', FILTER_SANITIZE_STRING));
$email = trim(filter_var($input['email'] ?? '', FILTER_SANITIZE_EMAIL));

// Validace
$errors = [];

if (empty($type) || !in_array($type, ['rd', 'firma'])) {
    $errors['type'] = 'Vyberte typ nemovitosti';
}

$allowedConsumption = ['do-3000', '3000-5000', '5000-8000', 'nad-8000'];
if (empty($consumption) || !in_array($consumption, $allowedConsumption)) {
    $errors['consumption'] = 'Vyberte roční spotřebu';
}

if (empty($phone)) {
    $errors['phone'] = 'Telefon je povinný';
} else {
    $cleanPhone = preg_replace('/[^\d+]/', '', $phone);
    if (!preg_match('/^(\+420)?[0-9]{9}$/', $cleanPhone)) {
        $errors['phone'] = 'Zadejte platný český telefon';
    }
}

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Zadejte platný email';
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

// Mapování hodnot
$typeMap = [
    'rd' => 'Rodinný dům',
    'firma' => 'Firma'
];

$consumptionMap = [
    'do-3000' => 'do 3 000 kWh',
    '3000-5000' => '3 000 - 5 000 kWh',
    '5000-8000' => '5 000 - 8 000 kWh',
    'nad-8000' => 'nad 8 000 kWh'
];

$typeText = $typeMap[$type] ?? $type;
$consumptionText = $consumptionMap[$consumption] ?? $consumption;

// Výpočet orientační ceny a výkonu
$calculationResult = calculateSolarSystem($consumption, $type);

// Test režim pro localhost
$isTestMode = (strpos($_SERVER['HTTP_HOST'], 'localhost') !== false || 
               strpos($_SERVER['HTTP_HOST'], '127.0.0.1') !== false ||
               isset($_GET['test']));

if ($isTestMode) {
    // Test mód - simulace úspěšného odeslání
    logCalculation([
        'timestamp' => date('Y-m-d H:i:s'),
        'type' => $typeText,
        'consumption' => $consumptionText,
        'email' => $email,
        'phone' => $phone,
        'estimated_power' => $calculationResult['power'],
        'estimated_price' => $calculationResult['price'],
        'status' => 'test_mode'
    ]);
    
    echo json_encode([
        'success' => true,
        'message' => '✅ TEST MÓD: Kalkulace byla simulovaně odeslána! (Mail server není dostupný)',
        'calculation' => $calculationResult,
        'test_mode' => true
    ]);
    exit;
}

// Produkční odeslání emailu
$to = 'info@sofi-systems.cz';  // ← ZMĚŇTE NA VÁŠ EMAIL
$subject = 'Nová žádost o kalkulaci FVE - ' . $typeText;

$headers = [
    'From: noreply@sofi-systems.cz',
    'Reply-To: ' . $email,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: PHP/' . phpversion()
];

$emailBody = generateCalculationEmailHTML($typeText, $consumptionText, $email, $phone, $calculationResult);

// Pokus o odeslání
$mailSent = false;
try {
    $mailSent = mail($to, $subject, $emailBody, implode("\r\n", $headers));
} catch (Exception $e) {
    error_log('Mail error: ' . $e->getMessage());
}

if ($mailSent) {
    // Odeslání potvrzovacího emailu zákazníkovi
    sendConfirmationEmail($email, $calculationResult);
    
    logCalculation([
        'timestamp' => date('Y-m-d H:i:s'),
        'type' => $typeText,
        'consumption' => $consumptionText,
        'email' => $email,
        'phone' => $phone,
        'estimated_power' => $calculationResult['power'],
        'estimated_price' => $calculationResult['price'],
        'status' => 'sent'
    ]);
    
    echo json_encode([
        'success' => true,
        'message' => 'Kalkulace byla úspěšně odeslána! Ozveme se vám do 24 hodin s podrobnou nabídkou.',
        'calculation' => $calculationResult
    ]);
} else {
    logCalculation([
        'timestamp' => date('Y-m-d H:i:s'),
        'type' => $typeText,
        'consumption' => $consumptionText,
        'email' => $email,
        'phone' => $phone,
        'error' => 'Mail function failed',
        'status' => 'error'
    ]);
    
    echo json_encode([
        'success' => false,
        'message' => 'Chyba při odesílání kalkulace. Zkuste to prosím později nebo nás kontaktujte telefonicky na 602 702 417.'
    ]);
}

// === FUNKCE ===

function calculateSolarSystem($consumption, $type) {
    // Mapa spotřeby na doporučený výkon
    $powerMap = [
        'do-3000' => ['min' => 3, 'max' => 4],
        '3000-5000' => ['min' => 4, 'max' => 6],
        '5000-8000' => ['min' => 6, 'max' => 9],
        'nad-8000' => ['min' => 9, 'max' => 15]
    ];
    
    $power = $powerMap[$consumption] ?? ['min' => 5, 'max' => 7];
    $recommendedPower = ($power['min'] + $power['max']) / 2;
    
    // Výpočet ceny (orientační)
    $pricePerKw = $type === 'firma' ? 45000 : 42000; // Cena za kW
    $basePrice = $recommendedPower * $pricePerKw;
    
    // Dotace
    $subsidy = min(200000, $basePrice * 0.5); // Maximálně 200k nebo 50%
    $finalPrice = $basePrice - $subsidy;
    
    // Roční úspora
    $annualProduction = $recommendedPower * 1000; // kWh za rok
    $electricityPrice = 6.5; // Kč za kWh
    $annualSavings = $annualProduction * $electricityPrice * 0.7; // 70% spotřeba vlastní
    
    return [
        'power' => $recommendedPower,
        'panels' => ceil($recommendedPower / 0.4), // 400W panely
        'basePrice' => $basePrice,
        'subsidy' => $subsidy,
        'finalPrice' => $finalPrice,
        'annualProduction' => $annualProduction,
        'annualSavings' => $annualSavings,
        'paybackYears' => round($finalPrice / $annualSavings, 1)
    ];
}

function generateCalculationEmailHTML($type, $consumption, $email, $phone, $calculation) {
    $timestamp = date('d.m.Y H:i:s');
    
    return '<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <title>Nová žádost o kalkulaci FVE</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa; }
        .email-container { background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #2d6a3e, #5fb85f); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { padding: 30px; }
        .field { margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px; border-left: 4px solid #2d6a3e; }
        .field-label { font-weight: 600; color: #2d6a3e; font-size: 12px; text-transform: uppercase; margin-bottom: 5px; }
        .field-value { color: #333; font-size: 16px; }
        .calculation-box { background: #e8f5e8; padding: 20px; border-radius: 10px; margin: 20px 0; }
        .calculation-row { display: flex; justify-content: space-between; margin-bottom: 10px; padding: 5px 0; border-bottom: 1px solid #d1fae5; }
        .calculation-row:last-child { border-bottom: none; font-weight: bold; font-size: 18px; color: #2d6a3e; }
        .cta-buttons { margin: 20px 0; text-align: center; }
        .cta-button { display: inline-block; padding: 12px 25px; margin: 0 10px; background: #2d6a3e; color: white; text-decoration: none; border-radius: 25px; font-weight: 600; }
        .footer { text-align: center; padding: 20px; background: #f8f9fa; color: #666; font-size: 14px; }
        .timestamp { color: #888; font-size: 12px; text-align: right; margin-top: 20px; font-style: italic; }
    </style>
</head>
<body>
    <div class="email-container">
        <div class="header">
            <h1>🏠 Nová žádost o kalkulaci FVE</h1>
            <p>SOFI-Systems s.r.o.</p>
        </div>
        
        <div class="content">
            <div class="field">
                <div class="field-label">Typ nemovitosti</div>
                <div class="field-value">' . htmlspecialchars($type) . '</div>
            </div>
            
            <div class="field">
                <div class="field-label">Roční spotřeba</div>
                <div class="field-value">' . htmlspecialchars($consumption) . '</div>
            </div>
            
            <div class="field">
                <div class="field-label">E-mail</div>
                <div class="field-value"><a href="mailto:' . htmlspecialchars($email) . '">' . htmlspecialchars($email) . '</a></div>
            </div>
            
            <div class="field">
                <div class="field-label">Telefon</div>
                <div class="field-value"><a href="tel:' . htmlspecialchars($phone) . '">' . htmlspecialchars($phone) . '</a></div>
            </div>
            
            <div class="calculation-box">
                <h3 style="margin-top: 0; color: #2d6a3e;">📊 Orientační kalkulace</h3>
                <div class="calculation-row">
                    <span>Doporučený výkon:</span>
                    <span>' . $calculation['power'] . ' kWp</span>
                </div>
                <div class="calculation-row">
                    <span>Počet panelů:</span>
                    <span>' . $calculation['panels'] . ' ks</span>
                </div>
                <div class="calculation-row">
                    <span>Cena bez dotace:</span>
                    <span>' . number_format($calculation['basePrice'], 0, ',', ' ') . ' Kč</span>
                </div>
                <div class="calculation-row">
                    <span>Dotace NZÚ:</span>
                    <span>- ' . number_format($calculation['subsidy'], 0, ',', ' ') . ' Kč</span>
                </div>
                <div class="calculation-row">
                    <span>CENA PO DOTACI:</span>
                    <span>' . number_format($calculation['finalPrice'], 0, ',', ' ') . ' Kč</span>
                </div>
            </div>
            
            <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <strong>💰 Roční úspora:</strong> ' . number_format($calculation['annualSavings'], 0, ',', ' ') . ' Kč<br>
                <strong>⚡ Roční výroba:</strong> ' . number_format($calculation['annualProduction'], 0, ',', ' ') . ' kWh<br>
                <strong>📈 Návratnost:</strong> ' . $calculation['paybackYears'] . ' let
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
            <p><strong>Rychlá kalkulace z webu</strong><br>
            sofi-systems.cz</p>
        </div>
    </div>
</body>
</html>';
}

function sendConfirmationEmail($email, $calculation) {
    $subject = 'Vaše kalkulace FVE - SOFI-Systems';
    
    $headers = [
        'From: noreply@sofi-systems.cz',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit'
    ];
    
    $confirmationBody = '<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <title>Potvrzení kalkulace FVE</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #2d6a3e, #5fb85f); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 10px 10px; }
        .highlight { background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>✅ Děkujeme za zájem o fotovoltaiku!</h1>
        <p>SOFI-Systems s.r.o.</p>
    </div>
    
    <div class="content">
        <p>Dobrý den,</p>
        
        <p>děkujeme za vaši žádost o kalkulaci fotovoltaické elektrárny. Vaše poptávka byla úspěšně odeslána a naši specialisté ji zpracovávají.</p>
        
        <div class="highlight">
            <h3>📋 Orientační kalkulace</h3>
            <p><strong>Doporučený výkon:</strong> ' . $calculation['power'] . ' kWp (' . $calculation['panels'] . ' panelů)</p>
            <p><strong>Investice po dotaci:</strong> ' . number_format($calculation['finalPrice'], 0, ',', ' ') . ' Kč</p>
            <p><strong>Roční úspora:</strong> ' . number_format($calculation['annualSavings'], 0, ',', ' ') . ' Kč</p>
            <p><strong>Návratnost:</strong> ' . $calculation['paybackYears'] . ' let</p>
        </div>
        
        <h3>🚀 Co bude následovat?</h3>
        <p>✅ Do 24 hodin vás kontaktujeme pro upřesnění požadavků<br>
        ✅ Provedeme bezplatný výjezd a měření<br>
        ✅ Připravíme podrobnou nabídku na míru<br>
        ✅ Vyřídíme dotaci NZÚ za vás</p>
        
        <p>V případě jakýchkoli dotazů nás neváhejte kontaktovat na telefonním čísle <strong>📞 602 702 417</strong> nebo e-mailu <strong>✉️ info@sofi-systems.cz</strong>.</p>
        
        <p>S pozdravem,<br>
        <strong>Tým SOFI-Systems</strong></p>
    </div>
    
    <div class="footer">
        <p>SOFI-Systems s.r.o. | 📞 602 702 417 | ✉️ info@sofi-systems.cz<br>
        <small>Tato zpráva byla odeslána automaticky. Prosím neodpovídejte na ni.</small></p>
    </div>
</body>
</html>';
    
    mail($email, $subject, $confirmationBody, implode("\r\n", $headers));
}

function logCalculation($data) {
    $logFile = 'logs/quick_calc.log';
    $logEntry = date('Y-m-d H:i:s') . ' | ' . json_encode($data, JSON_UNESCAPED_UNICODE) . PHP_EOL;
    
    // Vytvoření složky logs pokud neexistuje
    $logDir = dirname($logFile);
    if (!is_dir($logDir)) {
        mkdir($logDir, 0755, true);
    }
    
    file_put_contents($logFile, $logEntry, FILE_APPEND | LOCK_EX);
}
?>