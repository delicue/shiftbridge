<script setup lang="ts">
defineProps<{ kind: 'privacy' | 'terms' | 'cookies' }>()
</script>

<template>
  <article class="panel legal">
    <p class="banner">Template only. Have a lawyer review this page before a real launch.</p>
    <template v-if="kind === 'privacy'">
      <h1>Privacy policy</h1>
      <p>ShiftBridge stores account details, organization membership, schedules, call-outs, swap offers, and audit events so a team can share one roster.</p>
      <p>We use this data to run scheduling, send operational email or SMS, and keep backups. We do not sell personal data.</p>
      <p>You can export your account data or delete your account from the Account page. Organization schedule history may remain for the team after a staff account is removed, with the departing user unlinked.</p>
      <p>Contact the operator of this deployment for access, correction, or deletion requests that the in-app tools do not cover.</p>
    </template>
    <template v-else-if="kind === 'terms'">
      <h1>Terms of use</h1>
      <p>ShiftBridge is provided as scheduling software for organizations. You are responsible for the accuracy of roster data and for using coverage suggestions as decision support.</p>
      <p>Do not upload unlawful content. Managers must have authority to process staff schedule data for their organization.</p>
      <p>The service is provided as-is until a production operator publishes final terms.</p>
    </template>
    <template v-else>
      <h1>Cookies and sessions</h1>
      <p>ShiftBridge uses a first-party session cookie and a CSRF cookie so you can stay signed in. These cookies are required for login and are not used for advertising.</p>
      <p>The session cookie is HTTP-only. JavaScript reads only the CSRF token cookie so the app can send it back on write requests.</p>
      <p>Signing out clears the session. Browser storage may still hold a one-time import of an older local demo until you import or clear it.</p>
    </template>
    <p><a href="/">Back to ShiftBridge</a></p>
  </article>
</template>
