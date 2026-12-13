<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DeliveryStatusNotification extends Notification
{
    public function __construct(
        public int $deliveryId,
        public int $orderId,
        public string $status,
        public ?string $reason,
    ) {}

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $labels = [
            'assigned' => 'a rider has been assigned',
            'accepted' => 'the rider accepted the delivery',
            'rejected' => 'the rider could not accept the delivery',
            'picked_up' => 'the order was collected',
            'out_for_delivery' => 'the order is out for delivery',
            'delivered' => 'the order was delivered',
            'failed' => 'the delivery was unsuccessful',
            'cancelled' => 'the delivery was cancelled',
        ];

        $mail = (new MailMessage)
            ->subject("Delivery update for order #{$this->orderId}")
            ->greeting("Hello {$notifiable->name}")
            ->line('Order #'.$this->orderId.': '.($labels[$this->status] ?? 'status updated').'.');

        if ($this->reason) {
            $mail->line('Reason: '.$this->reason);
        }

        return $mail->line('Sign in to PicknPay to view the latest delivery details.');
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'delivery_id' => $this->deliveryId,
            'order_id' => $this->orderId,
            'status' => $this->status,
            'reason' => $this->reason,
        ];
    }
}
