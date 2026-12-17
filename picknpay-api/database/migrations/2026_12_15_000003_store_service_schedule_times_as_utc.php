<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE service_slots ALTER COLUMN starts_at TYPE timestamp without time zone USING starts_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_slots ALTER COLUMN ends_at TYPE timestamp without time zone USING ends_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_bookings ALTER COLUMN confirmed_at TYPE timestamp without time zone USING confirmed_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_bookings ALTER COLUMN completed_at TYPE timestamp without time zone USING completed_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_bookings ALTER COLUMN cancelled_at TYPE timestamp without time zone USING cancelled_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_booking_status_histories ALTER COLUMN created_at TYPE timestamp without time zone USING created_at AT TIME ZONE 'UTC'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE service_slots ALTER COLUMN starts_at TYPE timestamp with time zone USING starts_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_slots ALTER COLUMN ends_at TYPE timestamp with time zone USING ends_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_bookings ALTER COLUMN confirmed_at TYPE timestamp with time zone USING confirmed_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_bookings ALTER COLUMN completed_at TYPE timestamp with time zone USING completed_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_bookings ALTER COLUMN cancelled_at TYPE timestamp with time zone USING cancelled_at AT TIME ZONE 'UTC'");
        DB::statement("ALTER TABLE service_booking_status_histories ALTER COLUMN created_at TYPE timestamp with time zone USING created_at AT TIME ZONE 'UTC'");
    }
};
