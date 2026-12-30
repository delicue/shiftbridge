<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('availability_windows', function (Blueprint $table) {
            $table->id();
            $table->string('staff_member_id', 80);
            $table->unsignedTinyInteger('day');
            $table->string('start', 5);
            $table->string('end', 5);
            $table->foreign('staff_member_id')->references('id')->on('staff_members')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('availability_windows');
    }
};
