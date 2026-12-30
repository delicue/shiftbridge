<?php

namespace App\Notifications;

use App\Models\Organization;
use App\Models\SwapOffer;
use App\Notifications\Channels\SmsChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SwapOffered extends Notification implements ShouldQueue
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
            ->subject('Swap offer at '.$this->organization->name)
            ->line($this->summary)
            ->action('Review the swap', rtrim((string) config('shiftbridge.frontend_url'), '/').'/')
            ->line($this->swap->note !== '' ? 'Note: '.$this->swap->note : 'No note was included.');
    }

    public function toSms(object $notifiable): string
    {
        return 'ShiftBridge: '.$this->summary;
    }
}
