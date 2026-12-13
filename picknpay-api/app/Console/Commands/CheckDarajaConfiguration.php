<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class CheckDarajaConfiguration extends Command
{
    protected $signature = 'daraja:check-config';

    protected $description = 'Check Daraja sandbox configuration without exposing credentials';

    public function handle(): int
    {
        $missing = [];

        if (strtolower((string) config('services.daraja.environment')) !== 'sandbox') {
            $missing[] = 'DARAJA_ENVIRONMENT';
        }
        foreach ([
            'DARAJA_CONSUMER_KEY' => 'services.daraja.consumer_key',
            'DARAJA_CONSUMER_SECRET' => 'services.daraja.consumer_secret',
            'DARAJA_SHORTCODE' => 'services.daraja.shortcode',
            'DARAJA_PASSKEY' => 'services.daraja.passkey',
        ] as $name => $configKey) {
            if (trim((string) config($configKey)) === '') {
                $missing[] = $name;
            }
        }

        $callbackUrl = trim((string) config('services.daraja.callback_url'));
        if ($callbackUrl === '') {
            $missing[] = 'DARAJA_CALLBACK_URL';
        } elseif (! $this->validCallbackUrl($callbackUrl)) {
            $missing[] = 'DARAJA_CALLBACK_URL (HTTPS or local HTTP required)';
        }

        $baseUrl = trim((string) config('services.daraja.sandbox_base_url'));
        $baseParts = parse_url($baseUrl);
        if (($baseParts['scheme'] ?? null) !== 'https'
            || ($baseParts['host'] ?? null) !== 'sandbox.safaricom.co.ke'
        ) {
            $missing[] = 'DARAJA_SANDBOX_BASE_URL';
        }

        if ($missing !== []) {
            $this->error('Daraja sandbox configuration is incomplete.');
            foreach (array_unique($missing) as $name) {
                $this->line('- '.$name);
            }

            return self::FAILURE;
        }

        $this->info('Daraja sandbox configuration is present. Live provider calls remain disabled by credentials and explicit verification requirements.');

        return self::SUCCESS;
    }

    private function validCallbackUrl(string $url): bool
    {
        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));

        if ($scheme === 'https' && $host !== '') {
            return true;
        }

        return $scheme === 'http'
            && in_array($host, ['127.0.0.1', 'localhost'], true)
            && app()->environment('local', 'testing');
    }
}
