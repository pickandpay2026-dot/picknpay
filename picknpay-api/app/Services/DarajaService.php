<?php

namespace App\Services;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class DarajaService
{
    public function accessToken(): string
    {
        $key = (string) config('services.daraja.consumer_key');
        $secret = (string) config('services.daraja.consumer_secret');
        if ($key === '' || $secret === '') {
            throw new RuntimeException('Daraja sandbox credentials are not configured.');
        }

        $cached = Cache::get('picknpay.daraja.access_token');
        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        $response = Http::timeout(15)
            ->withBasicAuth($key, $secret)
            ->get($this->baseUrl().'/oauth/v1/generate', ['grant_type' => 'client_credentials']);

        if (! $response->successful()) {
            throw new RuntimeException('Daraja authentication failed.');
        }

        $token = $response->json('access_token');
        if (! is_string($token) || $token === '') {
            throw new RuntimeException('Daraja authentication returned no access token.');
        }

        $expiresIn = (int) $response->json('expires_in', 3500);
        Cache::put('picknpay.daraja.access_token', $token, max(60, min($expiresIn - 60, 3500)));

        return $token;
    }

    public function initiateStkPush(string $phone, int $amountCents, string $reference, string $callbackUrl): Response
    {
        $shortcode = (string) config('services.daraja.shortcode');
        $passkey = (string) config('services.daraja.passkey');
        if ($shortcode === '' || $passkey === '' || $callbackUrl === '') {
            throw new RuntimeException('Daraja sandbox STK configuration is incomplete.');
        }

        if ($amountCents <= 0 || $amountCents % 100 !== 0) {
            throw new RuntimeException('The Daraja amount must be a positive whole KSh amount.');
        }

        $timestamp = now()->format('YmdHis');
        $password = base64_encode($shortcode.$passkey.$timestamp);

        return Http::timeout(20)
            ->withToken($this->accessToken())
            ->acceptJson()
            ->post($this->baseUrl().'/mpesa/stkpush/v1/processrequest', [
                'BusinessShortCode' => $shortcode,
                'Password' => $password,
                'Timestamp' => $timestamp,
                'TransactionType' => 'CustomerPayBillOnline',
                'Amount' => intdiv($amountCents, 100),
                'PartyA' => $phone,
                'PartyB' => $shortcode,
                'PhoneNumber' => $phone,
                'CallBackURL' => $callbackUrl,
                'AccountReference' => $reference,
                'TransactionDesc' => 'PicknPay order '.$reference,
            ]);
    }

    public function queryStkPush(string $checkoutRequestId): Response
    {
        $shortcode = (string) config('services.daraja.shortcode');
        $passkey = (string) config('services.daraja.passkey');
        if ($shortcode === '' || $passkey === '') {
            throw new RuntimeException('Daraja sandbox STK configuration is incomplete.');
        }

        $timestamp = now()->format('YmdHis');
        $password = base64_encode($shortcode.$passkey.$timestamp);

        return Http::timeout(20)
            ->withToken($this->accessToken())
            ->acceptJson()
            ->post($this->baseUrl().'/mpesa/stkpushquery/v1/query', [
                'BusinessShortCode' => $shortcode,
                'Password' => $password,
                'Timestamp' => $timestamp,
                'CheckoutRequestID' => $checkoutRequestId,
            ]);
    }

    private function baseUrl(): string
    {
        $url = rtrim((string) config('services.daraja.sandbox_base_url'), '/');
        $parts = parse_url($url);
        $host = is_array($parts) ? ($parts['host'] ?? '') : '';
        $scheme = is_array($parts) ? ($parts['scheme'] ?? '') : '';
        $isSafaricomSandbox = $host === 'sandbox.safaricom.co.ke' && $scheme === 'https';
        $isLocalSimulation = app()->environment('local', 'testing')
            && in_array($host, ['127.0.0.1', 'localhost'], true)
            && $scheme === 'http';

        if (strtolower((string) config('services.daraja.environment')) !== 'sandbox'
            || (! $isSafaricomSandbox && ! $isLocalSimulation)
        ) {
            throw new RuntimeException('Only the Daraja sandbox endpoint is allowed.');
        }

        return $url;
    }
}
