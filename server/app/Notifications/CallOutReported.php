<?php

namespace App\Notifications;

use App\Models\CallOut;
use App\Models\Organization;
use App\Notifications\Channels\SmsChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class CallOutReported extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Organization $organization,
        public CallOut $callOut,
        public string $summary,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail', SmsChannel::class];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Call-out reported at '.$this->organization->name)
            ->line($this->summary)
            ->action('Open ShiftBridge', rtrim((string) config('shiftbridge.frontend_url'), '/').'/')
            ->line('A manager can rank replacements and send cover offers.');
    }

    public function toSms(object $notifiable): string
    {
        return 'ShiftBridge: '.$this->summary;
    }
}
