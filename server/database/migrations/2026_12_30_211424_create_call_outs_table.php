<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('call_outs', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('shift_id', 80);
            $table->string('staff_member_id', 80)->nullable();
            $table->foreignId('reported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('message', 280)->default('');
            $table->string('status', 20)->default('open');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('call_outs');
    }
};
