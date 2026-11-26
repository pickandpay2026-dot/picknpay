<?php

$configuredOrigins = env('CORS_ALLOWED_ORIGINS');
$allowedOrigins = $configuredOrigins
    ? array_filter(array_map('trim', explode(',', $configuredOrigins)))
    : [];

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => $allowedOrigins ?: ['http://localhost:3000'],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
