<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_entries', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('actor', 80);
            $table->string('action', 40);
            $table->string('details', 400);
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_entries');
    }
};
