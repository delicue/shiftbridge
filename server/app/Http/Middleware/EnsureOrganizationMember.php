<?php

namespace App\Http\Middleware;

use App\Models\Organization;
use App\Services\OrganizationState;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationMember
{
    public function __construct(private OrganizationState $state) {}

    public function handle(Request $request, Closure $next): Response
    {
        $organization = $request->route('organization');
        if (! $organization instanceof Organization) {
            abort(404);
        }

        $membership = $this->state->membership($request->user(), $organization);
        if (! $membership) {
            abort(404);
        }

        $request->attributes->set('membership', $membership);

        return $next($request);
    }
}
