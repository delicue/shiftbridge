<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shifts', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->string('start', 5);
            $table->string('end', 5);
            $table->string('role', 40);
            $table->string('assigned_staff_id', 80)->nullable();
            $table->string('original_staff_id', 80)->nullable();
            $table->timestamps();
            $table->index(['organization_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shifts');
    }
};
