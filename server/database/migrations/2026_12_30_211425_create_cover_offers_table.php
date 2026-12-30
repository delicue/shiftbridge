<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cover_offers', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('call_out_id', 80);
            $table->string('shift_id', 80);
            $table->string('staff_member_id', 80);
            $table->string('status', 20)->default('pending');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cover_offers');
    }
};
