<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('swap_offers', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('from_staff_id', 80);
            $table->string('from_shift_id', 80);
            $table->string('to_staff_id', 80);
            $table->string('to_shift_id', 80)->nullable();
            $table->string('note', 280)->default('');
            $table->string('status', 20)->default('pending');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('swap_offers');
    }
};
