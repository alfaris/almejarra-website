<?php
// AlMejarra's MCP server: read-only facts about the coworking space for AI agents, over the
// Streamable HTTP transport (JSON responses, no sessions, no authentication). Served at /mcp
// (see .htaccess). The data comes from mcp-data.json, generated from src/content by scripts/pages.mjs,
// and the tool list matches /.well-known/mcp/server-card.json. Nothing is stored or sent anywhere.

const SERVER_VERSION = '1.0.0';
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID');
header('Access-Control-Expose-Headers: Mcp-Protocol-Version');
header('X-Robots-Tag: noindex');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method !== 'POST') {
    // No server-initiated stream: this server only answers requests.
    http_response_code(405);
    header('Allow: POST, OPTIONS');
    header('Content-Type: application/json');
    echo json_encode(['error' => 'This MCP endpoint accepts JSON-RPC over POST. See https://almejarra.com/.well-known/mcp/server-card.json']);
    exit;
}

$data = json_decode(file_get_contents(__DIR__ . '/mcp-data.json'), true);
$request = json_decode(file_get_contents('php://input'), true);

function respond($body, $status = 200)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function rpc_error($id, $code, $message)
{
    respond(['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]]);
}

if (!is_array($request) || ($request['jsonrpc'] ?? null) !== '2.0' || !isset($request['method'])) {
    // Batches were removed from MCP in 2025-06-18; answer anything else as invalid.
    respond(['jsonrpc' => '2.0', 'id' => null, 'error' => ['code' => -32600, 'message' => 'Invalid request']], 400);
}

$id = $request['id'] ?? null;
$params = $request['params'] ?? [];

// Notifications (no id) need no answer.
if (!array_key_exists('id', $request)) {
    http_response_code(202);
    exit;
}

function text_result($value, $isError = false)
{
    $text = is_string($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    $result = ['content' => [['type' => 'text', 'text' => $text]], 'isError' => $isError];
    if (!is_string($value)) $result['structuredContent'] = $value;
    return $result;
}

function call_tool($data, $name, $args)
{
    $lang = (($args['lang'] ?? 'en') === 'ar') ? 'ar' : 'en';
    switch ($name) {
        case 'get_business_info':
            $b = $data['business'];
            return text_result([
                'name' => $b['name'][$lang],
                'description' => $b['description'][$lang],
                'address' => $b['address'][$lang],
                'map' => $b['map'],
                'googleMaps' => $b['googleMaps'],
                'googleRating' => $b['rating'],
                'phones' => $b['phones'],
                'whatsapp' => $b['whatsapp'],
                'email' => $b['email'],
                'socials' => $b['socials'],
                'founded' => $b['founded'],
                'replyTime' => $b['replyTime'][$lang],
                'pages' => $b['pages'],
            ]);
        case 'list_spaces':
            return text_result(['spaces' => $data['spaces'][$lang]]);
        case 'list_packages':
            return text_result($data['packages'][$lang]);
        case 'get_faq':
            return text_result(['faq' => $data['faq'][$lang]]);
        case 'list_events':
            $today = gmdate('Y-m-d');
            $events = [];
            foreach ($data['events'] as $e) {
                if (($e['endDate'] ?? $e['date']) < $today) continue;
                $events[] = [
                    'date' => $e['date'],
                    'endDate' => $e['endDate'],
                    'time' => $e['time'],
                    'title' => $e['title'][$lang],
                    'description' => $e['description'][$lang] ?? null,
                    'place' => $e['place'][$lang] ?? null,
                    'link' => $e['link'],
                ];
            }
            return text_result(['events' => $events, 'moreOn' => $data['eventsPage']]);
        case 'prepare_booking_message':
            $name = trim((string) ($args['name'] ?? ''));
            $phone = trim((string) ($args['phone'] ?? ''));
            if ($name === '' || $phone === '') return text_result('Both name and phone are required.', true);
            $f = $data['form'][$lang];
            $lines = ["{$f['name']}: $name", "{$f['phone']}: $phone"];
            foreach (['email' => 'email', 'interest' => 'interest', 'date' => 'date'] as $key => $label) {
                $value = trim((string) ($args[$key] ?? ''));
                if ($value !== '') $lines[] = "{$f[$label]}: $value";
            }
            $extra = trim((string) ($args['message'] ?? ''));
            if ($extra !== '') $lines[] = "\n$extra";
            $text = implode("\n", $lines);
            $brand = $data['business']['name'][$lang];
            $interest = trim((string) ($args['interest'] ?? ''));
            $subject = $brand . ' | ' . ($interest !== '' ? $interest : 'Booking') . ' | ' . $name;
            return text_result([
                'message' => $text,
                'whatsappUrl' => $data['business']['whatsapp'] . '?text=' . rawurlencode($text),
                'emailUrl' => 'mailto:' . $data['business']['email'] . '?subject=' . rawurlencode($subject) . '&body=' . rawurlencode($text),
                'note' => 'Nothing has been sent. Open one of the links so the person can send the message themselves; the team replies within 48 hours.',
            ]);
    }
    return null;
}

switch ($request['method']) {
    case 'initialize':
        $asked = $params['protocolVersion'] ?? '';
        respond(['jsonrpc' => '2.0', 'id' => $id, 'result' => [
            'protocolVersion' => in_array($asked, PROTOCOL_VERSIONS, true) ? $asked : PROTOCOL_VERSIONS[1],
            'capabilities' => ['tools' => ['listChanged' => false]],
            'serverInfo' => ['name' => 'com.almejarra/coworking', 'title' => 'AlMejarra Coworking Space', 'version' => SERVER_VERSION],
            'instructions' => 'Facts about AlMejarra, a coworking space in Zagazig, Egypt, in English (lang "en") or Arabic (lang "ar"). Bookings happen on WhatsApp or by email: prepare_booking_message returns links the person opens to send the message themselves.',
        ]]);
    case 'ping':
        respond(['jsonrpc' => '2.0', 'id' => $id, 'result' => new stdClass()]);
    case 'tools/list':
        respond(['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => $data['tools']]]);
    case 'tools/call':
        $result = call_tool($data, $params['name'] ?? '', is_array($params['arguments'] ?? null) ? $params['arguments'] : []);
        if ($result === null) rpc_error($id, -32602, 'Unknown tool: ' . ($params['name'] ?? ''));
        respond(['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
}
rpc_error($id, -32601, 'Method not found: ' . $request['method']);
