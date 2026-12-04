<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        if (app()->environment('testing')) {
            $database = config('database.connections.pgsql.database');

            if ($database !== 'picknpay_verification_test') {
                throw new RuntimeException(
                    'Refusing to run tests against database '.var_export($database, true).
                    '. Expected picknpay_verification_test.'
                );
            }
        }
    }
}
