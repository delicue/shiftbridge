<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Membership;
use App\Models\Organization;
use App\Models\StaffMember;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\OrganizationState;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class OrganizationController extends Controller
{
    public function __construct(
        private OrganizationState $state,
        private AuditLogger $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->memberships()->with('organization')->get()->map(fn (Membership $membership) => [
                'slug' => $membership->organization->slug,
                'name' => $membership->organization->name,
                'role' => $membership->role,
            ])
        );
    }

    public function show(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('view', $organization);

        return response()->json($this->state->snapshot($organization, $request->attributes->get('membership')));
    }

    public function storeStaff(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('manage', $organization);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'role' => ['required', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:120'],
            'max_hours' => ['required', 'integer', 'min:1', 'max:80'],
            'min_rest_hours' => ['required', 'integer', 'min:0', 'max:24'],
            'availability' => ['required', 'array', 'max:21'],
            'availability.*.day' => ['required', 'integer', 'min:0', 'max:6'],
            'availability.*.start' => ['required', 'date_format:H:i'],
            'availability.*.end' => ['required', 'date_format:H:i'],
        ]);

        $user = null;
        if (! empty($data['email'])) {
            $user = User::query()->where('email', $data['email'])->first();
        }

        $staff = StaffMember::query()->create([
            'id' => Ids::make('staff'),
            'organization_id' => $organization->id,
            'user_id' => $user?->id,
            'name' => $data['name'],
            'role' => $data['role'],
            'max_hours' => $data['max_hours'],
            'min_rest_hours' => $data['min_rest_hours'],
            'recent_extra_shifts' => 0,
        ]);

        foreach ($data['availability'] as $window) {
            $staff->availability()->create($window);
        }

        if ($user) {
            Membership::query()->firstOrCreate(
                ['organization_id' => $organization->id, 'user_id' => $user->id],
                ['role' => 'staff', 'staff_member_id' => $staff->id],
            );
        }

        $this->audit->record($organization, $request->user()->name, 'staff-added', "Added {$staff->name} to the roster.");

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')), 201);
    }

    public function invite(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('manage', $organization);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:120'],
            'role' => ['required', 'in:manager,staff'],
            'password' => ['required', 'string', 'min:10'],
            'staff_member_id' => ['nullable', 'string', 'max:80'],
        ]);

        $user = User::query()->firstOrCreate(
            ['email' => $data['email']],
            ['name' => $data['name'], 'password' => $data['password']],
        );

        Membership::query()->updateOrCreate(
            ['organization_id' => $organization->id, 'user_id' => $user->id],
            ['role' => $data['role'], 'staff_member_id' => $data['staff_member_id'] ?? null],
        );

        if (! empty($data['staff_member_id'])) {
            StaffMember::query()
                ->where('organization_id', $organization->id)
                ->where('id', $data['staff_member_id'])
                ->update(['user_id' => $user->id]);
        }

        $this->audit->record($organization, $request->user()->name, 'invite', "Invited {$user->email} as {$data['role']}.");

        return response()->json(['ok' => true], 201);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'industry' => ['nullable', 'in:clinic,restaurant,shop'],
        ]);

        $organization = Organization::query()->create([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']).'-'.Str::lower(Str::random(4)),
            'industry' => $data['industry'] ?? 'clinic',
            'week_start' => now()->startOfWeek()->toDateString(),
        ]);

        Membership::query()->create([
            'organization_id' => $organization->id,
            'user_id' => $request->user()->id,
            'role' => 'owner',
        ]);

        return response()->json(['slug' => $organization->slug, 'name' => $organization->name], 201);
    }
}
