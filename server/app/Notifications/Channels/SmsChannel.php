<?php

namespace App\Notifications\Channels;

use App\Services\Sms\SmsSender;
use Illuminate\Notifications\Notification;

class SmsChannel
{
    public function __construct(private SmsSender $sender) {}

    public function send(object $notifiable, Notification $notification): void
    {
        if (! method_exists($notification, 'toSms')) {
            return;
        }

        $to = $notifiable->routeNotificationFor('sms', $notification);
        if (! is_string($to) || $to === '') {
            return;
        }

        $message = $notification->toSms($notifiable);
        if (! is_string($message) || $message === '') {
            return;
        }

        $this->sender->send($to, $message);
    }
}
