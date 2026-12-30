<?php

namespace App\Providers;

use App\Models\Organization;
use App\Notifications\Channels\SmsChannel;
use App\Policies\OrganizationPolicy;
use App\Services\Sms\LogSmsSender;
use App\Services\Sms\SmsSender;
use App\Services\Sms\TwilioSmsSender;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(SmsSender::class, function () {
            return config('shiftbridge.sms.driver') === 'twilio'
                ? new TwilioSmsSender
                : new LogSmsSender;
        });
    }

    public function boot(): void
    {
        Gate::policy(Organization::class, OrganizationPolicy::class);

        Notification::extend('sms', fn ($app) => $app->make(SmsChannel::class));

        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(5)->by(strtolower((string) $request->input('email')).'|'.$request->ip());
        });

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });

        ResetPassword::createUrlUsing(function (object $user, string $token) {
            $frontend = rtrim((string) config('shiftbridge.frontend_url'), '/');

            return $frontend.'/reset-password?token='.$token.'&email='.urlencode($user->email);
        });
    }
}
