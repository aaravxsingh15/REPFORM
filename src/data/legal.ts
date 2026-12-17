const SUPPORT = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || '[support email to be configured]';
export const LEGAL_UPDATED = '17 December 2026';

export const LEGAL: Record<string, { title: string; body: string }> = {
  privacy: { title: 'Privacy policy', body: `
DRAFT — to be reviewed by a qualified legal professional before public release. Last updated ${LEGAL_UPDATED}.

## Summary
REPFORM is a personal workout tracker. It works without an account. By default all of your data stays on your device.

## Data stored on your device
Workouts, routines, exercises you create, body measurements, challenge results and preferences are stored locally in your browser's or app's storage (IndexedDB). We cannot see this data.

## Optional cloud backup
If cloud sync is enabled in this build and you choose to create an account, we store your email address, a hashed password (handled by our authentication provider, Supabase) and copies of the data listed above so they can be synced between your devices. Each record is protected by row-level security so only your account can read or change it.

## What we do not do
- No advertising, no ad SDKs, no third-party analytics or tracking.
- We do not sell or share your data.
- We do not require your name, date of birth, location or contacts.

## Permissions
- Notifications (optional): to alert you when a rest timer ends.
- Vibration (optional): haptic feedback.
No location, camera, microphone or contacts permissions are requested.

## Your choices
- Export all your data at any time (JSON or CSV) from Profile.
- Delete all local data from Profile.
- Delete your account and all cloud data from Account. Deletion is immediate and permanent.

## Retention
Local data remains until you delete it or clear the app's storage. Cloud data remains until you delete it or your account.

## Children
REPFORM is not directed at children under 13 (or the minimum age in your country).

## Contact
${SUPPORT}
` },
  terms: { title: 'Terms of use', body: `
DRAFT — to be reviewed by a qualified legal professional before public release. Last updated ${LEGAL_UPDATED}.

1. REPFORM is provided free of charge, "as is", without warranties of any kind.
2. You are responsible for how you train. Read the fitness disclaimer before using the app.
3. You are responsible for backing up your data. Local storage can be erased by your device, browser or operating system.
4. Do not attempt to access other users' data, disrupt the service, or reverse-engineer the cloud service for abuse.
5. We may update the app and these terms. Material changes will be shown in the app.
6. To the maximum extent permitted by law, we are not liable for injuries, data loss, or indirect damages arising from use of the app.
7. Contact: ${SUPPORT}
` },
  disclaimer: { title: 'Fitness disclaimer', body: `
REPFORM provides general information and tracking tools. It is not medical advice and is not a substitute for a qualified coach, physician or physiotherapist.

- Consult a doctor before starting a new exercise program, especially if you have a medical condition, injury, are pregnant, or have not exercised recently.
- Stop immediately if you feel pain, dizziness, shortness of breath or unusual discomfort.
- Estimated one-rep maxes are mathematical estimates, not recommendations to attempt maximal lifts.
- Progression suggestions are optional and based only on the numbers you log. They do not account for fatigue, technique or health. Never increase load if form breaks down.
- Built-in programs are general templates pending review by a qualified professional. They are not individual prescriptions.
- Use spotters, safety pins and appropriate equipment for heavy lifts.
` },
  licenses: { title: 'Content & licenses', body: `
## Exercise library
All exercise names, classifications, instructions and common-mistake notes were written for REPFORM. No third-party exercise media is used; the app shows written instructions only.

## Training programs
Programs are original compositions of widely known, non-proprietary training structures (e.g. push/pull/legs, upper/lower). They are pending qualified human review.

## Icons and fonts
Icons: Lucide (ISC License). Typography uses the system font stack; Inter is used if installed on your device.

## Open-source software
React, React Router, Zustand, Dexie, Recharts, Motion, Zod, Supabase JS, Capacitor, Vite and Tailwind CSS are used under their respective open-source licenses (MIT / Apache-2.0 / ISC).
` },
};
