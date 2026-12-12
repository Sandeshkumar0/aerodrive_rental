# Booking recovery manual test

Use a disposable local account and sample fleet. Open browser developer tools, Network.
1. Open a booking dialog, enter dates and distance, then switch Network to Offline and submit.
2. Verify a visible error appears, dates/distance remain unchanged, and Confirm Booking becomes enabled again.
3. Restore Network and retry: exactly one request should be sent and normal success shown.
4. With Slow 3G enabled, double-click Confirm Booking or activate it rapidly with the keyboard. Only one request should appear while pending.
5. Force a 409 response by reserving the car in a second session; verify the server error is announced by the alert without clearing the original inputs.

The frontend uses both a disabled control and a synchronous in-flight ref to prevent same-tick duplicate submits. Failure cleanup runs in `finally`.
