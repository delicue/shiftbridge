<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TwilioSmsSender implements SmsSender
{
    public function send(string $to, string $message): void
    {
        $sid = (string) config('shiftbridge.sms.twilio.sid');
        $token = (string) config('shiftbridge.sms.twilio.token');
        $from = (string) config('shiftbridge.sms.twilio.from');

        if ($sid === '' || $token === '' || $from === '') {
            Log::warning('Twilio SMS skipped because TWILIO_SID, TWILIO_TOKEN, or TWILIO_FROM is missing.');

            return;
        }

        Http::withBasicAuth($sid, $token)
            ->asForm()
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                'To' => $to,
                'From' => $from,
                'Body' => $message,
            ])
            ->throw();
    }
}
