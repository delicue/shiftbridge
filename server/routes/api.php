<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CallOutController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\ImportController;
use App\Http\Controllers\Api\OrganizationController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Controllers\Api\SwapController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [PasswordResetController::class, 'forgot']);
    Route::post('/reset-password', [PasswordResetController::class, 'reset']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::get('/organizations', [OrganizationController::class, 'index']);
    Route::post('/organizations', [OrganizationController::class, 'store']);

    Route::get('/account/export', [AccountController::class, 'export']);
    Route::patch('/account', [AccountController::class, 'update']);
    Route::delete('/account', [AccountController::class, 'destroy']);

    Route::middleware('org.member')->prefix('/organizations/{organization}')->group(function () {
        Route::get('/', [OrganizationController::class, 'show']);
        Route::post('/staff', [OrganizationController::class, 'storeStaff']);
        Route::post('/invites', [OrganizationController::class, 'invite']);
        Route::post('/csv', [ScheduleController::class, 'importCsv']);
        Route::get('/csv', [ScheduleController::class, 'exportCsv']);
        Route::post('/coverage', [ScheduleController::class, 'assign']);
        Route::post('/swap-chains', [ScheduleController::class, 'applyChain']);
        Route::post('/call-outs', [CallOutController::class, 'store']);
        Route::post('/call-outs/{callOut}/cover-offers', [CallOutController::class, 'offerCover']);
        Route::post('/cover-offers/{coverOffer}/accept', [CallOutController::class, 'acceptCover']);
        Route::post('/cover-offers/{coverOffer}/decline', [CallOutController::class, 'declineCover']);
        Route::post('/swaps', [SwapController::class, 'store']);
        Route::post('/swaps/{swap}/accept', [SwapController::class, 'accept']);
        Route::post('/swaps/{swap}/decline', [SwapController::class, 'decline']);
        Route::post('/swaps/{swap}/approve', [SwapController::class, 'approve']);
        Route::post('/swaps/{swap}/reject', [SwapController::class, 'reject']);
        Route::post('/import-local', ImportController::class);
    });
});
