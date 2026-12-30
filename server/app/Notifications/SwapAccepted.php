<?php

namespace App\Notifications;

use App\Models\Organization;
use App\Models\SwapOffer;
use App\Notifications\Channels\SmsChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SwapAccepted extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Organization $organization,
        public SwapOffer $swap,
        public string $summary,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail', SmsChannel::class];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Swap accepted at '.$this->organization->name)
            ->line($this->summary)
            ->action('Open the schedule', rtrim((string) config('shiftbridge.frontend_url'), '/').'/')
            ->line('A manager still needs to approve the swap before the schedule changes.');
    }

    public function toSms(object $notifiable): string
    {
        return 'ShiftBridge: '.$this->summary;
    }
}
