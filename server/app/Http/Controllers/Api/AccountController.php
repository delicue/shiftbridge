<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditEntry;
use App\Models\Membership;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AccountController extends Controller
{
    public function export(Request $request): JsonResponse
    {
        $user = $request->user();
        $memberships = Membership::query()->with('organization')->where('user_id', $user->id)->get();

        return response()->json([
            'exported_at' => now()->toISOString(),
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'created_at' => optional($user->created_at)?->toISOString(),
            ],
            'memberships' => $memberships->map(fn (Membership $membership) => [
                'organization' => $membership->organization->name,
                'slug' => $membership->organization->slug,
                'role' => $membership->role,
                'staff_member_id' => $membership->staff_member_id,
            ]),
            'audit' => AuditEntry::query()
                ->whereIn('organization_id', $memberships->pluck('organization_id'))
                ->where('actor', $user->name)
                ->orderByDesc('created_at')
                ->limit(300)
                ->get(['action', 'details', 'created_at']),
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();
        Auth::guard('web')->logout();
        $user->memberships()->delete();
        $user->delete();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['ok' => true]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:32'],
        ]);
        $request->user()->fill($data)->save();

        return response()->json(['ok' => true]);
    }
}
