<?php

use App\Notifications\CallOutReported;
use App\Notifications\CoverOfferSent;
use App\Notifications\SwapAccepted;
use App\Notifications\SwapOffered;
use Illuminate\Support\Facades\Notification;

it('notifies managers when a call-out is reported', function () {
    Notification::fake();
    seedDemo();
    $staff = userByEmail('maria.santos@harborstreet.example');
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($staff)
        ->postJson('/api/organizations/harbor-street-clinic/call-outs', [
            'shift_id' => 'c-tue-rn-am',
            'message' => "Maria can't make Tuesday 7-3",
        ])
        ->assertCreated();

    Notification::assertSentTo($manager, CallOutReported::class);
});

it('notifies staff when a cover offer is sent', function () {
    Notification::fake();
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)->postJson('/api/organizations/harbor-street-clinic/call-outs', [
        'shift_id' => 'c-wed-ma-am',
        'staff_member_id' => 'c-chris',
        'message' => 'Chris called out',
    ])->assertCreated();

    $callOutId = clinicOrg()->callOuts()->latest('created_at')->value('id');

    $this->actingAs($manager)
        ->postJson("/api/organizations/harbor-street-clinic/call-outs/{$callOutId}/cover-offers", [
            'staff_member_id' => 'c-aisha',
        ])
        ->assertCreated();

    Notification::assertSentTo(userByEmail('aisha.rahman@harborstreet.example'), CoverOfferSent::class);
});

it('notifies the target when a swap is offered and managers when it is accepted', function () {
    Notification::fake();
    seedDemo();
    $chris = userByEmail('chris.nguyen@harborstreet.example');
    $aisha = userByEmail('aisha.rahman@harborstreet.example');
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($chris)
        ->postJson('/api/organizations/harbor-street-clinic/swaps', [
            'from_staff_id' => 'c-chris',
            'from_shift_id' => 'c-wed-ma-am',
            'to_staff_id' => 'c-aisha',
            'to_shift_id' => 'c-wed-ma-pm',
            'note' => 'Morning appointment',
        ])
        ->assertCreated();

    Notification::assertSentTo($aisha, SwapOffered::class);

    $swapId = clinicOrg()->swapOffers()->where('from_staff_id', 'c-chris')->where('status', 'pending')->latest('created_at')->value('id');

    $this->actingAs($aisha)
        ->postJson("/api/organizations/harbor-street-clinic/swaps/{$swapId}/accept")
        ->assertOk();

    Notification::assertSentTo($chris, SwapAccepted::class);
    Notification::assertSentTo($manager, SwapAccepted::class);
});
