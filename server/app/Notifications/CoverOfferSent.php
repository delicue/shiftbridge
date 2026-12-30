<?php

namespace App\Notifications;

use App\Models\CoverOffer;
use App\Models\Organization;
use App\Notifications\Channels\SmsChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class CoverOfferSent extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Organization $organization,
        public CoverOffer $offer,
        public string $summary,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail', SmsChannel::class];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Cover request from '.$this->organization->name)
            ->line($this->summary)
            ->action('Review the offer', rtrim((string) config('shiftbridge.frontend_url'), '/').'/')
            ->line('Accept only if you can take the shift under your rest and hour rules.');
    }

    public function toSms(object $notifiable): string
    {
        return 'ShiftBridge: '.$this->summary;
    }
}
